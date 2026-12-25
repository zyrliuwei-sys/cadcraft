import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/core/auth/client';
import { MAX_DRAWING_BYTES } from '@/config/drawing-limits';
import {
  attachEditor,
  fileExt,
  isEmptyDxf,
  whenVisible,
  type EditorBridge,
  type InsertSource,
} from '@/lib/cad-editor';
import {
  listDrawings,
  putDrawing,
  setDrawingCloudId,
  type StoredDrawing,
} from '@/lib/drawing-store';
import {
  listCloudDrawings,
  uploadCloudDrawing,
  type CloudDrawing,
} from '@/lib/drawings-client';
import {
  checkDrawingSize,
  convertDwg,
  DrawingImportError,
  drawingKind,
  drawingLimits,
  dxfName,
  MIB,
  unsupportedFile,
  type ImportErrorCode,
  type SizeIssue,
} from '@/lib/dwg-import';
import { dwgThumbnail } from '@/lib/dwg-thumbnail';
import { dxfGeometryKey } from '@/lib/dxf-activity';
import { track } from '@/lib/track';

// Snapshot at most this often, and only after the user has paused.
const AUTOSAVE_EVERY = 15_000;
const IDLE_BEFORE_SAVE = 3_000;
// Editor load: report "slow" after READY_SLOW, give up after READY_GIVE_UP.
const READY_SLOW = 30_000;
const READY_GIVE_UP = 180_000;

/**
 * Where an editor file saves to: its row in this browser and, for Pro, its
 * cloud drawing. Tracked per page load by file name, because the editor
 * names every new drawing "Drawing1.dxf": a new session's Drawing1 gets new
 * slots instead of overwriting the old one. Restoring or opening a stored
 * drawing re-links its slots.
 */
interface Slot {
  localId: string;
  cloudId?: string;
}

export const CLOUD_QUERY_KEY = ['cloud-drawings'];

/** Outcome of an explicit "Save to cloud". */
export type CloudSaveResult =
  | { ok: true }
  | { ok: false; reason: 'not_ready' }
  | { ok: false; reason: 'empty' }
  | { ok: false; reason: 'too_large' }
  | { ok: false; reason: 'error'; message: string };

/**
 * Wires the online editor iframe: logs opened/saved file types (extension
 * and size only), auto-saves the active drawing into this browser — and,
 * for Pro, into cloud drawings — and opens files in the editor on request.
 */
export function useEditorFiles(
  onImportSuccess: () => void,
  onEditorCrash: () => void
) {
  const queryClient = useQueryClient();
  const { data: session, isPending: sessionPending } = useSession();
  const signedIn = !!session?.user;
  const bridge = useRef<EditorBridge | null>(null);
  const dirty = useRef(false);
  const lastInput = useRef(0);
  const trackedAutosave = useRef(false);
  const trackedFirstDrawing = useRef(false);
  const geometryByName = useRef(new Map<string, string>());
  // A preview must not evict any of the recent drawings, or create
  // an unrequested Pro upload. Compare the editor's own small, canonical
  // export byte-for-byte on autosave. An explicit save always wins.
  const templateCopies = useRef(
    new Map<string, { id: string; original: File }>()
  );
  const slots = useRef(new Map<string, Slot>());
  const [recent, setRecent] = useState<StoredDrawing[]>([]);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [cloudSavedAt, setCloudSavedAt] = useState<number | null>(null);
  const [cloudSaving, setCloudSaving] = useState(false);
  const [cloudFailed, setCloudFailed] = useState(false);
  const [hasDrawing, setHasDrawing] = useState(false);
  const [importPhase, setImportPhase] = useState<
    'loading' | 'converting' | 'opening' | null
  >(null);
  const [importError, setImportError] = useState<ImportErrorCode | null>(null);
  const [unsupported, setUnsupported] = useState<ReturnType<
    typeof unsupportedFile
  > | null>(null);
  const [sizeIssue, setSizeIssue] = useState<SizeIssue | null>(null);
  const [thumbnail, setThumbnail] = useState<Blob | null>(null);
  const [cloudTooLarge, setCloudTooLarge] = useState(false);
  const [importedDwg, setImportedDwg] = useState<string | null>(null);
  /** Why the editor failed to load (loader stage or 'timeout'), else null. */
  const [editorError, setEditorError] = useState<string | null>(null);
  const [editorReady, setEditorReady] = useState(false);
  // False until this browser's stored drawings have been read once.
  const [recentLoaded, setRecentLoaded] = useState(false);
  const importController = useRef<AbortController | null>(null);
  const readyTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      importController.current?.abort();
      bridge.current?.dispose();
      if (readyTimer.current) clearInterval(readyTimer.current);
    },
    []
  );

  const cloudQuery = useQuery({
    queryKey: CLOUD_QUERY_KEY,
    queryFn: listCloudDrawings,
    enabled: signedIn,
    staleTime: 60_000,
  });
  const pro = signedIn && !!cloudQuery.data?.pro;
  // The editor waits for entitlement before showing automatic cloud prompts.
  // Signed-in users can retry a failed entitlement request separately.
  const cloudReady =
    !sessionPending &&
    (!signedIn || (!cloudQuery.isPending && !cloudQuery.isError));
  const proRef = useRef(pro);
  proRef.current = pro;

  useEffect(() => {
    listDrawings().then((rows) => {
      setRecent(rows);
      setRecentLoaded(true);
    });
  }, []);

  // Pro: drawings auto-saved in this browser before upgrading (or on a
  // device where Pro wasn't active yet) were never uploaded, because cloud
  // sync only runs on new edits. Upload every non-empty one without a
  // cloudId once per page load, as a new cloud drawing.
  const [migration, setMigration] = useState<{
    uploaded: number;
    failed: number;
  } | null>(null);
  const migrationStarted = useRef(false);
  useEffect(() => {
    if (!pro || migrationStarted.current) return;
    migrationStarted.current = true;
    void (async () => {
      let uploaded = 0;
      let failed = 0;
      for (const row of await listDrawings()) {
        if (row.cloudId) continue;
        if (row.data.size > MAX_DRAWING_BYTES) {
          failed++;
          continue;
        }
        try {
          const file = new File([row.data], row.name);
          if (await isEmptyDxf(file)) continue;
          const saved = await uploadCloudDrawing(file, { checkpoint: true });
          await setDrawingCloudId(row.id, saved.id);
          // A slot already open on this row keeps saving into the same
          // cloud drawing instead of creating a second one.
          for (const s of slots.current.values())
            if (s.localId === row.id && !s.cloudId) s.cloudId = saved.id;
          uploaded++;
        } catch (e) {
          console.error('[cloud] local migration failed', e);
          failed++;
        }
      }
      if (uploaded || failed) {
        track('cloud_migrate_local', { uploaded, failed });
        setRecent(await listDrawings());
        void queryClient.invalidateQueries({ queryKey: CLOUD_QUERY_KEY });
      }
      setMigration({ uploaded, failed });
    })();
  }, [pro, queryClient]);

  const slot = useCallback((name: string) => {
    let s = slots.current.get(name);
    if (!s) slots.current.set(name, (s = { localId: crypto.randomUUID() }));
    return s;
  }, []);

  /** Upload to the cloud; resolves to the error message, or null on success. */
  const uploadToCloud = useCallback(
    async (
      file: File,
      checkpoint: boolean,
      mode: 'manual' | 'autosave' | 'editor_save' = 'autosave'
    ): Promise<string | null> => {
      const s = slot(file.name);
      setCloudSaving(true);
      try {
        const upload = (id?: string) =>
          uploadCloudDrawing(file, { id, checkpoint });
        // The linked drawing may have been deleted in another tab.
        const saved = await upload(s.cloudId).catch((e) => {
          if (s.cloudId && /not found/i.test(e.message)) return upload();
          throw e;
        });
        if (s.cloudId !== saved.id) {
          s.cloudId = saved.id;
          void setDrawingCloudId(s.localId, saved.id);
        }
        track('cloud_save_success', { mode, checkpoint: checkpoint ? 1 : 0 });
        setCloudSavedAt(Date.now());
        setCloudFailed(false);
        queryClient.setQueryData(
          CLOUD_QUERY_KEY,
          (old: { pro: boolean; items: CloudDrawing[] } | undefined) =>
            old && {
              ...old,
              items: [
                {
                  ...saved,
                  createdAt: String(saved.createdAt),
                  updatedAt: new Date().toISOString(),
                },
                ...old.items.filter((d) => d.id !== saved.id),
              ],
            }
        );
        return null;
      } catch (e) {
        track('cloud_save_failed', { mode, stage: 'upload' });
        console.error('[cloud] sync failed', e);
        setCloudFailed(true);
        return (e instanceof Error && e.message) || 'Unknown error';
      } finally {
        setCloudSaving(false);
      }
    },
    [queryClient, slot]
  );

  const store = useCallback(
    async (file: File, checkpoint = false, imported = false) => {
      if (fileExt(file.name) !== 'dxf') return;
      setCloudTooLarge(file.size > MAX_DRAWING_BYTES);
      const geometry = await dxfGeometryKey(file);
      if (!geometry) return;
      const copy = templateCopies.current.get(file.name);
      if (copy) {
        if (
          !checkpoint &&
          !imported &&
          copy.original.size === file.size &&
          (await copy.original.text()) === (await file.text())
        )
          return;
        templateCopies.current.delete(file.name);
        if (!imported)
          track('online_template_save', {
            template: copy.id,
            mode: checkpoint ? 'manual' : 'auto',
          });
      }
      setHasDrawing(true);
      if (
        !imported &&
        !trackedFirstDrawing.current &&
        lastInput.current > 0 &&
        geometryByName.current.get(file.name) !== geometry
      ) {
        trackedFirstDrawing.current = true;
        track('online_first_drawing');
      }
      geometryByName.current.set(file.name, geometry);
      const s = slot(file.name);
      const rows = await putDrawing({
        id: s.localId,
        file,
        cloudId: s.cloudId,
      });
      if (rows.length) {
        setRecent(rows);
        setSavedAt(Date.now());
      }
      if (!trackedAutosave.current) {
        trackedAutosave.current = true;
        track('online_autosave');
      }
      // Oversized local drawings cannot sync. Don't upload and retry them
      // every 15 seconds, or leave a previous cloud "saved" time on screen.
      if (file.size > MAX_DRAWING_BYTES) {
        setCloudSavedAt(null);
        return;
      }
      // Failed sync: stay dirty so the next tick retries.
      if (
        proRef.current &&
        (await uploadToCloud(
          file,
          checkpoint,
          checkpoint ? 'editor_save' : 'autosave'
        )) !== null
      )
        dirty.current = true;
    },
    [slot, uploadToCloud]
  );

  const autosave = useCallback(async () => {
    const b = bridge.current;
    if (!b || !dirty.current || importController.current) return;
    dirty.current = false;
    const file = await b.snapshot();
    if (file) await store(file);
  }, [store]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (Date.now() - lastInput.current >= IDLE_BEFORE_SAVE) void autosave();
    }, AUTOSAVE_EVERY);
    const onHide = () => {
      if (document.visibilityState === 'hidden') void autosave();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [autosave]);

  /** Convert locally, open, and confirm through an export from the editor. */
  const openFile = useCallback(
    /** `template` marks a clean starter copy (template or block): it isn't kept as a user drawing until edited. */
    async (file: File, template?: string) => {
      if (importController.current) {
        setImportError('busy');
        return false;
      }
      const ext = fileExt(file.name);
      if (!template)
        track('online_file_open', {
          ext,
          size_kb: Math.round(file.size / 1024),
        });
      const controller = new AbortController();
      importController.current = controller;
      setImportError(null);
      setSizeIssue(null);
      setThumbnail(null);
      setImportedDwg(null);
      setImportPhase(ext === 'dwg' ? 'loading' : 'opening');
      const started = Date.now();
      try {
        const kind = await drawingKind(file);
        if (controller.signal.aborted)
          throw new DrawingImportError('cancelled');
        const limits = drawingLimits();
        if (kind === 'dxf') checkDrawingSize('dxf', file.size, limits.dxf);
        if (kind === 'dwg' && file.size >= 8 * MIB) {
          const preview = await dwgThumbnail(file).catch(() => null);
          if (controller.signal.aborted)
            throw new DrawingImportError('cancelled');
          setThumbnail(preview);
        }
        const drawing =
          kind === 'dwg'
            ? await convertDwg(
                file,
                controller.signal,
                () => setImportPhase('converting'),
                limits
              )
            : new File([file], dxfName(file.name), { type: file.type });
        setImportPhase('opening');
        let b: EditorBridge | null = null;
        // Wait as long as the editor itself may still finish loading.
        for (let waited = 0; waited < READY_GIVE_UP; waited += 250) {
          if (controller.signal.aborted)
            throw new DrawingImportError('cancelled');
          b = bridge.current;
          if (b?.ready() || b?.loadState()?.error) break;
          await new Promise((r) => setTimeout(r, 250));
        }
        if (!b?.ready()) throw new DrawingImportError('not_ready');
        // An AI drawing or a large DWG can finish while another tab is open.
        await whenVisible(controller.signal);
        if (controller.signal.aborted)
          throw new DrawingImportError('cancelled');
        const confirmed = b.open(drawing)
          ? await b.confirmOpen(drawing.name, controller.signal)
          : null;
        if (!confirmed) {
          throw new DrawingImportError(
            controller.signal.aborted ? 'cancelled' : 'open_failed'
          );
        }
        if (controller.signal.aborted)
          throw new DrawingImportError('cancelled');
        setThumbnail(null);
        if (template) {
          const geometry = await dxfGeometryKey(confirmed);
          if (!geometry) throw new DrawingImportError('open_failed');
          geometryByName.current.set(confirmed.name, geometry);
          templateCopies.current.set(confirmed.name, {
            id: template,
            original: confirmed,
          });
          setCloudTooLarge(false);
          setSavedAt(null);
          setCloudSavedAt(null);
          // Like a blank drawing, a clean copy isn't a user drawing yet.
          setHasDrawing(false);
          track('online_template_open', {
            template,
            duration_ms: Date.now() - started,
          });
          return true;
        }
        // Keep imported files in the existing recent-drawings store.
        onImportSuccess();
        void store(confirmed, false, true).catch(() => {});
        track('online_import_success', {
          ext,
          ...(kind !== ext && { detected: kind }),
          duration_ms: Date.now() - started,
          dxf_kb: Math.round(drawing.size / 1024),
        });
        if (kind === 'dwg') setImportedDwg(drawing.name);
        return true;
      } catch (error) {
        const code =
          error instanceof DrawingImportError ? error.code : 'conversion';
        const issue =
          error instanceof DrawingImportError ? error.sizeIssue : undefined;
        setSizeIssue(issue ?? null);
        if (code === 'cancelled' || code === 'too_large') setThumbnail(null);
        setUnsupported(
          code === 'unsupported' ? unsupportedFile(file.name) : null
        );
        setImportError(code);
        // A crashed editor can't open anything else until it's reloaded.
        const crashed = !!bridge.current?.crashed();
        if (crashed) onEditorCrash();
        track(template ? 'online_template_failed' : 'online_import_failed', {
          ...(template && { template }),
          ext,
          reason: crashed ? 'editor_crashed' : code,
          ...(code === 'open_failed' && {
            step: bridge.current?.openIssue() ?? 'not_asked',
          }),
          // The extension alone, to see which formats people bring.
          ...(code === 'unsupported' && {
            file_ext:
              /\.([a-z0-9]{1,8})$/i.exec(file.name)?.[1].toLowerCase() ??
              'none',
          }),
          ...(issue && {
            stage: issue.stage,
            size_kb: Math.round(issue.bytes / 1024),
            limit_mib: issue.limit / MIB,
          }),
        });
        return false;
      } finally {
        importController.current = null;
        setImportPhase(null);
      }
    },
    [onEditorCrash, onImportSuccess, store]
  );

  const onFrameLoad = useCallback(
    (frame: HTMLIFrameElement) => {
      if (bridge.current) importController.current?.abort();
      bridge.current?.dispose();
      if (readyTimer.current) clearInterval(readyTimer.current);
      bridge.current = attachEditor(frame, {
        onUserOpen: (file) => {
          void openFile(file);
          return true;
        },
        onUserSave: (file) => {
          track('online_file_save', { ext: fileExt(file.name) });
          // An explicit save starts a new cloud version.
          void store(file, true);
        },
        onInput: () => {
          dirty.current = true;
          lastInput.current = Date.now();
        },
      });
      setEditorError(null);
      setEditorReady(false);
      const started = Date.now();
      let reportedSlow = false;
      let wasHidden = document.visibilityState === 'hidden';
      const stop = () => {
        if (readyTimer.current) clearInterval(readyTimer.current);
        readyTimer.current = null;
      };
      // The editor is ~11 MB: on slow connections it takes well over 30s,
      // which used to be reported as a failure. Now: a real loader error is
      // reported at once, a slow load is noted at READY_SLOW and keeps
      // going, and only READY_GIVE_UP without progress to ready is a timeout.
      const checkReady = () => {
        const b = bridge.current;
        const elapsed = Date.now() - started;
        if (document.visibilityState === 'hidden') wasHidden = true;
        if (b?.ready()) {
          track('online_editor_ready', {
            duration_ms: elapsed,
            ...(reportedSlow && { slow: 1 }),
          });
          setEditorReady(true);
          return stop();
        }
        const load = b?.loadState() ?? null;
        const detail = {
          stage: load?.stage ?? 'unknown',
          pct: load ? Math.round((100 * load.loaded) / load.total) : -1,
          hidden: wasHidden ? 1 : 0,
        };
        if (load?.error) {
          track('online_editor_failed', {
            ...detail,
            reason: load.error.stage,
            message: load.error.message,
          });
          setEditorError(load.error.stage);
          return stop();
        }
        if (!reportedSlow && elapsed >= READY_SLOW) {
          reportedSlow = true;
          track('online_editor_slow', detail);
        }
        if (elapsed >= READY_GIVE_UP) {
          track('online_editor_failed', { ...detail, reason: 'timeout' });
          // Downloaded but never started is the graphics, not the network.
          setEditorError(load?.stage === 'started' ? 'init' : 'timeout');
          stop();
        }
      };
      readyTimer.current = setInterval(checkReady, 250);
      checkReady();
    },
    [openFile, store]
  );

  const restore = useCallback(
    (drawing: StoredDrawing) => {
      track('online_restore');
      slots.current.set(dxfName(drawing.name), {
        localId: drawing.id,
        cloudId: drawing.cloudId,
      });
      return openFile(new File([drawing.data], drawing.name));
    },
    [openFile]
  );

  /** Open a cloud drawing; later saves of that name go back into it. */
  const openCloud = useCallback(
    (drawing: CloudDrawing, file: File) => {
      slots.current.set(dxfName(file.name), {
        localId: crypto.randomUUID(),
        cloudId: drawing.id,
      });
      return openFile(file);
    },
    [openFile]
  );

  /** Save the active drawing to the cloud now, as a new version. */
  const saveToCloud = useCallback(async (): Promise<CloudSaveResult> => {
    track('cloud_save_click', { pro: proRef.current ? 1 : 0 });
    try {
      // null: editor still booting, or an auto-save snapshot is in flight.
      const file = await bridge.current?.snapshot();
      if (!file) {
        track('cloud_save_failed', {
          mode: 'manual',
          stage: 'snapshot',
          reason: 'not_ready',
        });
        return { ok: false, reason: 'not_ready' };
      }
      if (file.size > MAX_DRAWING_BYTES) {
        setCloudTooLarge(true);
        track('cloud_save_failed', {
          mode: 'manual',
          stage: 'size',
          reason: 'too_large',
        });
        return { ok: false, reason: 'too_large' };
      }
      if (await isEmptyDxf(file)) {
        track('cloud_save_failed', {
          mode: 'manual',
          stage: 'snapshot',
          reason: 'empty',
        });
        return { ok: false, reason: 'empty' };
      }
      const s = slot(file.name);
      const rows = await putDrawing({
        id: s.localId,
        file,
        cloudId: s.cloudId,
      });
      if (rows.length) setRecent(rows);
      const message = await uploadToCloud(file, true, 'manual');
      return message === null
        ? { ok: true }
        : { ok: false, reason: 'error', message };
    } catch (error) {
      track('cloud_save_failed', { mode: 'manual', stage: 'local' });
      setCloudFailed(true);
      return {
        ok: false,
        reason: 'error',
        message: error instanceof Error ? error.message : 'Save failed',
      };
    }
  }, [slot, uploadToCloud]);

  /** Paste DXF into the open drawing as one block; false if it didn't take. */
  const insertDxf = useCallback(async (build: InsertSource) => {
    const b = bridge.current;
    if (!b || importController.current) return false;
    const ok = await b.insert(build);
    if (ok) {
      // Synthetic keystrokes don't count as user input: save it anyway.
      dirty.current = true;
      lastInput.current = Date.now();
    }
    return ok;
  }, []);

  return {
    insertDxf,
    importPhase,
    importError,
    unsupported,
    sizeIssue,
    thumbnail,
    cloudTooLarge,
    importedDwg,
    editorError,
    editorReady,
    recentLoaded,
    cancelImport: () => importController.current?.abort(),
    onFrameLoad,
    recent,
    savedAt,
    restore,
    openFile,
    openCloud,
    saveToCloud,
    signedIn,
    cloudReady,
    cloudLoadFailed: signedIn && cloudQuery.isError,
    retryCloud: cloudQuery.refetch,
    pro,
    migration,
    hasDrawing,
    cloud: cloudQuery.data?.items ?? [],
    cloudSavedAt,
    cloudSaving,
    cloudFailed,
  };
}

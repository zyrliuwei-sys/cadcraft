/**
 * Same-origin bridge into the hosted CADCraft web build (public/cadcraft-app).
 *
 * The build exposes no JS API, so we drive it the way a user would: Ctrl+S
 * makes it click a temporary `<a download>` holding a blob (we read the blob),
 * Ctrl+O makes it click a hidden file input (we fill it). Saving mid-command
 * doesn't interrupt the command. If upstream changes its DOM, everything here
 * quietly stops working and the editor itself is untouched.
 */

import { MIB } from './dwg-format';

type EditorWindow = Window & typeof globalThis;

export interface EditorHandlers {
  /** The user picked a file with the editor's Open dialog. */
  /** Return true to handle the import outside the editor (e.g. DWG conversion). */
  onUserOpen?: (file: File) => boolean | void;
  /** The user saved or exported (the download still happens). */
  onUserSave?: (file: File) => void;
  /** Real keyboard or pointer input inside the editor. */
  onInput?: () => void;
}

/** What public/cadcraft-app/index.html reports while it loads. */
export interface EditorLoadState {
  stage: string;
  loaded: number;
  total: number;
  error: { stage: string; message: string } | null;
}

/** DXF to paste, and its extents, in the drawing's $INSUNITS code. */
export type InsertSource = (units: number) => {
  dxf: string;
  bounds: readonly [left: number, bottom: number, right: number, top: number];
};

export interface EditorBridge {
  ready: () => boolean;
  /** Loader progress/error; null if the page predates the reporting loader. */
  loadState: () => EditorLoadState | null;
  /** Snapshot of the active drawing as DXF, without downloading anything. */
  snapshot: (timeout?: number) => Promise<File | null>;
  /**
   * Paste DXF text into the active drawing as one block, to the right of
   * what is already there. `bounds` are the pasted geometry's own extents.
   * Resolves false if the editor didn't take it (no drawing open, busy, …).
   */
  insert: (build: InsertSource) => Promise<boolean>;
  /** Open a file in a new editor tab. */
  open: (file: File) => boolean;
  /** Confirm the editor can export the imported drawing under its new name. */
  confirmOpen: (name: string, signal: AbortSignal) => Promise<File | null>;
  /**
   * Why the last confirmOpen gave up: the editor never asked for the file,
   * never exported anything, or kept exporting a different drawing.
   */
  openIssue: () => 'no_picker' | 'no_export' | 'other_drawing' | null;
  /** The editor hit a fatal WASM error (usually out of memory). */
  crashed: () => boolean;
  dispose: () => void;
}

const SAVE_TIMEOUT = 3000;
/** Press Ctrl+O again when the editor hasn't reacted after this long. */
const OPEN_RETRY = 400;
const INSERT_SNAPSHOT_TIMEOUT = 15_000;
const FIRST_SNAPSHOT_TIMEOUT = 2500;
/** How long a snapshot export that missed its timeout is still expected. */
const LATE_EXPORT_WINDOW = 10_000;
/**
 * Wait until the page is on screen. In a background tab the browser stops
 * drawing frames and slows timers to one a minute, so the editor can't react.
 */
export function whenVisible(signal?: AbortSignal) {
  if (document.visibilityState !== 'hidden' || signal?.aborted)
    return Promise.resolve();
  return new Promise<void>((resolve) => {
    const done = () => {
      if (document.visibilityState === 'hidden' && !signal?.aborted) return;
      document.removeEventListener('visibilitychange', done);
      signal?.removeEventListener('abort', done);
      resolve();
    };
    document.addEventListener('visibilitychange', done);
    signal?.addEventListener('abort', done);
  });
}

/** A time limit that starts over when the page comes back on screen. */
function visibleLimit(ms: number) {
  let end = Date.now() + ms;
  const restart = () => {
    end = Date.now() + ms;
  };
  document.addEventListener('visibilitychange', restart);
  return {
    left: () => document.visibilityState === 'hidden' || Date.now() < end,
    stop: () => document.removeEventListener('visibilitychange', restart),
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** $EXTMIN/$EXTMAX from a DXF header, or null for an empty drawing. */
function dxfExtents(text: string) {
  const read = (name: string) => {
    const m = text.match(
      new RegExp(
        `\\$${name}\\r?\\n\\s*10\\r?\\n([^\\r\\n]+)\\r?\\n\\s*20\\r?\\n([^\\r\\n]+)`
      )
    );
    return m ? [Number(m[1]), Number(m[2])] : null;
  };
  const min = read('EXTMIN');
  const max = read('EXTMAX');
  if (!min || !max) return null;
  const all = [...min, ...max];
  if (all.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e19)) return null;
  if (min[0] > max[0] || min[1] > max[1]) return null;
  return { minX: min[0], minY: min[1], maxX: max[0], maxY: max[1] };
}

/**
 * The $INSUNITS code to draw a pasted block in: centimetres or metres when
 * the drawing says so, else 4 (mm). Imperial codes are not trusted: new
 * drawings in the editor default to inches although most people draw them
 * in millimetres, and a block pasted into one must keep its real size.
 */
function drawingUnits(text: string): number {
  const m = text.match(/\$INSUNITS\r?\n\s*70\r?\n\s*(\d+)/);
  const units = m ? Number(m[1]) : 0;
  return units === 5 || units === 6 ? units : 4;
}

const countInserts = (text: string) =>
  (text.match(/\r?\n\s*0\r?\nINSERT\r?\n/g) ?? []).length;

/** A coordinate the command line accepts: no exponent, at most 3 decimals. */
const coord = (v: number) => String(Math.round(v * 1000) / 1000);

export function attachEditor(
  frame: HTMLIFrameElement,
  handlers: EditorHandlers
): EditorBridge | null {
  try {
    const win = frame.contentWindow as EditorWindow | null;
    const doc = frame.contentDocument;
    if (!win || !doc) return null;

    let pendingSave: ((file: File | null) => void) | null = null;
    // A snapshot export that arrives after its timeout must not be treated
    // as the user's own save (which would download the file).
    let lateExportUntil = 0;
    let pendingOpen: File | null = null;
    let pickerFed = false;
    let ignorePickerUntil = 0;
    let focusBeforeOpen: HTMLElement | null = null;
    let largeDrawing = false;
    let crashed = false;
    let openIssue: ReturnType<EditorBridge['openIssue']> = null;

    const onError = (event: ErrorEvent) => {
      if (event.error?.name !== 'RuntimeError') return;
      crashed = true;
      pendingSave?.(null);
      pendingSave = null;
    };
    win.addEventListener('error', onError);

    const press = (key: string, keyCode: number) => {
      const canvas = doc.getElementById('cadcraft_canvas');
      if (!canvas) return false;
      // The editor ignores keys while it's unfocused (e.g. right after a
      // click on our "Save to cloud" button): focus it for the keystroke,
      // then hand focus back so auto-save never steals it.
      const host = frame.ownerDocument;
      const prev = host.activeElement as HTMLElement | null;
      const refocus =
        prev && prev !== frame && prev !== host.body ? prev : null;
      canvas.focus({ preventScroll: true });
      for (const type of ['keydown', 'keyup']) {
        canvas.dispatchEvent(
          new win.KeyboardEvent(type, {
            key,
            code: `Key${key.toUpperCase()}`,
            keyCode,
            ctrlKey: true,
            bubbles: true,
            cancelable: true,
          })
        );
      }
      refocus?.focus({ preventScroll: true });
      return true;
    };

    const keyCodes: Record<string, [string, number]> = {
      Enter: ['Enter', 13],
      Escape: ['Escape', 27],
      ',': ['Comma', 188],
      '.': ['Period', 190],
      '-': ['Minus', 189],
    };
    /** A plain keystroke on the canvas; the command line picks up typing. */
    const typeKey = (key: string) => {
      const canvas = doc.getElementById('cadcraft_canvas');
      if (!canvas) return false;
      const [code, keyCode] =
        keyCodes[key] ??
        (/\d/.test(key)
          ? [`Digit${key}`, key.charCodeAt(0)]
          : [`Key${key.toUpperCase()}`, key.toUpperCase().charCodeAt(0)]);
      canvas.focus({ preventScroll: true });
      for (const type of ['keydown', 'keyup']) {
        canvas.dispatchEvent(
          new win.KeyboardEvent(type, {
            key,
            code,
            keyCode,
            bubbles: true,
            cancelable: true,
          })
        );
      }
      return true;
    };
    /**
     * Wait until the editor has drawn a frame. Scrolled out of view it
     * is throttled to a few frames a second, and keys that land in the same
     * frame as an Enter go to the wrong prompt, so every step waits.
     */
    const settle = () =>
      Promise.race([
        new Promise<void>((resolve) =>
          win.requestAnimationFrame(() => resolve())
        ),
        sleep(1000),
      ]).then(() => sleep(40));
    /** Type a command line and submit it, then let the editor catch up. */
    const typeLine = async (text: string) => {
      for (const ch of text) {
        if (!typeKey(ch)) return false;
        await sleep(10);
      }
      const ok = typeKey('Enter');
      await settle();
      return ok;
    };
    const cancel = async () => {
      typeKey('Escape');
      typeKey('Escape');
      await settle();
    };

    const anchor = win.HTMLAnchorElement.prototype;
    const anchorClick = anchor.click;
    anchor.click = function (this: HTMLAnchorElement) {
      if (this.download && this.href.startsWith('blob:')) {
        // Read the blob now: the editor may revoke the URL right after.
        const name = this.download;
        const file = fetch(this.href)
          .then((r) => r.blob())
          .then((b) => new File([b], name, { type: b.type }));
        if (pendingSave) {
          const resolve = pendingSave;
          pendingSave = null;
          file.then(resolve, () => resolve(null));
          return; // our snapshot: no download
        }
        if (Date.now() < lateExportUntil) {
          lateExportUntil = 0;
          return; // a timed-out snapshot finishing late
        }
        file.then((f) => handlers.onUserSave?.(f)).catch(() => {});
      }
      return anchorClick.call(this);
    };

    const input = win.HTMLInputElement.prototype;
    const inputClick = input.click;
    input.click = function (this: HTMLInputElement) {
      if (pendingOpen && this.type === 'file') {
        const file = pendingOpen;
        pendingOpen = null;
        pickerFed = true;
        ignorePickerUntil = Date.now() + OPEN_RETRY * 2;
        const dt = new win.DataTransfer();
        dt.items.add(new win.File([file], file.name, { type: file.type }));
        this.files = dt.files;
        this.dataset.ccRestore = '1';
        this.dispatchEvent(new win.Event('change', { bubbles: true }));
        delete this.dataset.ccRestore;
        return;
      }
      // A repeated Ctrl+O that the editor handled late: no file picker.
      if (this.type === 'file' && Date.now() < ignorePickerUntil) return;
      return inputClick.call(this);
    };

    const onChange = (e: Event) => {
      const el = e.target as HTMLInputElement | null;
      if (
        el?.type !== 'file' ||
        el.dataset.ccRestore ||
        el.id !== 'cadcraft_open_input'
      )
        return;
      const file = el.files?.[0];
      if (file && handlers.onUserOpen?.(file)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    // Intercept before the Rust listener reads DWG bytes as unsupported input.
    doc.addEventListener('change', onChange, true);
    const onDrop = (e: DragEvent) => {
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (
        !files.some((f) => /\.(dwg|dxf)$/i.test(f.name)) ||
        !handlers.onUserOpen
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      for (const file of files) handlers.onUserOpen(file);
    };
    doc.addEventListener('drop', onDrop, true);
    const onInput = (e: Event) => {
      if (e.isTrusted) handlers.onInput?.();
    };
    // Capture phase: the editor stops propagation of its canvas input.
    for (const type of ['keydown', 'pointerup']) {
      doc.addEventListener(type, onInput, true);
    }

    const ready = () =>
      !doc.getElementById('cadcraft_loading') &&
      !!doc.getElementById('cadcraft_canvas');

    const bridge: EditorBridge = {
      ready,
      loadState: () =>
        (win as unknown as { __cadcraftLoad?: EditorLoadState })
          .__cadcraftLoad ?? null,
      snapshot: (timeout) =>
        new Promise((resolve) => {
          if (!ready() || pendingSave) return resolve(null);
          pendingSave = resolve;
          setTimeout(
            () => {
              if (pendingSave === resolve) {
                pendingSave = null;
                // In the background the export only runs once the user is back.
                lateExportUntil = Infinity;
                void whenVisible().then(() => {
                  if (lateExportUntil === Infinity)
                    lateExportUntil = Date.now() + LATE_EXPORT_WINDOW;
                });
                resolve(null);
              }
            },
            timeout ?? (largeDrawing ? 30_000 : SAVE_TIMEOUT)
          );
          if (!press('s', 83)) {
            pendingSave = null;
            resolve(null);
          }
        }),
      open: (file) => {
        if (!ready()) return false;
        largeDrawing = file.size >= 16 * MIB;
        const canvas = doc.getElementById('cadcraft_canvas');
        if (!canvas) return false;
        pendingOpen = file;
        pickerFed = false;
        const active = frame.ownerDocument.activeElement as HTMLElement | null;
        if (active !== frame) focusBeforeOpen = active;
        canvas.focus({ preventScroll: true });
        // The editor can drop a shortcut that follows a focus change, so
        // press Ctrl+O until it asks for the file. Then stop waiting: don't
        // leave a stale file for the user's next Open click.
        const limit = visibleLimit(largeDrawing ? 30_000 : SAVE_TIMEOUT);
        void (async () => {
          while (pendingOpen === file && limit.left()) {
            await whenVisible();
            await settle();
            if (pendingOpen !== file) break;
            press('o', 79);
            await sleep(OPEN_RETRY);
          }
          limit.stop();
          if (pendingOpen === file) pendingOpen = null;
        })();
        return true;
      },
      confirmOpen: async (name, signal) => {
        // A file-picker event alone isn't success. Wait for the active drawing
        // to export under the imported name, proving the editor decoded it.
        // The canvas keeps the focus meanwhile, or the export shortcut is
        // dropped as well.
        const limit = visibleLimit(largeDrawing ? 90_000 : 10_000);
        openIssue = 'no_picker';
        try {
          while (!signal.aborted && !crashed && limit.left()) {
            await whenVisible(signal);
            await sleep(largeDrawing ? 1_000 : 250);
            if (signal.aborted || crashed) return null;
            if (pendingOpen) continue;
            if (openIssue === 'no_picker' && pickerFed) openIssue = 'no_export';
            const file = await bridge.snapshot();
            if (file?.name === name) {
              openIssue = null;
              return file;
            }
            if (file) openIssue = 'other_drawing';
          }
          return null;
        } finally {
          limit.stop();
          // Hand focus back, unless the user has moved it.
          const host = frame.ownerDocument;
          if (focusBeforeOpen !== host.body && host.activeElement === frame)
            focusBeforeOpen?.focus({ preventScroll: true });
          focusBeforeOpen = null;
        }
      },
      insert: async (build) => {
        if (!ready() || crashed) return false;
        // Focus the canvas and end any running command first: right after
        // focus moves to the editor its first shortcut can be dropped.
        await cancel();
        // While the editor is scrolled out of view the browser throttles it
        // and the first shortcut is sometimes lost; an auto-save snapshot
        // may also be in flight. Retry soon rather than wait out the timeout.
        let before = await bridge.snapshot(FIRST_SNAPSHOT_TIMEOUT);
        if (!before) {
          await sleep(300);
          before = await bridge.snapshot(INSERT_SNAPSHOT_TIMEOUT);
        }
        if (!before) return false;
        const text = await before.text();
        const inserts = countInserts(text);
        const ext = dxfExtents(text);
        const { dxf, bounds } = build(drawingUnits(text));
        const [left, bottom, right] = bounds;
        const gap = (right - left) * 0.25;
        const x = ext ? ext.maxX + gap - left : 0;
        const y = ext ? ext.minY - bottom : 0;
        const canvas = doc.getElementById('cadcraft_canvas');
        if (!canvas) return false;
        // A paste event loads the text into the editor's clipboard and
        // starts PASTECLIP; cancel that and paste it as one block instead,
        // so the user can select or delete it with a single click.
        const data = new win.DataTransfer();
        data.setData('text/plain', dxf);
        canvas.focus({ preventScroll: true });
        canvas.dispatchEvent(
          new win.ClipboardEvent('paste', {
            clipboardData: data,
            bubbles: true,
            cancelable: true,
          })
        );
        await settle();
        await cancel();
        await typeLine('pasteblock');
        await typeLine(`${coord(x)},${coord(y)}`);
        // Drop the selection the paste leaves behind before typing more, and
        // use full option names only: if a keystroke is ever lost, nothing
        // is selected and no one-letter alias (E = ERASE) can run.
        await cancel();
        await typeLine('zoom');
        await typeLine('extents');
        await cancel();
        const after = await bridge.snapshot(INSERT_SNAPSHOT_TIMEOUT);
        return !!after && countInserts(await after.text()) > inserts;
      },
      openIssue: () => openIssue,
      crashed: () => crashed,
      dispose: () => {
        win.removeEventListener('error', onError);
        if (anchor.click !== anchorClick) anchor.click = anchorClick;
        if (input.click !== inputClick) input.click = inputClick;
        doc.removeEventListener('change', onChange, true);
        doc.removeEventListener('drop', onDrop, true);
        for (const type of ['keydown', 'pointerup'])
          doc.removeEventListener(type, onInput, true);
        pendingSave?.(null);
        pendingSave = null;
        pendingOpen = null;
      },
    };
    return bridge;
  } catch {
    return null;
  }
}

const KNOWN_EXTS = ['dxf', 'dwg', 'svg', 'png', 'pdf'];

export function fileExt(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return KNOWN_EXTS.includes(ext) ? ext : 'other';
}

/** A DXF whose ENTITIES section is empty (a fresh, untouched drawing). */
export async function isEmptyDxf(file: File) {
  const text = await file.text();
  return /ENTITIES\r?\n\s*0\r?\nENDSEC/.test(text);
}

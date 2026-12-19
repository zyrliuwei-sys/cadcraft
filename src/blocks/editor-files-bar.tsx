import { useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  CloudUpload,
  FileText,
  FolderOpen,
  LayoutGrid,
} from 'lucide-react';

import type { StoredDrawing } from '@/lib/drawing-store';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';

function ago(t: number) {
  const rtf = new Intl.RelativeTimeFormat(getLocale(), { numeric: 'auto' });
  const s = Math.round((t - Date.now()) / 1000);
  if (s > -60) return rtf.format(0, 'second');
  if (s > -3600) return rtf.format(Math.round(s / 60), 'minute');
  if (s > -86400) return rtf.format(Math.round(s / 3600), 'hour');
  return rtf.format(Math.round(s / 86400), 'day');
}

const clock = (t: number) =>
  new Date(t).toLocaleTimeString(getLocale(), {
    hour: '2-digit',
    minute: '2-digit',
  });

const chip =
  'hover:border-foreground bg-background flex h-9 items-center gap-2 border px-3 transition-colors disabled:opacity-60';

/**
 * Strip above the online editor: auto-save status, recent drawings in this
 * browser, and where the drawing lives (this browser, or synced to cloud).
 */
export function EditorFilesBar({
  recent,
  savedAt,
  onRestore,
  onShowTemplates,
  pro,
  cloudSavedAt,
  cloudSaving,
  cloudFailed,
}: {
  recent: StoredDrawing[];
  savedAt: number | null;
  onShowTemplates?: () => void;
  onRestore: (drawing: StoredDrawing) => Promise<boolean>;
  pro: boolean;
  cloudSavedAt: number | null;
  cloudSaving: boolean;
  cloudFailed: boolean;
}) {
  const [opening, setOpening] = useState<string | null>(null);

  const open = async (d: StoredDrawing) => {
    setOpening(d.name);
    await onRestore(d);
    setOpening(null);
  };

  return (
    <div
      className={cn(
        'bg-muted/50 group-fullscreen/editor:max-w-none mx-auto flex w-full flex-wrap items-center gap-2 border-x border-t px-4 py-2 text-sm md:max-w-(--editor-fit-width) md:gap-x-2',
        !onShowTemplates && 'max-md:hidden'
      )}
    >
      {onShowTemplates && (
        <button
          type="button"
          className={cn(chip, 'phone:h-11 shrink-0 font-semibold')}
          onClick={onShowTemplates}
        >
          <LayoutGrid className="text-signal-ink size-4" aria-hidden />
          {m['cad.online.templates']()}
        </button>
      )}
      {recent.length > 0 && (
        <div
          role="group"
          aria-label={m['cad.online.files_recent']()}
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          {recent.map((d, index) => (
            <button
              key={d.id}
              type="button"
              onClick={() => open(d)}
              disabled={opening !== null}
              title={m['cad.online.files_open']()}
              className={cn(
                chip,
                'phone:h-11 min-w-0 flex-1',
                index > 0 && 'max-md:hidden',
                opening === d.name && 'animate-pulse'
              )}
            >
              <FileText className="size-4 shrink-0" />
              <span className="truncate font-medium">{d.name}</span>
              <span className="text-muted-foreground ml-auto shrink-0 max-xl:hidden">
                {ago(d.savedAt)}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Its own line under the drawings, so those can fill the row. */}
      <div
        className={cn(
          'hidden flex-1 items-center gap-2 md:flex',
          recent.length > 0 && 'basis-full text-xs'
        )}
      >
        {savedAt ? (
          <span className="text-muted-foreground flex items-center gap-1.5">
            <Check className="size-4" />
            {m['cad.online.files_saved']({ time: clock(savedAt) })}
          </span>
        ) : (
          !recent.length && (
            <span className="text-muted-foreground flex items-center gap-1.5">
              <Check className="size-4" />
              {m['cad.online.files_autosave_on']()}
            </span>
          )
        )}
        <div className="ml-auto flex items-center gap-2">
          {pro && cloudFailed && !cloudSaving && (
            <span className="text-destructive flex items-center gap-1.5 font-medium">
              <CloudOff className="size-4" />
              {m['cad.cloud.sync_failed']()}
            </span>
          )}
          {pro && !cloudFailed && (cloudSaving || cloudSavedAt) && (
            <span className="text-muted-foreground flex items-center gap-1.5">
              <Cloud className="size-4" />
              {cloudSaving
                ? m['cad.cloud.syncing']()
                : m['cad.cloud.synced']({ time: clock(cloudSavedAt!) })}
            </span>
          )}
          {!pro && (
            <span className="text-muted-foreground">
              {m['cad.cloud.local_hint']()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Cloud buttons beside the editor controls: Save to cloud (the upsell for
 * free users) and, once there are cloud drawings, the list.
 */
export function CloudActions({
  pro,
  hasCloud,
  saving,
  disabled,
  onSave,
  onShowList,
}: {
  pro: boolean;
  /** Has cloud drawings (still listed after Pro ends). */
  hasCloud: boolean;
  saving: boolean;
  disabled?: boolean;
  onSave: () => void;
  onShowList: () => void;
}) {
  return (
    <>
      {(pro || hasCloud) && (
        <button
          type="button"
          onClick={onShowList}
          className="hover:border-foreground phone:h-11 inline-flex h-10 items-center gap-2 border px-2 text-xs font-semibold transition-colors sm:px-3 sm:text-sm"
        >
          <FolderOpen className="size-4" />
          {m['cad.cloud.title']()}
        </button>
      )}
      <button
        type="button"
        onClick={onSave}
        disabled={disabled || saving}
        aria-busy={saving}
        className="bg-primary text-primary-foreground hover:bg-primary/85 phone:h-11 inline-flex h-10 items-center gap-2 px-2 text-xs font-semibold transition-colors active:translate-y-px disabled:cursor-wait disabled:opacity-60 sm:px-4 sm:text-sm"
      >
        <CloudUpload className="size-4" />
        {m['cad.cloud.save']()}
        {!pro && (
          <span className="bg-signal px-1.5 py-0.5 text-[11px] leading-none font-bold text-white">
            PRO
          </span>
        )}
      </button>
    </>
  );
}

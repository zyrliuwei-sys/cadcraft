import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, MonitorPlay } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { cadcraftLinks } from '@/config/cadcraft';
import { ctaPrimary, ctaSecondary } from '@/lib/cta';
import { track } from '@/lib/track';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { DOWNLOAD_EVENT } from '@/components/analytics/page-view-tracker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

// Shown once per browser session: a second download click (another
// platform, a retry) shouldn't keep interrupting.
const SEEN_KEY = 'cadcraft.download_next_seen';
/** Window event fired when the dialog closes, however it was closed. */
const CLOSED_EVENT = 'cadcraft:download-next-closed';

/**
 * After a desktop download starts, people used to leave while the file was
 * still downloading. Show what to do next: install steps for that platform,
 * and something useful to do meanwhile (tutorials first, since they just chose
 * the desktop app; the online editor second).
 */
export function DownloadNextSteps() {
  const [platform, setPlatform] = useState<string | null>(null);

  useEffect(() => {
    const onDownload = (e: Event) => {
      const p = (e as CustomEvent<{ platform: string }>).detail?.platform;
      if (!p || p === 'releases' || p === 'web_zip') return;
      try {
        if (sessionStorage.getItem(SEEN_KEY)) return;
        sessionStorage.setItem(SEEN_KEY, '1');
      } catch {}
      // Let the browser start the download before the dialog takes focus.
      setTimeout(() => {
        setPlatform(p);
        track('download_next_view', { platform: p });
      }, 300);
    };
    window.addEventListener(DOWNLOAD_EVENT, onDownload);
    return () => window.removeEventListener(DOWNLOAD_EVENT, onDownload);
  }, []);

  const steps: Record<string, string[]> = {
    windows: [m['cad.dl.win_s2'](), m['cad.dl.win_s3']()],
    macos: [m['cad.dl.mac_s2'](), m['cad.dl.mac_s3']()],
    linux: [m['cad.dl.linux_s2']()],
    launcher: [m['cad.dl.launcher_desc']()],
  };
  const items = platform ? (steps[platform] ?? []) : [];

  const close = () => {
    setPlatform(null);
    window.dispatchEvent(new Event(CLOSED_EVENT));
  };

  const go = (target: string) => {
    track('download_next_click', {
      platform: platform ?? '',
      target,
      source: 'dialog',
    });
    close();
  };

  return (
    <Dialog
      open={!!platform}
      onOpenChange={(open) => {
        if (!open) {
          track('download_next_dismiss', { platform: platform ?? '' });
          close();
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="text-signal-ink size-5" aria-hidden />
            {m['cad.dl.next_title']()}
          </DialogTitle>
          <DialogDescription>{m['cad.dl.next_desc']()}</DialogDescription>
        </DialogHeader>

        {items.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold">
              {m['cad.dl.next_install']()}
            </p>
            <ol className="text-muted-foreground list-decimal space-y-1.5 pl-5 text-sm">
              {items.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        )}

        <div>
          <p className="mb-2 text-sm font-semibold">
            {m['cad.dl.next_meanwhile']()}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Link
              href="/tutorials"
              onClick={() => go('tutorials')}
              className={cn(
                ctaPrimary,
                'h-auto min-h-10 px-3 py-2 text-center text-sm whitespace-normal'
              )}
            >
              <BookOpen className="size-4 shrink-0" aria-hidden />
              {m['cad.dl.next_tutorials']()}
            </Link>
            <Link
              href="/online"
              onClick={() => go('online')}
              className={cn(
                ctaSecondary,
                'h-auto min-h-10 px-3 py-2 text-center text-sm whitespace-normal'
              )}
            >
              <MonitorPlay className="size-4 shrink-0" aria-hidden />
              {m['cad.dl.next_online']()}
            </Link>
          </div>
        </div>

        <p className="text-muted-foreground text-xs">
          {m['cad.dl.next_not_started']()}{' '}
          <a
            href={cadcraftLinks.releases}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => go('releases')}
            className="text-foreground font-semibold underline underline-offset-4"
          >
            {m['cad.dl.next_release_page']()}
          </a>
        </p>
      </DialogContent>
    </Dialog>
  );
}

/**
 * One line next to the download buttons that keeps the tutorial link on the
 * page after the dialog is closed. Renders nothing until this browser session
 * has started a download.
 */
export function DownloadNextLink({ className }: { className?: string }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SEEN_KEY)) setShown(true);
    } catch {}
    const onClosed = () => setShown(true);
    window.addEventListener(CLOSED_EVENT, onClosed);
    return () => window.removeEventListener(CLOSED_EVENT, onClosed);
  }, []);

  if (!shown) return null;
  return (
    <p className={cn('flex flex-wrap items-center gap-x-2 text-sm', className)}>
      <BookOpen className="text-signal-ink size-4 shrink-0" aria-hidden />
      {m['cad.dl.next_later']()}
      <Link
        href="/tutorials"
        onClick={() =>
          track('download_next_click', { target: 'tutorials', source: 'page' })
        }
        className="text-signal-ink font-semibold underline underline-offset-4"
      >
        {m['cad.dl.next_later_link']()}
      </Link>
    </p>
  );
}

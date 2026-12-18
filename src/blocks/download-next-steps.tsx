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

/**
 * After a desktop download starts, people used to leave while the file was
 * still downloading. Show what to do next: install steps for that platform,
 * and something useful to do meanwhile (online editor, tutorials).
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

  const go = (target: string) => {
    track('download_next_click', { platform: platform ?? '', target });
    setPlatform(null);
  };

  return (
    <Dialog
      open={!!platform}
      onOpenChange={(open) => {
        if (!open) {
          track('download_next_dismiss', { platform: platform ?? '' });
          setPlatform(null);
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
              href="/online"
              onClick={() => go('online')}
              className={cn(
                ctaPrimary,
                'h-auto min-h-10 px-3 py-2 text-center text-sm whitespace-normal'
              )}
            >
              <MonitorPlay className="size-4 shrink-0" aria-hidden />
              {m['cad.dl.next_online']()}
            </Link>
            <Link
              href="/tutorials"
              onClick={() => go('tutorials')}
              className={cn(
                ctaSecondary,
                'h-auto min-h-10 px-3 py-2 text-center text-sm whitespace-normal'
              )}
            >
              <BookOpen className="size-4 shrink-0" aria-hidden />
              {m['cad.dl.next_tutorials']()}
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

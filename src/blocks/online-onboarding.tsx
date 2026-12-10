import { BookOpen, FileText, Upload, X } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { ctaPrimary, ctaSecondary } from '@/lib/cta';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';

/**
 * First visit to an empty editor: most people who opened it used to leave
 * without drawing anything. Give them a drawing to look at, a way to open
 * their own, and where to learn the commands.
 */
export function OnlineOnboarding({
  opening,
  onOpenSample,
  onOpenFile,
  onTutorials,
  onDismiss,
}: {
  opening: boolean;
  onOpenSample: () => void;
  onOpenFile: () => void;
  onTutorials: () => void;
  onDismiss: () => void;
}) {
  return (
    <div
      role="region"
      aria-label={m['cad.online.onboard_title']()}
      className="bg-muted/40 relative border px-4 py-3"
    >
      <button
        type="button"
        onClick={onDismiss}
        aria-label={m['cad.online.onboard_dismiss']()}
        className="text-muted-foreground hover:text-foreground absolute top-2 right-2 flex size-8 items-center justify-center"
      >
        <X className="size-4" aria-hidden />
      </button>
      <p className="pr-8 font-semibold">{m['cad.online.onboard_title']()}</p>
      <ol className="text-muted-foreground mt-1 list-decimal space-y-0.5 pl-5 text-xs sm:text-sm">
        <li>{m['cad.online.onboard_s1']()}</li>
        <li>{m['cad.online.onboard_s2']()}</li>
        <li>{m['cad.online.onboard_s3']()}</li>
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onOpenSample}
          disabled={opening}
          className={cn(ctaPrimary, 'h-9 px-3 text-sm disabled:opacity-60')}
        >
          <FileText className="size-4" aria-hidden />
          {m['cad.online.onboard_sample']()}
        </button>
        <button
          type="button"
          onClick={onOpenFile}
          className={cn(ctaSecondary, 'h-9 px-3 text-sm')}
        >
          <Upload className="size-4" aria-hidden />
          {m['cad.online.onboard_open']()}
        </button>
        <Link
          href="/tutorials"
          onClick={onTutorials}
          className="text-foreground inline-flex h-9 items-center gap-1.5 px-1 text-sm font-semibold underline underline-offset-4"
        >
          <BookOpen className="size-4" aria-hidden />
          {m['cad.online.onboard_tutorials']()}
        </Link>
      </div>
    </div>
  );
}

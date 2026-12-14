import { useEffect, useRef } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  LayoutGrid,
  Loader2,
  Upload,
  X,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { ctaSecondary } from '@/lib/cta';
import { drawings, type TemplateId } from '@/lib/drawing-templates';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { DrawingThumbnail } from '@/components/drawing-thumbnail';

export function OnlineOnboarding({
  requested,
  opening,
  onOpenTemplate,
  onOpenFile,
  onTutorials,
  onDismiss,
}: {
  requested: boolean;
  opening: TemplateId | null;
  onOpenTemplate: (id: TemplateId) => void;
  onOpenFile: () => void;
  onTutorials: () => void;
  onDismiss: () => void;
}) {
  const gallery = useRef<HTMLElement>(null);
  useEffect(() => {
    if (requested) {
      gallery.current?.scrollIntoView({ block: 'nearest' });
      gallery.current
        ?.querySelector<HTMLButtonElement>('button[aria-busy]')
        ?.focus({ preventScroll: true });
    }
  }, [requested]);
  const templates = [
    ['floor-plan', m['cad.online.template_floor'](), '10 000 × 7 200 mm'],
    [
      'furniture-layout',
      m['cad.online.template_furniture'](),
      '8 000 × 5 200 mm',
    ],
    ['mounting-plate', m['cad.online.template_plate'](), '160 × 90 mm'],
    ['flange', m['cad.online.template_flange'](), 'Ø 180 mm'],
    ['sheet-a3', m['cad.online.template_sheet'](), 'A3'],
    ['office-layout', m['cad.online.template_office'](), '12 400 × 7 900 mm'],
  ] as const;
  const title = m['cad.online.template_title']();
  const edit = (name: string) => m['cad.online.template_open']({ name });

  return (
    <section
      ref={gallery}
      aria-label={title}
      className="scroll-mt-[4.5rem] py-1"
    >
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="font-display flex items-center gap-2 text-lg font-semibold">
          <LayoutGrid className="text-signal size-5" aria-hidden />
          {title}
        </h2>
        <span className="text-muted-foreground hidden text-sm lg:block">
          {m['cad.online.template_hint']()}
        </span>
        <div className="ml-auto flex items-center gap-4 max-sm:order-last max-sm:ml-0">
          <Link
            href="/tutorials"
            onClick={onTutorials}
            className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
          >
            <BookOpen className="size-4" aria-hidden />
            {m['cad.online.onboard_tutorials']()}
          </Link>
          <button
            type="button"
            onClick={onOpenFile}
            disabled={!!opening}
            className={cn(ctaSecondary, 'h-9 px-3 text-sm disabled:opacity-60')}
          >
            <Upload className="size-4" aria-hidden />
            {m['cad.online.onboard_open']()}
          </button>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          disabled={!!opening}
          aria-label={m['cad.online.template_close']()}
          className="text-muted-foreground hover:text-foreground hover:bg-muted flex size-9 items-center justify-center max-sm:ml-auto"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
        {templates.map(([id, name, size]) => {
          const sheet = id === 'sheet-a3';
          const busy = opening === id || (sheet && opening === 'sheet-a4');
          return (
            <div
              key={id}
              className="group bg-sheet hover:border-signal focus-within:border-signal relative flex flex-col border transition-colors"
            >
              <div className="flex aspect-[1.75] w-full items-center justify-center overflow-hidden bg-[#172e44] bg-[linear-gradient(#89bcdf13_1px,transparent_1px),linear-gradient(90deg,#89bcdf13_1px,transparent_1px)] bg-size-[15px_15px] p-[6%]">
                <DrawingThumbnail drawing={drawings[id]()} />
              </div>
              <div className="flex flex-1 flex-col justify-between gap-1.5 p-2.5">
                <button
                  type="button"
                  aria-label={edit(sheet ? name + ' A3' : name)}
                  title={edit(sheet ? name + ' A3' : name)}
                  disabled={!!opening}
                  aria-busy={busy}
                  onClick={() => onOpenTemplate(id)}
                  className="group-hover:text-signal-ink flex cursor-pointer items-center justify-between gap-1 text-left leading-tight font-semibold after:absolute after:inset-0 disabled:cursor-wait"
                >
                  <span className="wrap-anywhere">{name}</span>
                  {busy ? (
                    <Loader2
                      className="size-4 shrink-0 animate-spin"
                      aria-hidden
                    />
                  ) : (
                    <ArrowUpRight
                      className="text-signal-ink size-4 shrink-0"
                      aria-hidden
                    />
                  )}
                </button>
                {sheet ? (
                  <div className="flex gap-2 font-mono text-xs font-medium">
                    <span className="border px-2 max-sm:py-1">{size}</span>
                    <button
                      type="button"
                      disabled={!!opening}
                      title={edit(name + ' A4')}
                      aria-label={edit(name + ' A4')}
                      className="hover:bg-foreground hover:text-background relative cursor-pointer border px-2 disabled:cursor-wait max-sm:py-1"
                      onClick={() => onOpenTemplate('sheet-a4')}
                    >
                      A4
                    </button>
                  </div>
                ) : (
                  <span className="text-muted-foreground font-mono text-[11px] leading-[18px]">
                    {size}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

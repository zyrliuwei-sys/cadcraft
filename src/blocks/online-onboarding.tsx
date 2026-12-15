import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  LayoutGrid,
  Loader2,
  X,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { blockCategories, blockId } from '@/lib/cad-blocks';
import { drawings, type TemplateId } from '@/lib/drawing-templates';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { DrawingThumbnail } from '@/components/drawing-thumbnail';

export function OnlineOnboarding({
  requested,
  opening,
  opened = [],
  onOpenTemplate,
  onTutorials,
  onDismiss,
}: {
  requested: boolean;
  opening: string | null;
  /** Template and block ids opened in this session, marked with a check. */
  opened?: string[];
  /** A template id, or `block:<slug>` for a block. */
  onOpenTemplate: (id: string) => void;
  onTutorials: () => void;
  onDismiss: () => void;
}) {
  const gallery = useRef<HTMLElement>(null);
  const [tab, setTab] = useState<'templates' | 'blocks'>('templates');
  const [category, setCategory] = useState(blockCategories[0].slug);
  const blocks =
    blockCategories.find((c) => c.slug === category) ?? blockCategories[0];
  const categoryName: Record<string, string> = {
    'doors-windows': m['cad.online.blocks_doors'](),
    furniture: m['cad.online.blocks_furniture'](),
    bathroom: m['cad.online.blocks_bathroom'](),
  };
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
    <section ref={gallery} aria-label={title} className="scroll-mt-[4.5rem]">
      <div className="mb-2 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[1fr_auto_auto]">
        <div className="flex items-center gap-2">
          <LayoutGrid className="text-signal size-5" aria-hidden />
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="font-display text-base leading-tight font-semibold sm:text-lg">
              {title}
            </h2>
            <span className="text-muted-foreground text-xs sm:text-sm">
              {m['cad.online.template_hint']()}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4 max-sm:order-last max-sm:col-span-2 max-sm:justify-between">
          <Link
            href="/tutorials"
            onClick={onTutorials}
            className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
          >
            <BookOpen className="size-4" aria-hidden />
            {m['cad.online.onboard_tutorials']()}
          </Link>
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
      <div
        role="tablist"
        aria-label={title}
        className="mb-2 flex flex-wrap items-center gap-x-1 gap-y-2 border-b"
      >
        {(
          [
            ['templates', m['cad.online.gallery_templates']()],
            ['blocks', m['cad.online.gallery_blocks']()],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              '-mb-px border-b-2 px-3 py-1.5 text-sm font-semibold',
              tab === id
                ? 'border-signal text-foreground'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            )}
          >
            {label}
          </button>
        ))}
        {tab === 'blocks' && (
          <div className="ml-auto flex flex-wrap items-center gap-1.5 pb-1.5">
            {blockCategories.map((c) => (
              <button
                key={c.slug}
                type="button"
                aria-pressed={category === c.slug}
                onClick={() => setCategory(c.slug)}
                className={cn(
                  'border px-2.5 py-1 text-xs font-medium',
                  category === c.slug
                    ? 'bg-foreground text-background border-foreground'
                    : 'hover:bg-muted'
                )}
              >
                {categoryName[c.slug] ?? c.name}
              </button>
            ))}
          </div>
        )}
      </div>
      {tab === 'blocks' && (
        <div role="tabpanel">
          <p className="text-muted-foreground mb-2 text-xs sm:text-sm">
            {m['cad.online.blocks_hint']()}{' '}
            <Link
              href={`/cad-blocks/${blocks.slug}`}
              className="text-signal-ink font-semibold underline underline-offset-4"
            >
              {m['cad.online.blocks_all']()}
            </Link>
          </p>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
            {blocks.blocks.map((block) => {
              const id = blockId(block.slug);
              const busy = opening === id;
              return (
                <li
                  key={block.slug}
                  className="group bg-sheet hover:border-signal focus-within:border-signal relative flex flex-col border transition-colors"
                >
                  <div className="flex aspect-square w-full items-center justify-center overflow-hidden bg-[#172e44] bg-[linear-gradient(#89bcdf13_1px,transparent_1px),linear-gradient(90deg,#89bcdf13_1px,transparent_1px)] bg-size-[15px_15px] p-[12%] [&>svg]:max-h-full">
                    <DrawingThumbnail drawing={block.draw().fitted()} />
                  </div>
                  <button
                    type="button"
                    title={edit(block.name)}
                    aria-label={edit(block.name)}
                    disabled={!!opening}
                    aria-busy={busy}
                    onClick={() => onOpenTemplate(id)}
                    className="group-hover:text-signal-ink flex flex-1 cursor-pointer items-start justify-between gap-1 px-2 py-1.5 text-left text-xs leading-tight font-semibold after:absolute after:inset-0 disabled:cursor-wait"
                  >
                    <span className="wrap-anywhere">{block.name}</span>
                    {busy ? (
                      <Loader2
                        className="size-3.5 shrink-0 animate-spin"
                        aria-hidden
                      />
                    ) : (
                      opened.includes(id) && (
                        <Check
                          className="text-signal-ink size-3.5 shrink-0"
                          aria-label={m['cad.online.blocks_opened']()}
                        />
                      )
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <div
        role="tabpanel"
        hidden={tab !== 'templates'}
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6"
      >
        {templates.map(([id, name, size]) => {
          const sheet = id === 'sheet-a3';
          const busy = opening === id || (sheet && opening === 'sheet-a4');
          return (
            <div
              key={id}
              className="group bg-sheet hover:border-signal focus-within:border-signal relative flex flex-col border transition-colors"
            >
              <div className="flex aspect-[2.22] w-full items-center justify-center overflow-hidden bg-[#172e44] bg-[linear-gradient(#89bcdf13_1px,transparent_1px),linear-gradient(90deg,#89bcdf13_1px,transparent_1px)] bg-size-[15px_15px] p-[3%]">
                <DrawingThumbnail drawing={drawings[id]()} />
              </div>
              <div className="flex flex-1 flex-col justify-between gap-0.5 px-2.5 py-1.5">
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
                  ) : opened.includes(id) ||
                    (sheet && opened.includes('sheet-a4')) ? (
                    <Check
                      className="text-signal-ink size-4 shrink-0"
                      aria-label={m['cad.online.template_opened']()}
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

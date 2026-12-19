import { useState } from 'react';
import { Loader2 } from 'lucide-react';

import { ctaPrimary, ctaSecondary } from '@/lib/cta';
import { cn } from '@/lib/utils';
import type { PricingPlan } from '@/components/pricing-table';

/** One-time credit packs side by side; `compact` fits above the editor. */
export function CreditPacks({
  packs,
  compact = false,
  busy = false,
  onBuy,
}: {
  packs: PricingPlan[];
  compact?: boolean;
  busy?: boolean;
  onBuy: (pack: PricingPlan) => void;
}) {
  const [chosen, setChosen] = useState('');
  return (
    <ul className={cn('grid md:grid-cols-3', compact ? 'gap-2.5' : 'gap-4')}>
      {packs.map((pack) => (
        <li
          key={pack.id}
          className={cn(
            'bg-sheet relative flex border',
            compact ? 'items-center gap-3.5 px-4 py-3' : 'flex-col gap-5 p-6',
            pack.featured && 'border-signal-ink'
          )}
        >
          {pack.badge && (
            <span className="bg-signal-ink text-background absolute -top-2.5 right-4 px-1.5 py-0.5 text-[11px] leading-4 font-semibold">
              {pack.badge}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                'font-display font-semibold tabular-nums',
                compact ? 'text-[22px] leading-tight' : 'text-4xl'
              )}
            >
              {pack.price}
            </p>
            <p className={cn('font-semibold tabular-nums', !compact && 'mt-3')}>
              {pack.name}
            </p>
            <p
              className={cn(
                'text-muted-foreground mt-0.5',
                compact ? 'text-[13px] leading-snug' : 'text-sm'
              )}
            >
              {pack.description}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            aria-label={`${pack.buttonText}: ${pack.name}, ${pack.price}`}
            onClick={() => {
              setChosen(pack.id);
              onBuy(pack);
            }}
            className={cn(
              pack.featured ? ctaPrimary : ctaSecondary,
              'shrink-0 disabled:cursor-wait disabled:opacity-50',
              compact
                ? 'phone:h-11 h-10 px-4 text-sm'
                : 'h-11 w-full px-4 text-sm'
            )}
          >
            {busy && chosen === pack.id && (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            )}
            {pack.buttonText}
          </button>
        </li>
      ))}
    </ul>
  );
}

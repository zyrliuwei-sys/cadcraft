import { useEffect, useRef } from 'react';

import { DEFAULT_ADSENSE_CODE } from '@/config';
import { cn } from '@/lib/utils';

declare global {
  interface Window {
    adsbygoogle?: { push: (request: Record<string, never>) => unknown };
  }
}

type Size = [width: number, height: number];

/** Sizes on small screens, from 640px and from 1024px. */
const SIZES = {
  'home-hero': [
    [250, 250],
    [468, 60],
    [728, 90],
  ],
  'home-intro': [
    [250, 250],
    [468, 60],
    [728, 90],
  ],
  online: [
    [250, 250],
    [468, 60],
    [728, 90],
  ],
  // A 320px phone leaves 272px for the text column.
  tutorials: [
    [250, 250],
    [336, 280],
    [336, 280],
  ],
  'blog-article': [
    [250, 250],
    [336, 280],
    [336, 280],
  ],
} satisfies Record<string, [Size, Size, Size]>;

const box = ([width, height]: Size) =>
  `width: ${width}px; height: ${height}px;`;

type Props = {
  placement: keyof typeof SIZES;
  slot: string;
  label: string;
  className?: string;
};

export function AdSenseUnit({ placement, slot, label, className }: Props) {
  const unit = useRef<HTMLModElement>(null);
  const requested = useRef(false);
  const configured = /^\d+$/.test(slot);

  useEffect(() => {
    // Do not submit an invalid unit while waiting for the account's real ID.
    // The ref also prevents duplicate requests during Strict Mode effects.
    if (!configured || !unit.current || requested.current) return;
    requested.current = true;
    try {
      const queue = window.adsbygoogle ?? ([] as Record<string, never>[]);
      window.adsbygoogle = queue;
      queue.push({});
    } catch {
      // Blocked ads or an unapproved account must not break page navigation.
    }
  }, [configured]);

  const unitClass = `adsense-${placement}`;
  const [small, medium, large] = SIZES[placement];
  const dimensions = `
    .${unitClass} { display: block; ${box(small)} margin: 0 auto; text-decoration: none; }
    @media (min-width: 640px) { .${unitClass} { ${box(medium)} } }
    @media (min-width: 1024px) { .${unitClass} { ${box(large)} } }
  `;

  return (
    <>
      <style>{dimensions}</style>
      <div
        className={cn('text-center', className)}
        data-ad-placement={placement}
      >
        <p className="text-muted-foreground mb-2 font-mono text-[10px] tracking-widest uppercase">
          {label}
        </p>
        {/* Fixed dimensions at each breakpoint reserve space before ads load. */}
        <ins
          ref={unit}
          className={`adsbygoogle ${unitClass}`}
          data-ad-client={DEFAULT_ADSENSE_CODE}
          data-ad-slot={configured ? slot : undefined}
        />
      </div>
    </>
  );
}

import { useEffect, useRef } from 'react';

import { DEFAULT_ADSENSE_CODE } from '@/config';
import { cn } from '@/lib/utils';

declare global {
  interface Window {
    adsbygoogle?: { push: (request: Record<string, never>) => unknown };
  }
}

type Size = [width: number, height: number];

/** Each size applies from that screen width up. */
type Sizes = [minWidth: number, size: Size][];

// Leaves room for the page padding and a scrollbar next to 970px.
const LARGE_BANNER: Sizes = [
  [0, [250, 250]],
  [360, [300, 250]],
  [640, [336, 280]],
  [1100, [970, 250]],
];
// A 320px phone leaves 272px for the text column.
const IN_TEXT: Sizes = [
  [0, [250, 250]],
  [640, [336, 280]],
];

const SIZES = {
  'home-hero': [
    [0, [250, 250]],
    [640, [468, 60]],
    [1024, [728, 90]],
  ],
  'home-intro': LARGE_BANNER,
  online: LARGE_BANNER,
  tutorials: IN_TEXT,
  'blog-article': IN_TEXT,
} satisfies Record<string, Sizes>;

const box = ([width, height]: Size) =>
  `width: ${width}px; height: ${height}px;`;

type Props = {
  placement: keyof typeof SIZES;
  slot: string;
  label: string;
  className?: string;
  /**
   * Requests the ad only when the reader gets close. For units far down a page:
   * ads nobody sees lower the unit's viewability, and with it the price.
   */
  lazy?: boolean;
};

export function AdSenseUnit({
  placement,
  slot,
  label,
  className,
  lazy = false,
}: Props) {
  const unit = useRef<HTMLModElement>(null);
  const requested = useRef(false);
  const configured = /^\d+$/.test(slot);

  useEffect(() => {
    // Do not submit an invalid unit while waiting for the account's real ID.
    // The ref also prevents duplicate requests during Strict Mode effects.
    const el = unit.current;
    if (!configured || !el || requested.current) return;
    const request = () => {
      requested.current = true;
      // A push fills the first waiting .adsbygoogle on the page, so a lazy unit
      // gets the class only now.
      el.classList.add('adsbygoogle');
      try {
        const queue = window.adsbygoogle ?? ([] as Record<string, never>[]);
        window.adsbygoogle = queue;
        queue.push({});
      } catch {
        // Blocked ads or an unapproved account must not break page navigation.
      }
    };
    if (!lazy) {
      request();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        request();
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [configured, lazy]);

  const unitClass = `adsense-${placement}`;
  const dimensions = [
    `.${unitClass} { display: block; margin: 0 auto; text-decoration: none; }`,
    ...SIZES[placement].map(
      ([minWidth, size]) =>
        `@media (min-width: ${minWidth}px) { .${unitClass} { ${box(size)} } }`
    ),
  ].join('\n');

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
          className={cn(!lazy && 'adsbygoogle', unitClass)}
          data-ad-client={DEFAULT_ADSENSE_CODE}
          data-ad-slot={configured ? slot : undefined}
        />
      </div>
    </>
  );
}

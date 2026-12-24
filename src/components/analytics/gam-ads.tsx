import { useEffect, useRef } from 'react';

import { cn } from '@/lib/utils';

// Google Ad Manager units (GPT). Unlike the AdSense loader, gpt.js is only
// requested on pages that render one of these components. Links change pages
// without a reload here, so every slot is destroyed when its page unmounts.
// See docs/gam-ads.md.

type Slot = {
  addService(service: unknown): Slot;
  setConfig(config: {
    interstitial: { triggers: Record<string, boolean> };
  }): void;
};
type Size = [width: number, height: number];

type Gpt = {
  cmd: { push(run: () => void): unknown };
  enums: { OutOfPageFormat: { INTERSTITIAL: number; BOTTOM_ANCHOR: number } };
  pubads(): { updateCorrelator(): void };
  defineSlot(path: string, sizes: Size[], id: string): Slot | null;
  defineOutOfPageSlot(path: string, format: number): Slot | null;
  enableServices(): void;
  display(slot: Slot): void;
  destroySlots(slots: Slot[]): boolean;
};

declare global {
  interface Window {
    googletag?: Partial<Gpt>;
  }
}

const GPT_SRC = 'https://securepubads.g.doubleclick.net/tag/js/gpt.js';
const UNIT_PATH = '/23284785848,23346632110/cadcraft.org_';

const BANNERS = {
  banner_1: {
    id: 'gam-b1',
    height: 'min-h-[100px]',
    sizes: [
      [970, 90],
      [728, 90],
      [468, 60],
      [320, 100],
      [320, 50],
      [300, 100],
      [300, 50],
    ],
  },
  banner_2: {
    id: 'gam-b2',
    height: 'min-h-[280px]',
    sizes: [
      [728, 90],
      [468, 60],
      [336, 280],
      [300, 250],
      [250, 250],
      [320, 100],
      [320, 50],
      [300, 100],
      [300, 50],
    ],
  },
  banner_3: {
    id: 'gam-b3',
    height: 'min-h-[280px]',
    sizes: [
      [970, 250],
      [970, 90],
      [728, 90],
      [468, 60],
      [336, 280],
      [300, 250],
      [250, 250],
      [320, 100],
      [320, 50],
      [300, 50],
    ],
  },
} satisfies Record<string, { id: string; height: string; sizes: Size[] }>;

// The ad network turns on extra triggers for its account. "continueReading"
// blurs the page behind a "View ad to continue" button. Setting each to false
// here leaves only the default: a click on an ordinary link.
const LINK_CLICKS_ONLY = {
  continueReading: false,
  endOfArticle: false,
  inactivity: false,
  navBar: false,
  unhideWindow: false,
};

/** Queues work for GPT, adding its script on first use. */
function withGpt(run: (gpt: Gpt) => void) {
  const gpt = (window.googletag ??= {});
  gpt.cmd ??= [] as (() => void)[];
  if (!document.querySelector(`script[src="${GPT_SRC}"]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = GPT_SRC;
    document.head.append(script);
  }
  gpt.cmd.push(() => run(window.googletag as Gpt));
}

/** Runs `define` for the life of a page and destroys its slots afterwards. */
function mountSlots(define: (gpt: Gpt) => (Slot | null)[]) {
  let unmounted = false;
  let slots: Slot[] = [];
  withGpt((gpt) => {
    if (unmounted) return;
    slots = define(gpt).filter((slot) => slot !== null);
    for (const slot of slots) slot.addService(gpt.pubads());
    gpt.enableServices();
    for (const slot of slots) gpt.display(slot);
  });
  return () => {
    unmounted = true;
    if (!slots.length) return;
    withGpt((gpt) => {
      gpt.destroySlots(slots);
      // The next page's requests count as a new page view.
      gpt.pubads().updateCorrelator();
    });
  };
}

export function GamBanner({
  unit,
  label,
  className,
}: {
  unit: keyof typeof BANNERS;
  label: string;
  className?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const { id, height } = BANNERS[unit];

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    let destroy: (() => void) | undefined;
    // Request the ad once the reader is close, with the sizes that fit.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        const sizes = (BANNERS[unit].sizes as Size[]).filter(
          ([w, h]) => w <= el.clientWidth && h <= el.clientHeight
        );
        if (!sizes.length) return;
        observer.disconnect();
        destroy = mountSlots((gpt) => [
          gpt.defineSlot(UNIT_PATH + unit, sizes, el.id),
        ]);
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      destroy?.();
    };
  }, [unit]);

  return (
    <div className={cn('text-center', className)} data-ad-placement={unit}>
      <p className="text-muted-foreground mb-2 font-mono text-[10px] tracking-widest uppercase">
        {label}
      </p>
      {/* The minimum height reserves space before the ad loads. GPT's wrapper
          may be a fixed-width block, set its own margin, or be wider than the
          ad's iframe, so both the wrapper and the iframe are centered. */}
      <div
        ref={container}
        id={id}
        className={cn(
          'flex w-full flex-col items-center [&_iframe]:mx-auto!',
          height
        )}
      />
    </div>
  );
}

/**
 * Web interstitial and bottom anchor. Phones and tablets held sideways get no
 * anchor, because it would cover too much of a short screen.
 * GPT creates both containers. Never render this on the editor or on pages
 * with download buttons or a fixed bottom bar.
 */
export function GamPageAds() {
  useEffect(
    () =>
      mountSlots((gpt) => {
        const format = gpt.enums.OutOfPageFormat;
        const roomForAnchor = window.matchMedia(
          '(orientation: portrait) and (max-width: 1000px), (hover: hover) and (pointer: fine)'
        ).matches;
        // Never two bottom bars: a visit that started on another page keeps
        // AdSense's on computers.
        const adsenseAnchor = document.querySelector(
          '#adsbygoogle-loader[data-overlays]'
        );
        const interstitial = gpt.defineOutOfPageSlot(
          `${UNIT_PATH}web_interstitial`,
          format.INTERSTITIAL
        );
        interstitial?.setConfig({
          interstitial: { triggers: LINK_CLICKS_ONLY },
        });
        return [
          interstitial,
          roomForAnchor && !adsenseAnchor
            ? gpt.defineOutOfPageSlot(
                `${UNIT_PATH}bottom_anchor`,
                format.BOTTOM_ANCHOR
              )
            : null,
        ];
      }),
    []
  );
  return null;
}

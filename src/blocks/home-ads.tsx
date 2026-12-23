import { envConfigs } from '@/config';
import { m } from '@/paraglide/messages.js';
import { AdSenseUnit } from '@/components/analytics/adsense-unit';
import { GamBanner } from '@/components/analytics/gam-ads';

export function HomeBannerAd() {
  return (
    <AdSenseUnit
      placement="home-hero"
      slot={envConfigs.adsense_home_hero_slot}
      label={m['common.advertisement']()}
      className="mt-8"
    />
  );
}

/** Replaced AdSense unit 2966195133 on 2026-12-23. */
export function HomeIntroAd() {
  return (
    <GamBanner
      unit="banner_3"
      label={m['common.advertisement']()}
      className="mx-auto mb-12 max-w-7xl px-4 sm:px-6 lg:mb-16"
    />
  );
}

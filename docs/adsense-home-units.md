# AdSense display units

Created and verified in publisher account ca-pub-2841223102464177 on 2026-11-07:

| Placement                     | Display unit name           | data-ad-slot |
| ----------------------------- | --------------------------- | ------------ |
| home-hero                     | cadcraft.org - home-hero    | 4174325864   |
| blog-article                  | cadcraft.org - blog-article | 1961044694   |
| home-intro, online, tutorials | cadcraft.org - home-intro   | 2966195133   |

These public IDs are the build defaults; VITE_ADSENSE_HOME_HERO_SLOT may override them. The account meta, single loader and ads.txt remain unchanged. Unit creation does not mean the website has passed review: the AdSense site panel still reports low-value content on this date.

Responsive display units use exact dimensions in an inline style block, following https://support.google.com/adsense/answer/9183363. Do not add data-ad-format=auto or data-full-width-responsive=true to this exact-size implementation. The hero is 250×250 on small screens, 468×60 from 640px and 728×90 from 1024px. No popunder, popup, Social Bar or refresh loop is installed.

The blog-article unit was created on 2026-12-24. `remark-article-ad.mjs` puts it before the H2 nearest the middle of every blog article at build time: 250×250 on small screens and 336×280 from 640px.

The home-intro unit (2966195133) was replaced by Ad Manager on 2026-12-23 and came back on 2026-12-24, when all Ad Manager units were removed. It now also fills the former Ad Manager places on `/online` (after the tips) and `/tutorials` (between lessons 3 and 4), so AdSense reports these three places as one unit; split them by page. `VITE_ADSENSE_BANNER_SLOT` overrides it.

The home-intro, online and tutorials places request their ad only when the reader is within 400px (`lazy`, since 2026-12-25): at page load, home-intro was seen only 20.9% of the time and earned $0.29 per thousand. Home and `/online` are 970×250 from 1100px, 336×280 from 640px, 300×250 from 360px and 250×250 below; `/tutorials` keeps the article sizes because its text column is narrow.

## Bottom anchor

Anchors stay off in the Auto ads settings, which can't tell devices apart. `data-overlays` on the loader turns the anchor on per page; the rules are in `src/lib/ads.ts`.

- Computers: every page except `/online`, `bottom`.
- Phones and tablets: `/`, `/tutorials`, the blog and `/online`, `collapsed-bottom`. The default expanded to half the screen in a phone test.
- The anchor is decided once per page load and stays through in-site page changes, so links to a page that must not have it do a full page load.

# AdSense display units

Created and verified in publisher account ca-pub-2841223102464177 on 2026-11-07:

| Placement    | Display unit name           | data-ad-slot |
| ------------ | --------------------------- | ------------ |
| home-hero    | cadcraft.org - home-hero    | 4174325864   |
| blog-article | cadcraft.org - blog-article | 1961044694   |

These public IDs are the build defaults; VITE_ADSENSE_HOME_HERO_SLOT may override them. The account meta, single loader and ads.txt remain unchanged. Unit creation does not mean the website has passed review: the AdSense site panel still reports low-value content on this date.

Responsive display units use exact dimensions in an inline style block, following https://support.google.com/adsense/answer/9183363. Do not add data-ad-format=auto or data-full-width-responsive=true to this exact-size implementation. The hero is 250×250 on small screens, 468×60 from 640px and 728×90 from 1024px. No popunder, popup, Social Bar or refresh loop is installed.

The blog-article unit was created on 2026-12-24. `remark-article-ad.mjs` puts it before the H2 nearest the middle of every blog article at build time: 250×250 on small screens and 336×280 from 640px.

The home-intro unit (2966195133) was replaced by Ad Manager Banner 3 on 2026-12-23. See gam-ads.md.

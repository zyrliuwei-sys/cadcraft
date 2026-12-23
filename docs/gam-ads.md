# Google Ad Manager units

Installed 2026-12-23 in `src/components/analytics/gam-ads.tsx`. Managing network 23284785848, child network 23346632110.

| Unit             | Page              | Position                           |
| ---------------- | ----------------- | ---------------------------------- |
| banner_1         | `/online`         | After the tips and privacy note    |
| banner_2         | `/tutorials`      | Between lessons 3 and 4            |
| banner_3         | `/`               | After "What is CADCraft?"          |
| web_interstitial | `/`, `/tutorials` | Ordinary same-tab links            |
| bottom_anchor    | `/`, `/tutorials` | Portrait screens up to 1000px wide |

- `/online` never gets the interstitial or the anchor.
- Links to `/online` and the home download buttons carry `data-google-interstitial="false"`.
- The site changes pages without a reload, so slots are created when a page mounts and destroyed when it unmounts.
- The interstitial's extra triggers are set to false in code. The network account has "View ad to continue" on, which blurred the home page on 2026-12-23.
- Keep anchor and vignette ads off in the AdSense Auto ads settings, otherwise both systems can show them together on phones.
- Computers still get AdSense's bottom anchor: `data-overlays="bottom"` on the loader overrides that setting. It is added by user agent, except when the visit starts on `/online`. The home page's server cache is kept per device for this.
- Previews: `#gamBottomAnchorDemo` and `#gamInterstitialDemo`.

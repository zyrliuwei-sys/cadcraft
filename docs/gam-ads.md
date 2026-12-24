# Google Ad Manager units

Installed 2026-12-23 in `src/components/analytics/gam-ads.tsx`. Managing network 23284785848, child network 23346632110.

| Unit          | Page              | Position                                          |
| ------------- | ----------------- | ------------------------------------------------- |
| banner_1      | `/online`         | After the tips and privacy note                   |
| banner_2      | `/tutorials`      | Between lessons 3 and 4                           |
| banner_3      | `/`               | After "What is CADCraft?"                         |
| bottom_anchor | `/`, `/tutorials` | Computers, and portrait screens up to 1000px wide |

- `/online` never gets Ad Manager's anchor.
- The web interstitial unit (23415223813) was removed on 2026-12-24. AdSense vignettes earn about the same per view ($18.34 against $17.46 per thousand) but run on the whole site: $14.5 a day against $2.6. Never run both.
- The site changes pages without a reload, so slots are created when a page mounts and destroyed when it unmounts.
- Keep anchor ads off in the AdSense Auto ads settings, otherwise both systems can show them together on phones. Keep vignettes on, including on screens wider than 1000px.
- Since 2026-12-24 the bottom anchor also runs on computers. Google's sample page lists portrait 320–1000px as a condition, but a landscape desktop test created and filled the slot (1005×124).
- On other pages computers still get AdSense's bottom anchor: `data-overlays="bottom"` on the loader overrides that setting. It is added by user agent, except when the visit starts on `/`, `/tutorials` or `/online`.
- Phones and tablets get AdSense's bottom anchor on `/online` and the blog only (since 2026-12-24), with `data-overlays="collapsed-bottom"`: the default expanded to half the screen in a phone test. The page rules are in `src/lib/ads.ts`.
- Links to a page that must not have the AdSense anchor (`/online` on computers; `/download` and others on phones) do a full page load while the anchor is loaded.
- The AdSense anchor is decided once per visit. A visit that starts on `/download` keeps AdSense's bar on the home page, and Ad Manager's is skipped there. A visit that starts on the home page has no AdSense bar on later pages.
- Preview: `#gamBottomAnchorDemo`.

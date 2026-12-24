// Google AdSense — the account <meta> tag plus the adsbygoogle loader,
// rendered as native head elements (not next/script). React 19 hoists the
// <meta> and async <script> into <head> so they land in the SSR HTML directly
// and are visible to the AdSense crawler in View Source. `code` is the
// publisher ID (e.g. "ca-pub-XXXXXXXXXXXXXXXX").
//
// `bottomAnchor` adds Google's documented data-overlays, which shows
// a bottom anchor even though anchors are off in the Auto ads settings:
// https://support.google.com/adsense/answer/7478225
export function Ads({
  code,
  bottomAnchor,
}: {
  code: string;
  /** 'small' never expands: on a phone the expanding ad fills half the screen. */
  bottomAnchor?: 'expanding' | 'small';
}) {
  if (!code) return null;
  return (
    <>
      <meta name="google-adsense-account" content={code} />
      {/* async={true} flags this to React 19 as a hoistable resource —
          see google-analytics.tsx for the full rationale. */}
      <script
        id="adsbygoogle-loader"
        async
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${code}`}
        crossOrigin="anonymous"
        data-overlays={
          bottomAnchor &&
          { expanding: 'bottom', small: 'collapsed-bottom' }[bottomAnchor]
        }
      />
    </>
  );
}

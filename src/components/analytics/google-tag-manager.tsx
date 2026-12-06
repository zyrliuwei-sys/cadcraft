const GTM_ID = 'GTM-MBGHXM6W';

/**
 * Google Tag Manager loader. An async src script is a hoistable resource in
 * React 19, so it stays in <head> without taking part in head hydration.
 */
export function GoogleTagManager() {
  const src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;

  return <script id="gtm-loader" async src={src} />;
}

/**
 * dataLayer bootstrap. Rendered at the start of <body>, not in <head>: the
 * AdSense loader inserts its own <script> ahead of the first head script
 * before React hydrates, and React would then match that script against an
 * inline head script and report a hydration mismatch. GTM reads any entries
 * already queued in dataLayer when it loads, so the order is unaffected.
 */
export function GoogleTagManagerInit() {
  return (
    <script
      id="gtm-init"
      dangerouslySetInnerHTML={{
        __html:
          "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());",
      }}
    />
  );
}

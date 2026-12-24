// Pages that must not load ad scripts: no publisher content, or behind
// sign-in. Shared by the AdSense loader in __root.tsx and display units.
export const NO_ADS_PATH =
  /^\/(?:admin|settings|sign-in|sign-up|forgot-password|reset-password|verify-email|auth-callback|redeem-invite)(?:\/|$)/;

/**
 * Computers get AdSense's bottom anchor, except on NO_ADSENSE_ANCHOR_PATH.
 * The anchor stays off in AdSense's own settings, which can't tell them apart.
 */
export function isDesktopUserAgent(userAgent: string | null | undefined) {
  return (
    !!userAgent &&
    !/Mobi|Android|iPhone|iPad|iPod|Tablet|Silk|Kindle/i.test(userAgent)
  );
}

/**
 * Pages without AdSense's bottom anchor: the editor keeps its bottom edge
 * free; the home page and tutorials show Ad Manager's on every device.
 */
export const NO_ADSENSE_ANCHOR_PATH = /^\/(?:(?:online|tutorials)\/?)?$/;

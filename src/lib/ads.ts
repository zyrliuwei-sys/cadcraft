// Pages that must not load ad scripts: no publisher content, or behind
// sign-in. Shared by the AdSense loader in __root.tsx and display units.
export const NO_ADS_PATH =
  /^\/(?:admin|settings|sign-in|sign-up|forgot-password|reset-password|verify-email|auth-callback|redeem-invite)(?:\/|$)/;

/** The anchor stays off in AdSense's own settings, which can't tell devices apart. */
export function isDesktopUserAgent(userAgent: string | null | undefined) {
  return (
    !!userAgent &&
    !/Mobi|Android|iPhone|iPad|iPod|Tablet|Silk|Kindle/i.test(userAgent)
  );
}

const EDITOR_PATH = /^\/online\/?$/;
const PHONE_ANCHOR_PATH = /^\/(?:(?:online|tutorials)\/?|blog(?:\/.*)?)?$/;

/**
 * Pages that load AdSense's bottom anchor. Computers: everywhere except the
 * editor, where people draw down to the bottom edge. Phones and tablets: only
 * the home page, /tutorials, the blog and the editor, which is too small there
 * to draw in.
 *
 * AdSense decides on its anchor once per page load, and the bar then stays
 * through in-site page changes. Pages that must not have it need a full load:
 * see needsFullLoad in core/i18n/navigation.tsx.
 */
export function hasAdsenseAnchor(path: string, isDesktop: boolean) {
  return isDesktop ? !EDITOR_PATH.test(path) : PHONE_ANCHOR_PATH.test(path);
}

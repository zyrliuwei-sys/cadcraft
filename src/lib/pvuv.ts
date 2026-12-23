/** Site ID from pvuv.ai. Public: every page's HTML shows it. */
const SITE_ID = 'Jk5AYkPA';

// f.js sends the full page URL and referrer to pvuv.ai, so it must never see
// links that open something private. Paths it skips, in any language:
const EXCLUDED_PATHS = [
  'admin',
  'settings',
  'sign-in',
  'sign-up',
  'forgot-password',
  'reset-password',
  'verify-email',
  'auth-callback',
  'redeem-invite',
]
  .map((path) => `*/${path}*`)
  .join(',');

/**
 * Inline loader for https://www.pvuv.ai/f.js. Runs on cadcraft.org only, so
 * local and preview builds don't count. It isn't loaded at all when the URL or
 * the referrer has a shared drawing's or a password reset's token. The check
 * runs in the browser because cached HTML can be served for any query string.
 */
export const PVUV_LOADER = `(function(){if(!/(^|\\.)cadcraft\\.org$/.test(location.hostname)||/(share|token)(=|%3D)/i.test(location.search+' '+document.referrer))return;var s=document.createElement('script');s.defer=true;s.src='https://www.pvuv.ai/f.js';s.setAttribute('data-site',${JSON.stringify(SITE_ID)});s.setAttribute('data-api','https://in.pvuv.ai');s.setAttribute('data-exclude',${JSON.stringify(EXCLUDED_PATHS)});document.head.appendChild(s)})();`;

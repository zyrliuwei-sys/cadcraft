import type { ComponentProps, MouseEvent, ReactNode } from 'react';
import {
  Link as RouterLink,
  useLocation,
  useRouter as useTanStackRouter,
} from '@tanstack/react-router';

import { isDesktopUserAgent, mustDropAdsenseAnchor } from '@/lib/ads';
import { canonicalPagePath } from '@/lib/canonical-url';
import { getLocale, localizeHref } from '@/paraglide/runtime.js';

// Locale-aware navigation. Locale prefixes are handled entirely by the
// router rewrite (Paraglide localizeUrl/deLocalizeUrl) — internal hrefs
// stay locale-free and get localized on output automatically.

export function useCurrentLocale(): string {
  return getLocale();
}

/** See mustDropAdsenseAnchor: only when this page load has AdSense's anchor. */
function needsFullLoad(href: string) {
  return (
    !!document.querySelector('#adsbygoogle-loader[data-overlays]') &&
    mustDropAdsenseAnchor(
      href.split(/[?#]/)[0],
      isDesktopUserAgent(navigator.userAgent)
    )
  );
}

type LinkProps = Omit<ComponentProps<'a'>, 'href'> & {
  href: string;
  locale?: string; // kept for API compat; locale switching goes via setLocale()
  prefetch?: boolean | string;
  children?: ReactNode;
};

export function Link({ href, locale, prefetch, onClick, ...rest }: LinkProps) {
  if (/^(https?:|mailto:|tel:|#)/.test(href)) {
    return <a href={href} onClick={onClick} {...rest} />;
  }
  const Comp = RouterLink as any;
  // Opening the editor never triggers an Ad Manager interstitial.
  const interstitial = /^\/online(?:[/?#]|$)/.test(href) ? 'false' : undefined;
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    const opensElsewhere =
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      (rest.target && rest.target !== '_self');
    if (e.defaultPrevented || opensElsewhere || !needsFullLoad(href)) return;
    // Stops the router; the browser loads the page instead.
    e.preventDefault();
    window.location.assign(e.currentTarget.href);
  };
  return (
    <Comp
      to={canonicalPagePath(href)}
      data-google-interstitial={interstitial}
      onClick={handleClick}
      {...rest}
    />
  );
}

export function usePathname(): string {
  // Routes are matched against the de-localized tree, so pathname here is
  // already locale-free.
  return useLocation().pathname;
}

function toNavigateOptions(href: string) {
  const [pathPart, hash] = href.split('#');
  const [pathname, searchStr] = pathPart.split('?');
  return {
    to: pathname || '/',
    search: searchStr
      ? Object.fromEntries(new URLSearchParams(searchStr))
      : undefined,
    hash,
  };
}

export function useRouter() {
  const router = useTanStackRouter();
  return {
    // navigate() goes through the router rewrite so outgoing URLs are
    // localized — do not switch this back to history.push.
    push: (href: string) => {
      if (needsFullLoad(href)) {
        window.location.assign(localizeHref(href));
        return;
      }
      router.navigate(toNavigateOptions(href) as any);
    },
    replace: (href: string) => {
      router.navigate({ ...toNavigateOptions(href), replace: true } as any);
    },
    back: () => router.history.back(),
    forward: () => router.history.forward(),
    refresh: () => router.invalidate(),
    prefetch: (_href: string) => {},
  };
}

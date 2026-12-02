import type { FooterBadge } from './types';

/** Optional badges shown until an admin saves a badge list. */
export const DEFAULT_FOOTER_BADGES: FooterBadge[] = [];

export const PARTNER_BADGES: FooterBadge[] = [
  {
    href: 'https://inventlist.com/sites/cadcraft',
    src: 'https://inventlist.com/sites/cadcraft/badge/listed',
    alt: 'Listed on InventList',
    rel: 'noopener noreferrer',
    width: 180,
    height: 54,
  },
];

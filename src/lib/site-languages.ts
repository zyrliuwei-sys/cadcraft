import pages from '@/config/localized-pages.json';

export const siteLanguages = [
  { locale: 'en', prefix: '', label: 'English' },
  { locale: 'it-IT', prefix: '/it', label: 'Italiano' },
  { locale: 'pt-BR', prefix: '/pt', label: 'Português' },
  { locale: 'de-DE', prefix: '/de', label: 'Deutsch' },
] as const;
export type SiteLanguage = (typeof siteLanguages)[number]['locale'];
const staged: Partial<Record<SiteLanguage, string[]>> = pages.staged;
export const translatedPagePaths = [
  ...new Set([...pages.shared, ...Object.values(staged).flat()]),
];

/** Only shipped page groups may advertise or link to another language. */
export function pageLanguageVariants(path: string) {
  const base =
    path
      .split(/[?#]/)[0]
      .replace(/^\/(?:pt|it|de)(?=\/|$)/, '')
      .replace(/\/+$/, '') || '/';
  if (!translatedPagePaths.includes(base)) return [];
  return siteLanguages
    .filter(
      ({ locale }) =>
        locale === 'en' ||
        pages.shared.includes(base) ||
        staged[locale]?.includes(base)
    )
    .map((language) => ({
      ...language,
      path: language.prefix + (base === '/' ? '/' : base),
    }));
}

export function pageLanguagePath(path: string, locale: string) {
  return (
    pageLanguageVariants(path).find((v) => v.locale === locale)?.path ?? path
  );
}

/** Locales whose deeper pages (tutorials, pricing, compare, about…) are translated. */
export function hasDeepPages(locale: string) {
  return Boolean(staged[locale as SiteLanguage]?.length);
}

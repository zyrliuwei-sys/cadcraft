import pages from '@/config/localized-pages.json';

export const siteLanguages = [
  { locale: 'en', prefix: '', label: 'English' },
  { locale: 'it-IT', prefix: '/it', label: 'Italiano' },
  { locale: 'pt-BR', prefix: '/pt', label: 'Português' },
  { locale: 'de-DE', prefix: '/de', label: 'Deutsch' },
  { locale: 'ko-KR', prefix: '/ko', label: '한국어' },
] as const;
export type SiteLanguage = (typeof siteLanguages)[number]['locale'];
const staged: Partial<Record<SiteLanguage, string[]>> = pages.staged;
/** Languages that ship only these pages, not every shared one. */
const partial: Partial<Record<SiteLanguage, string[]>> = pages.partial;
export const translatedPagePaths = [
  ...new Set([...pages.shared, ...Object.values(staged).flat()]),
];

/** Only shipped page groups may advertise or link to another language. */
export function pageLanguageVariants(path: string) {
  const base =
    path
      .split(/[?#]/)[0]
      .replace(/^\/(?:pt|it|de|ko)(?=\/|$)/, '')
      .replace(/\/+$/, '') || '/';
  if (!translatedPagePaths.includes(base)) return [];
  return siteLanguages
    .filter(
      ({ locale }) =>
        locale === 'en' ||
        (
          partial[locale] ?? [...pages.shared, ...(staged[locale] ?? [])]
        ).includes(base)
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

/** True when this language is offered on a few pages only (Korean). */
export function isPartialLanguage(locale: string) {
  return Boolean(partial[locale as SiteLanguage]);
}

/** Locales whose deeper pages (tutorials, pricing, compare, about…) are translated. */
export function hasDeepPages(locale: string) {
  return Boolean(staged[locale as SiteLanguage]?.length);
}

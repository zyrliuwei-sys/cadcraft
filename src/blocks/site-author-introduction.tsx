import { siteAuthor } from '@/config/site-author';

export function SiteAuthorIntroduction({ locale }: { locale?: string }) {
  // Only publish a biography actually supplied by the owner.
  if (!siteAuthor.name || !siteAuthor.biography) return null;
  const translated =
    locale === 'it-IT'
      ? siteAuthor.biographyIt
      : locale === 'pt-BR'
        ? siteAuthor.biographyPt
        : undefined;
  const biography = translated || siteAuthor.biography;
  // A custom (English) biography has no translation: mark its language.
  const fallbackLang =
    locale && locale !== 'en' && !translated ? 'en' : undefined;
  const heading = siteAuthor.teamName[locale ?? 'en'] ?? siteAuthor.teamName.en;
  return (
    <section aria-label={heading}>
      <h2>{heading}</h2>
      <p lang={fallbackLang}>{biography}</p>
      <p>
        <a href={`mailto:${siteAuthor.email}`}>{siteAuthor.email}</a>
      </p>
    </section>
  );
}

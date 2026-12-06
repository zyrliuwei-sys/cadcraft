import { siteAuthor } from '@/config/site-author';

export function SiteAuthorIntroduction({ locale }: { locale?: string }) {
  // Only publish a biography actually supplied by the owner.
  if (!siteAuthor.name || !siteAuthor.biography) return null;
  const italian = locale === 'it-IT';
  // A custom (English) biography has no translation: mark its language.
  const biography =
    italian && siteAuthor.biographyIt
      ? siteAuthor.biographyIt
      : siteAuthor.biography;
  const fallbackLang = italian && !siteAuthor.biographyIt ? 'en' : undefined;
  return (
    <section aria-label={siteAuthor.name}>
      <h2>{siteAuthor.name}</h2>
      <p lang={fallbackLang}>{biography}</p>
      <p>
        <a href={`mailto:${siteAuthor.email}`}>{siteAuthor.email}</a>
      </p>
    </section>
  );
}

import { usePathname } from '@/core/i18n/navigation';
import localizedPages from '@/config/localized-pages.json';
import {
  isPartialLanguage,
  pageLanguageVariants,
  siteLanguages,
} from '@/lib/site-languages';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { LanguageHint } from '@/blocks/language-hint';
import { toolLinks } from '@/blocks/tool-links';
import { SiteHeader, type NavItem } from '@/components/site-header';

export function Header() {
  const path = usePathname();
  const locale = getLocale();
  const variants = pageLanguageVariants(path);
  // Leave the rendered English navigation intact on previously monolingual pages.
  const showSwitcher =
    variants.length > 1 &&
    (locale !== 'en' || localizedPages.shared.includes(path));
  const navLinks: NavItem[] = [
    { href: '/download', label: m['cad.nav.download']() },
    { href: '/online', label: m['cad.nav.online']() },
    { label: m['cad.nav.tools'](), links: toolLinks() },
    { href: '/tutorials', label: m['cad.nav.tutorials']() },
    { href: '/blog', label: m['cad.nav.blog']() },
    { href: '/vs-autocad', label: m['cad.nav.compare']() },
    { href: '/pricing', label: m['cad.nav.pricing']() },
  ];

  return (
    <>
      <LanguageHint path={path} />
      <SiteHeader
        navLinks={navLinks}
        logoAlt={m['cad.logo_alt']()}
        cta={{ href: '/online', label: m['cad.nav.cta']() }}
        showDesktopCta={path !== '/' && path !== '/online'}
        languageLinks={
          showSwitcher
            ? siteLanguages
                // Don't offer a language that would only reload this page.
                .filter(
                  (language) =>
                    !isPartialLanguage(language.locale) ||
                    variants.some((v) => v.locale === language.locale)
                )
                .map((language) => {
                  const target = variants.find(
                    (variant) => variant.locale === language.locale
                  );
                  return {
                    href: target?.path ?? path,
                    label: language.label,
                    locale: language.locale,
                    targetLocale: target?.locale ?? 'en',
                    current: language.locale === locale,
                  };
                })
            : []
        }
        languageLabel={
          getLocale() === 'pt-BR'
            ? 'Idioma'
            : getLocale() === 'it-IT'
              ? 'Lingua'
              : getLocale() === 'de-DE'
                ? 'Sprache'
                : getLocale() === 'ko-KR'
                  ? '언어'
                  : 'Language'
        }
      />
    </>
  );
}

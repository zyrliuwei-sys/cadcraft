import { createFileRoute } from '@tanstack/react-router';

import { cadcraftPriceTextFor } from '@/config/cadcraft-pricing';
import { localizedWebPage, pageHead } from '@/lib/page-head';
import { hasDeepPages } from '@/lib/site-languages';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { CadPricingPage } from '@/blocks/cad-pricing-page';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { LocalizedBreadcrumb } from '@/blocks/localized-breadcrumb';
import { cadcraftPricingFaq } from '@/content/cadcraft-pricing-faq';

export const Route = createFileRoute('/pricing')({
  loader: () => {
    const locale = getLocale();
    return {
      locale,
      title: m['cad.page.pricing.title']({}, { locale }),
      description: m['cad.page.pricing.description'](
        cadcraftPriceTextFor(locale),
        {
          locale,
        }
      ),
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const options = { path: '/pricing', ...loaderData };
    const page = localizedWebPage(options);
    return pageHead({
      ...options,
      jsonLd: hasDeepPages(options.locale)
        ? [
            page,
            {
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              url: page.url,
              inLanguage: options.locale,
              mainEntity: cadcraftPricingFaq(options.locale).map(
                ([name, text]) => ({
                  '@type': 'Question',
                  name,
                  acceptedAnswer: { '@type': 'Answer', text },
                })
              ),
            },
          ]
        : undefined,
    });
  },
  component: Page,
});

function Page() {
  return (
    <>
      <Header />
      <main>
        {hasDeepPages(getLocale()) && (
          <LocalizedBreadcrumb title={m['cad.pricing.eyebrow']()} />
        )}
        <CadPricingPage />
      </main>
      <Footer />
    </>
  );
}

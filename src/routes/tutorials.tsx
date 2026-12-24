import { createFileRoute } from '@tanstack/react-router';

import { localizedWebPage, pageHead } from '@/lib/page-head';
import { hasDeepPages } from '@/lib/site-languages';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { CadTutorialsPage } from '@/blocks/cad-tutorials-page';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { LocalizedBreadcrumb } from '@/blocks/localized-breadcrumb';
import { GamBottomAnchor } from '@/components/analytics/gam-ads';
import { ScrollProgress } from '@/components/scroll-progress';

export const Route = createFileRoute('/tutorials')({
  loader: () => {
    const locale = getLocale();
    return {
      locale,
      title: m['cad.page.tutorials.title']({}, { locale }),
      description: m['cad.page.tutorials.description']({}, { locale }),
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const options = { path: '/tutorials', ...loaderData };
    return pageHead({
      ...options,
      jsonLd: hasDeepPages(options.locale)
        ? localizedWebPage(options)
        : undefined,
    });
  },
  component: Page,
});

function Page() {
  return (
    <>
      <Header />
      <ScrollProgress />
      <main>
        {hasDeepPages(getLocale()) && (
          <LocalizedBreadcrumb title={m['cad.nav.tutorials']()} />
        )}
        <CadTutorialsPage />
      </main>
      <Footer />
      <GamBottomAnchor />
    </>
  );
}

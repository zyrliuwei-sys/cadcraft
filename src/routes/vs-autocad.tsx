import { createFileRoute } from '@tanstack/react-router';

import { localizedWebPage, pageHead } from '@/lib/page-head';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { CadComparePage } from '@/blocks/cad-compare-page';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { LocalizedBreadcrumb } from '@/blocks/localized-breadcrumb';

export const Route = createFileRoute('/vs-autocad')({
  loader: () => {
    const locale = getLocale();
    return {
      locale,
      title: m['cad.page.compare.title']({}, { locale }),
      description: m['cad.page.compare.description']({}, { locale }),
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const options = { path: '/vs-autocad', ...loaderData };
    return pageHead({
      ...options,
      jsonLd:
        options.locale === 'it-IT' ? localizedWebPage(options) : undefined,
    });
  },
  component: Page,
});

function Page() {
  return (
    <>
      <Header />
      <main>
        {getLocale() === 'it-IT' && (
          <LocalizedBreadcrumb title={m['cad.cmp.h1']()} />
        )}
        <CadComparePage />
      </main>
      <Footer />
    </>
  );
}

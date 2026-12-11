import { createFileRoute } from '@tanstack/react-router';

import { pageHead } from '@/lib/page-head';
import { getLocale } from '@/paraglide/runtime.js';
import { CadFileToolPage } from '@/blocks/cad-file-tool-page';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { fileToolCopy } from '@/content/file-tools';
import { localizedDwgToPdf } from '@/content/localized-dwg-to-pdf';

export const Route = createFileRoute('/dwg-to-pdf')({
  loader: () => ({ locale: getLocale() }),
  head: ({ loaderData }) => {
    const locale = loaderData?.locale ?? 'en';
    const copy = localizedDwgToPdf(locale)?.copy ?? fileToolCopy.pdf;
    return pageHead({
      path: '/dwg-to-pdf',
      title: copy.title,
      description: copy.description,
      locale,
    });
  },
  component: Page,
});
function Page() {
  return (
    <>
      <Header />
      <main>
        <CadFileToolPage kind="pdf" />
      </main>
      <Footer />
    </>
  );
}

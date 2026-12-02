import { createFileRoute } from '@tanstack/react-router';

import { pageHead } from '@/lib/page-head';
import { getLocale } from '@/paraglide/runtime.js';
import { CadFileToolPage } from '@/blocks/cad-file-tool-page';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { fileToolCopy } from '@/content/file-tools';
import { getDxfViewerTranslation } from '@/content/localized-dxf-viewer';

export const Route = createFileRoute('/dxf-viewer')({
  loader: () => ({ locale: getLocale() }),
  head: ({ loaderData }) => {
    const locale = loaderData?.locale ?? 'en';
    const copy = getDxfViewerTranslation(locale)?.copy ?? fileToolCopy.dxf;
    return pageHead({
      path: fileToolCopy.dxf.path,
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
        <CadFileToolPage kind="dxf" />
      </main>
      <Footer />
    </>
  );
}

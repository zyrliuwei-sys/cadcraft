import { createFileRoute } from '@tanstack/react-router';

import { blockCategories } from '@/lib/cad-blocks';
import { faqAnswerText } from '@/lib/faq-links';
import { pageHead } from '@/lib/page-head';
import { blocksFaqJsonLd, CadBlocksIndexPage } from '@/blocks/cad-blocks-page';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';

export const Route = createFileRoute('/cad-blocks/')({
  head: () =>
    pageHead({
      path: '/cad-blocks',
      locale: 'en',
      title: 'Free CAD Blocks (DXF) — Doors, Furniture, Bathroom',
      description:
        'Free plan-view CAD blocks in DXF: doors, windows, beds, sofas, tables, toilets, baths and showers at full size in mm. Download or edit online, no sign-up.',
      jsonLd: blocksFaqJsonLd(blockCategories[0].faq.slice(-3), faqAnswerText),
    }),
  component: () => (
    <>
      <Header />
      <main>
        <CadBlocksIndexPage />
      </main>
      <Footer />
    </>
  ),
});

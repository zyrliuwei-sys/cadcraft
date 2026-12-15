import { createFileRoute, notFound } from '@tanstack/react-router';

import { blockCategory } from '@/lib/cad-blocks';
import { faqAnswerText } from '@/lib/faq-links';
import { pageHead } from '@/lib/page-head';
import {
  blocksFaqJsonLd,
  CadBlockCategoryPage,
} from '@/blocks/cad-blocks-page';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';

export const Route = createFileRoute('/cad-blocks/$category')({
  loader: ({ params }) => {
    if (!blockCategory(params.category)) throw notFound();
    return { slug: params.category };
  },
  head: ({ loaderData }) => {
    const category = loaderData && blockCategory(loaderData.slug);
    if (!category) return {};
    return pageHead({
      path: `/cad-blocks/${category.slug}`,
      locale: 'en',
      title: category.title,
      description: category.description,
      jsonLd: blocksFaqJsonLd(category.faq, faqAnswerText),
    });
  },
  component: Page,
});

function Page() {
  const { slug } = Route.useLoaderData();
  const category = blockCategory(slug)!;
  return (
    <>
      <Header />
      <main>
        <CadBlockCategoryPage category={category} />
      </main>
      <Footer />
    </>
  );
}

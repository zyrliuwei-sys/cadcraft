import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { MDXProvider } from '@mdx-js/react';
import { Calendar } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { siteAuthorJsonLd } from '@/config/site-author';
import { movedBlogPostHref } from '@/lib/blog-links';
import { faqAnswerText } from '@/lib/faq-links';
import { pageHead } from '@/lib/page-head';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { ArticleAd } from '@/blocks/article-ad';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { MarkdownContent } from '@/components/markdown-content';
import { mdxComponents } from '@/components/mdx-components';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { formatPostDate, loadLocalPost } from '@/content/posts';
import { isBlogPostIndexable } from '@/content/posts/indexing';
import { getBlogPostFn } from '@/content/posts/server';

const articleComponents = { ...mdxComponents, ArticleAd };

export const Route = createFileRoute('/blog/$slug')({
  loader: async ({ params }) => {
    const target = movedBlogPostHref(params.slug);
    if (target) throw redirect({ href: target, statusCode: 301 });
    const locale = getLocale();
    const post = await getBlogPostFn({
      data: { slug: params.slug, locale },
    });
    if (!post) throw notFound();
    return { locale, post };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { locale, post } = loaderData;
    const head = pageHead({
      path: `/blog/${encodeURIComponent(post.slug)}`,
      locale,
      title: `${post.seoTitle || post.title} | ${envConfigs.app_name}`,
      description: post.description,
      // Keep Article and FAQ in one data script so head reconciliation
      // cannot replace one inline JSON-LD script with the other.
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Article',
            author: siteAuthorJsonLd(),
            headline: post.title,
            description: post.description,
            datePublished: new Date(post.createdAt).toISOString(),
          },
          ...(post.faq?.length
            ? [
                {
                  '@type': 'FAQPage',
                  mainEntity: post.faq.map(([q, a]) => ({
                    '@type': 'Question',
                    name: q,
                    acceptedAnswer: {
                      '@type': 'Answer',
                      text: faqAnswerText(a),
                    },
                  })),
                },
              ]
            : []),
        ],
      },
    });
    return {
      ...head,
      meta: [
        ...head.meta,
        { property: 'og:type', content: 'article' },
        ...(!isBlogPostIndexable(post.slug)
          ? [{ name: 'robots', content: 'noindex, follow' }]
          : []),
      ],
    };
  },
  component: BlogPostPage,
});

function BlogPostPage() {
  const { locale, post } = Route.useLoaderData();

  // Local posts render their bundled MDX component; database posts render
  // raw markdown through MarkdownContent.
  const LocalContent =
    post.source === 'local' ? loadLocalPost(post.slug, locale)?.default : null;

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 px-6 py-12 md:px-8 md:py-16">
        <div className="mx-auto max-w-3xl">
          <article className="min-w-0">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href="/" />}>
                    {m['common.systems.home']()}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href="/blog" />}>
                    {m['cad.nav.blog']()}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{post.title}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            <header className="border-border mt-8 mb-6 border-b pb-6">
              <h1 className="text-foreground text-3xl font-semibold tracking-tight md:text-4xl">
                {post.title}
              </h1>
              {post.description && (
                <p className="text-muted-foreground mt-3">{post.description}</p>
              )}
              <div className="text-muted-foreground mt-4 flex items-center gap-4 text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-4" />
                  {formatPostDate(post.createdAt, locale)}
                </span>
                {(post.authorName || post.authorImage) && (
                  <span className="inline-flex items-center gap-2">
                    {post.authorImage && (
                      <img
                        src={post.authorImage}
                        alt={post.authorName || ''}
                        width={20}
                        height={20}
                        className="size-5 rounded-full object-cover"
                      />
                    )}
                    {post.authorName}
                  </span>
                )}
              </div>
            </header>

            {post.image && (
              <img
                src={post.image}
                alt={post.title}
                className="border-border mb-8 w-full rounded-2xl border object-cover"
              />
            )}

            {LocalContent ? (
              <div className="text-foreground/90 text-[15px] leading-7">
                <MDXProvider components={articleComponents}>
                  <LocalContent />
                </MDXProvider>
              </div>
            ) : (
              <MarkdownContent content={post.content || ''} />
            )}
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}

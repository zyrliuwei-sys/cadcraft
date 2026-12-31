import { createFileRoute } from '@tanstack/react-router';

import localizedPages from '@/config/localized-pages.json';
import { SITE_URL } from '@/config/site-url';
import { canonicalPageUrl } from '@/lib/canonical-url';
import { pageLanguagePath, pageLanguageVariants } from '@/lib/site-languages';
import { getLocalPosts } from '@/content/posts';
import { isBlogPostIndexable } from '@/content/posts/indexing';

// Dates of the last material content updates, kept independent of build time.
const STATIC_LAST_MODIFIED = {
  '': '2026-12-01',
  '/download': '2026-11-19',
  '/cadcraft-cli': '2026-11-19',
  '/online': '2026-12-01',
  '/dwg-viewer': '2026-11-12',
  '/dxf-viewer': '2026-12-01',
  '/dwg-to-pdf': '2026-12-01',
  '/cad-blocks': '2026-12-15',
  '/cad-blocks/doors-windows': '2026-12-15',
  '/cad-blocks/furniture': '2026-12-15',
  '/cad-blocks/bathroom': '2026-12-15',
  '/tutorials': '2026-12-01',
  '/tutorials/layers': '2026-12-01',
  '/tutorials/dimensions': '2026-12-01',
  '/tutorials/blocks': '2026-12-01',
  '/tutorials/hatch': '2026-12-01',
  '/tutorials/plot-to-pdf': '2026-12-01',
  '/tutorials/dxf-open': '2026-12-01',
  '/vs-autocad': '2026-10-29',
  '/pricing': '2026-11-07',
  '/blog': '2026-12-01',
  '/about': '2026-11-08',
  '/partners': '2026-12-01',
  '/contact': '2026-10-15',
  '/privacy-policy': '2026-10-20',
  '/terms-of-service': '2026-10-20',
  '/acceptable-use-policy': '2026-10-20',
};

type Entry = {
  path: string;
  lastModified?: string;
  changeFrequency: string;
  priority: number;
};

function urlFor(path: string, locale: string): string {
  return canonicalPageUrl(
    `${SITE_URL}${pageLanguagePath(path || '/', locale)}`
  );
}

function xmlEscape(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&apos;',
      })[char]!
  );
}

// Italian pages added after the first staged release (2026-12-01).
const italianPagesUpdated: Record<string, string> = Object.fromEntries(
  [
    '/tutorials/layers',
    '/tutorials/dimensions',
    '/tutorials/blocks',
    '/tutorials/hatch',
    '/tutorials/plot-to-pdf',
    '/tutorials/dxf-open',
    '/about',
    '/contact',
  ].map((path) => [path, '2026-12-06'])
);

// One <url> per language version, each listing every alternate (Google's
// recommended hreflang form). English-only pages emit en and x-default.
function entryXml(e: Entry): string {
  const languages = pageLanguageVariants(e.path || '/');
  const variants = languages.length ? languages : [{ locale: 'en' }];
  const alternates = [
    ...variants.map(
      ({ locale: loc }) =>
        `    <xhtml:link rel="alternate" hreflang="${loc}" href="${xmlEscape(urlFor(e.path, loc))}"/>`
    ),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEscape(urlFor(e.path, 'en'))}"/>`,
  ].join('\n');
  return variants
    .map(({ locale: loc }) => {
      let lastModified = e.lastModified;
      if (loc === 'it-IT') {
        if (e.path === '') lastModified = '2026-12-02';
        else if (italianPagesUpdated[e.path])
          lastModified = italianPagesUpdated[e.path];
        else if (localizedPages.staged['it-IT'].includes(e.path))
          lastModified = '2026-12-01';
      } else if (
        loc === 'pt-BR' &&
        localizedPages.staged['pt-BR'].includes(e.path)
      ) {
        // Portuguese deep pages shipped 2026-12-11.
        lastModified = '2026-12-11';
      } else if (loc === 'ko-KR') {
        lastModified = e.path === '/online' ? '2026-12-31' : '2026-12-24';
      }
      return [
        '  <url>',
        `    <loc>${xmlEscape(urlFor(e.path, loc))}</loc>`,
        alternates,
        lastModified ? `    <lastmod>${lastModified}</lastmod>` : null,
        `    <changefreq>${e.changeFrequency}</changefreq>`,
        `    <priority>${e.priority}</priority>`,
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');
}

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () => {
        const entries: Entry[] = Object.entries(STATIC_LAST_MODIFIED).map(
          ([path, lastModified]) => ({
            path,
            lastModified,
            changeFrequency: path === '/blog' ? 'daily' : 'weekly',
            priority: path === '' ? 1 : path === '/blog' ? 0.7 : 0.8,
          })
        );

        // Local project articles are published content and use the same
        // hreflang entry format as the static pages.
        const localPosts = getLocalPosts('en');
        const knownPostSlugs = new Set<string>();
        for (const post of localPosts) {
          knownPostSlugs.add(post.slug);
          if (!isBlogPostIndexable(post.slug)) continue;
          entries.push({
            path: `/blog/${encodeURIComponent(post.slug)}`,
            lastModified: post.createdAt,
            changeFrequency: 'monthly',
            priority: 0.6,
          });
        }

        // Add published database articles without duplicating a local article.
        try {
          const { listPublishedArticles } =
            await import('@/modules/posts/service');
          const rows = await listPublishedArticles().catch(() => []);
          for (const post of rows) {
            if (
              knownPostSlugs.has(post.slug) ||
              !isBlogPostIndexable(post.slug)
            )
              continue;
            entries.push({
              path: `/blog/${encodeURIComponent(post.slug)}`,
              lastModified: new Date(post.createdAt).toISOString(),
              changeFrequency: 'monthly',
              priority: 0.6,
            });
          }
        } catch {
          // Database unreachable — keep the static project pages.
        }

        const blog = entries.find(({ path }) => path === '/blog')!;
        for (const entry of entries) {
          const day = entry.lastModified?.slice(0, 10);
          if (
            entry.path.startsWith('/blog/') &&
            day &&
            day > blog.lastModified!
          ) {
            blog.lastModified = day;
          }
        }

        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
          ...entries.map(entryXml),
          '</urlset>',
          '',
        ].join('\n');

        return new Response(xml, {
          headers: { 'Content-Type': 'application/xml' },
        });
      },
    },
  },
});

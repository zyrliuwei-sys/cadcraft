import type { ComponentType } from 'react';

import { siteAuthor } from '@/config/site-author';
import { baseLocale } from '@/paraglide/runtime.js';

/**
 * Local blog posts written as MDX files in this directory.
 * File naming: `<slug>.<locale>.mdx` (falls back to the base locale).
 * Register every local post slug here — it drives loading and the sitemap.
 *
 * This module is isomorphic (safe in client bundles). Database posts are
 * fetched through the server functions in ./server.ts and merged with the
 * local posts via the pure helpers below.
 */
export const BLOG_POST_SLUGS = [
  'solidcraft-vs-cadcraft',
  'cadcraft-review',
  'cadcraft-github',
  'cadcraft-android',
  'cadcraft-3d',
  'pdf-to-dwg',
  'autocad-pricing',
  'autocad-dimensions',
  'autocad-blocks',
  'model-space-vs-paper-space',
  'how-to-learn-autocad',
  'autocad-ai-free',
  'open-source-dwg-editor',
  'autocad-vs-cad',
  'autodesk-alternatives',
  'portable-autocad',
  'autocad-clone',
  'free-online-cad-software',
  'cad-in-rust',
  'autocad-ai-agent-mcp',
  'how-to-draw-a-floor-plan-in-autocad',
  'how-to-hatch-in-autocad',
  'autocad-layers-off-freeze-lock',
  'free-autocad-alternatives',
  'dxf-to-svg-png',
  'how-to-scale-in-autocad',
  'autocad-shortcuts',
  'autocad-commands',
  'text-to-cad',
  'dwg-to-pdf',
  'how-to-open-dxf-file',
  'dwg-to-dxf',
  'cadcraft-vs-autocad-command-line',
  'how-to-open-dwg-file',
  'dxf-vs-dwg',
  'cad-file-formats',
  'open-source-cad',
] as const;

export type BlogPostMeta = {
  title: string;
  /** Optional search/social title; `title` remains the visible article heading. */
  seo_title?: string;
  description: string;
  created_at: string;
  author_name?: string;
  author_image?: string;
  image?: string;
  /** Card thumbnail on blog listings only (not shown on the post page) */
  cover?: string;
  /** [question, answer] pairs: rendered by <PostFaq> and emitted as FAQPage JSON-LD */
  faq?: [string, string][];
};

type PostModule = {
  default: ComponentType;
  meta: BlogPostMeta;
};

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  image?: string;
  /** Listing thumbnail; falls back to `image` */
  cover?: string;
  /** ISO date string — serializable across loader/server-fn boundaries */
  createdAt: string;
  authorName?: string;
  authorImage?: string;
  source: 'local' | 'db';
};

export type BlogPostDetail = BlogPost & {
  seoTitle?: string;
  /** Raw markdown — set for database posts */
  content?: string;
  faq?: [string, string][];
};

// Eagerly bundle the local MDX posts (small markdown files), mirroring the
// static-pages pattern. Keys are absolute from the project root.
const postModules = import.meta.glob<PostModule>('/src/content/posts/*.mdx', {
  eager: true,
});

export function loadLocalPost(slug: string, locale: string): PostModule | null {
  if (!BLOG_POST_SLUGS.includes(slug as (typeof BLOG_POST_SLUGS)[number])) {
    return null;
  }
  return (
    postModules[`/src/content/posts/${slug}.${locale}.mdx`] ??
    postModules[`/src/content/posts/${slug}.${baseLocale}.mdx`] ??
    null
  );
}

function localPostToItem(slug: string, meta: BlogPostMeta): BlogPost {
  return {
    slug,
    title: meta.title,
    description: meta.description,
    image: meta.image,
    cover: meta.cover,
    createdAt: new Date(meta.created_at).toISOString(),
    authorName: siteAuthor.name || undefined,
    authorImage: undefined,
    source: 'local',
  };
}

export function getLocalPosts(locale: string): BlogPost[] {
  return BLOG_POST_SLUGS.map((slug) => ({
    slug: slug as string,
    mod: loadLocalPost(slug, locale),
  }))
    .filter((m): m is { slug: string; mod: PostModule } => m.mod !== null)
    .map(({ slug, mod }) => localPostToItem(slug, mod.meta));
}

/**
 * Merge database posts with local MDX posts, deduped by slug
 * (database wins), newest first.
 */
export function mergePosts(
  dbPosts: BlogPost[],
  localPosts: BlogPost[],
  options: { limit?: number } = {}
): BlogPost[] {
  const dbSlugs = new Set(dbPosts.map((p) => p.slug));
  const merged = [
    ...dbPosts,
    ...localPosts.filter((p) => !dbSlugs.has(p.slug)),
  ].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return options.limit ? merged.slice(0, options.limit) : merged;
}

export function formatPostDate(dateIso: string, locale: string): string {
  // Post dates are calendar dates stored as UTC midnight. Format them in UTC
  // so every visitor (and the UTC Worker during SSR) sees the authored day,
  // not the previous day in time zones west of UTC.
  return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: locale === 'zh' ? 'long' : 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(dateIso));
}

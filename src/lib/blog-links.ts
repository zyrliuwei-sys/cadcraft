const movedBlogPosts: Readonly<Record<string, string>> = {
  'dwg-to-pdf': '/dwg-to-pdf',
};

export function movedBlogPostHref(slug: string): string | undefined {
  return Object.hasOwn(movedBlogPosts, slug) ? movedBlogPosts[slug] : undefined;
}

export function blogPostHref(slug: string): string {
  return movedBlogPostHref(slug) ?? `/blog/${encodeURIComponent(slug)}`;
}

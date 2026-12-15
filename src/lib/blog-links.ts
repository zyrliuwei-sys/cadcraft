const movedBlogPosts: Readonly<Record<string, string>> = {
  'dwg-to-pdf': '/dwg-to-pdf',
  // Noindexed AutoCAD posts merged into the CADCraft tutorials (2026-12-14).
  'autocad-blocks': '/tutorials/blocks',
  'how-to-hatch-in-autocad': '/tutorials/hatch',
  'autocad-dimensions': '/tutorials/dimensions',
  'autocad-layers-off-freeze-lock': '/tutorials/layers',
  'how-to-learn-autocad': '/tutorials',
};

export function movedBlogPostHref(slug: string): string | undefined {
  return Object.hasOwn(movedBlogPosts, slug) ? movedBlogPosts[slug] : undefined;
}

// Retired posts: their titles no longer match the redirect target, so blog
// listings and home previews leave them out. The URLs still 301.
const unlistedBlogPosts: ReadonlySet<string> = new Set([
  'autocad-blocks',
  'how-to-hatch-in-autocad',
  'autocad-dimensions',
  'autocad-layers-off-freeze-lock',
  'how-to-learn-autocad',
]);

export function isBlogPostListed(slug: string): boolean {
  return !unlistedBlogPosts.has(slug);
}

export function blogPostHref(slug: string): string {
  return movedBlogPostHref(slug) ?? `/blog/${encodeURIComponent(slug)}`;
}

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

export function blogPostHref(slug: string): string {
  return movedBlogPostHref(slug) ?? `/blog/${encodeURIComponent(slug)}`;
}

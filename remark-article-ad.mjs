/**
 * Puts one <ArticleAd /> before the section heading nearest the middle of each
 * blog article. Static MDX pages and very short articles are left alone.
 * src/routes/blog/$slug.tsx supplies the component.
 */
const MIN_LENGTH = 1500;

export function remarkArticleAd() {
  return (tree, file) => {
    const path = String(file.path ?? '').replaceAll('\\', '/');
    if (!path.includes('/src/content/posts/')) return;

    const length = file.value.length;
    const middle = length / 2;
    // The first heading is skipped so the ad never sits right after the intro.
    const headings = tree.children
      .filter((node) => node.type === 'heading' && node.depth === 2)
      .slice(1);
    if (length < MIN_LENGTH || !headings.length) return;

    const distance = (node) => Math.abs(node.position.start.offset - middle);
    const target = headings.reduce((best, node) =>
      distance(node) < distance(best) ? node : best
    );
    tree.children.splice(tree.children.indexOf(target), 0, {
      type: 'mdxJsxFlowElement',
      name: 'ArticleAd',
      attributes: [],
      children: [],
    });
  };
}

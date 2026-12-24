import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';

import { remarkArticleAd } from '../remark-article-ad.mjs';

// The same plugin the site build uses, called on one file.
const plugin = mdx({
  jsx: true,
  remarkPlugins: [remarkGfm, remarkArticleAd],
}) as unknown as {
  transform(source: string, id: string): Promise<{ code: string }>;
};
const render = async (path: string, source: string) =>
  (await plugin.transform(source, path)).code;
const count = (code: string) => code.split('<ArticleAd').length - 1;

test('every full-length article gets exactly one ad, never after the intro', async () => {
  const dir = 'src/content/posts';
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.mdx'))) {
    const source = readFileSync(`${dir}/${name}`, 'utf8');
    const code = await render(`/app/${dir}/${name}`, source);
    assert.equal(count(code), source.length < 1500 ? 0 : 1, name);
    if (count(code))
      assert.ok(
        code.indexOf('<_components.h2') < code.indexOf('<ArticleAd'),
        name
      );
  }
});

test('static pages get no article ad', async () => {
  const body = `## One\n\n${'text '.repeat(400)}\n\n## Two\n\ntext`;
  assert.equal(count(await render('/app/src/content/posts/a.mdx', body)), 1);
  assert.equal(count(await render('/app/src/content/pages/a.mdx', body)), 0);
});

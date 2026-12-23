import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';

import { PVUV_LOADER } from '../src/lib/pvuv';

function load(url: string, referrer = '') {
  const added: Record<string, string>[] = [];
  const { hostname, search } = new URL(url);
  vm.runInNewContext(PVUV_LOADER, {
    location: { hostname, search },
    document: {
      referrer,
      createElement: () => {
        const el: Record<string, unknown> = {};
        el.setAttribute = (k: string, v: string) => (el[k] = v);
        return el;
      },
      head: { appendChild: (el: Record<string, string>) => added.push(el) },
    },
  });
  return added;
}

test('pvuv loads on the live site with its site ID', () => {
  const [script, ...rest] = load(
    'https://cadcraft.org/online?ai=1',
    'https://www.google.com/'
  );
  assert.equal(rest.length, 0);
  assert.equal(script.src, 'https://www.pvuv.ai/f.js');
  assert.equal(script['data-site'], 'Jk5AYkPA');
  assert.equal(script['data-api'], 'https://in.pvuv.ai');
});

test('pvuv never sees private links, and skips local builds', () => {
  const site = 'https://cadcraft.org';
  assert.equal(load(`${site}/online?share=abc`).length, 0);
  assert.equal(load(`${site}/it/online?x=1&share=abc`).length, 0);
  assert.equal(load(`${site}/reset-password?token=abc`).length, 0);
  assert.equal(
    load(`${site}/sign-in?callbackUrl=%2Fonline%3Fshare%3Dabc`).length,
    0
  );
  assert.equal(load(`${site}/`, `${site}/online?share=abc`).length, 0);
  assert.equal(load('http://localhost:3000/').length, 0);
});

test('pvuv excludes account and admin pages in every language', () => {
  const [script] = load('https://cadcraft.org/');
  // The same glob rules as f.js.
  const rules = script['data-exclude']
    .split(',')
    .map(
      (e) =>
        new RegExp(
          '^' +
            e.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') +
            '$'
        )
    );
  const excluded = (path: string) => rules.some((rule) => rule.test(path));
  for (const path of ['/admin/users', '/settings', '/it/reset-password'])
    assert.ok(excluded(path), path);
  for (const path of ['/', '/online', '/it/download', '/blog/cad-in-rust'])
    assert.ok(!excluded(path), path);
});

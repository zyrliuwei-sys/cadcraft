import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import {
  checkLanguagePage,
  italianLanguageGroups,
} from '../scripts/language-check-policy.mjs';
import { SITE_URL } from '../src/config/site-url';
import { dwgViewerCopy } from '../src/content/dwg-viewer';
import { getGuideCopy, guideCopy } from '../src/content/guide-copy';
import { localizedDownloadGuides } from '../src/content/localized-download';
import { localizedDwgContent } from '../src/content/localized-dwg-viewer';
import {
  canonicalPagePath,
  canonicalRedirectUrl,
} from '../src/lib/canonical-url';
import { checkoutCancelPath } from '../src/lib/checkout-intent';
import { pageHead } from '../src/lib/page-head';
import { authReturnHref } from '../src/lib/redirect';
import {
  pageLanguagePath,
  pageLanguageVariants,
} from '../src/lib/site-languages';
import {
  deLocalizeUrl,
  localizeUrl,
  shouldRedirect,
} from '../src/paraglide/runtime.js';

const read = (path: string) =>
  JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const langs = [
  ['it-IT', '/it'],
  ['pt-BR', '/pt'],
  ['de-DE', '/de'],
] as const;
const pages = ['/', '/download', '/dwg-viewer', '/online', '/dxf-viewer'];
const koreanPages = ['/', '/download', '/online'];

test('only the five shipped page groups get reciprocal variants, preserving English URLs', () => {
  for (const page of pages) {
    const variants = pageLanguageVariants(page);
    const count = koreanPages.includes(page) ? 5 : 4;
    assert.equal(variants.length, count);
    assert.equal(pageLanguagePath(page, 'en'), page);
    for (const [locale, prefix] of langs) {
      const path = prefix + (page === '/' ? '/' : page);
      assert.equal(pageLanguagePath(page, locale), path);
      assert.equal(canonicalPagePath(path), path);
      assert.equal(canonicalRedirectUrl('https://cadcraft.org' + path), null);
      assert.equal(
        deLocalizeUrl(new URL(path, 'https://cadcraft.org')).pathname,
        page
      );
      assert.equal(
        localizeUrl(new URL(page, 'https://cadcraft.org'), { locale }).pathname,
        path
      );
      const head = pageHead({
        path: page,
        locale,
        title: 'Title',
        description: 'Description',
      });
      assert.equal(
        head.links.filter((l) => l.rel === 'alternate').length,
        count + 1
      );
      assert.equal(
        head.links.find((l) => l.rel === 'canonical')?.href,
        SITE_URL + path
      );
    }
  }
  for (const page of [
    '/blog/a',
    '/privacy-policy',
    '/terms-of-service',
    '/acceptable-use-policy',
  ]) {
    assert.equal(pageLanguageVariants(page).length, 0, page);
    assert.equal(pageLanguagePath(page, 'de-DE'), page);
    assert.equal(
      localizeUrl(new URL(page, 'https://cadcraft.org'), { locale: 'it-IT' })
        .pathname,
      page
    );
    assert.deepEqual(
      pageHead({ path: page, locale: 'en', title: 'T', description: 'D' })
        .links.filter((l) => l.rel === 'alternate')
        .map((l) => (l as { hrefLang: string }).hrefLang),
      ['en', 'x-default']
    );
  }
});

test('Korean ships the home, download and online pages; other links stay English', () => {
  for (const [page, path] of [
    ['/', '/ko/'],
    ['/download', '/ko/download'],
    ['/online', '/ko/online'],
  ]) {
    assert.equal(pageLanguagePath(page, 'ko-KR'), path);
    assert.equal(canonicalRedirectUrl(SITE_URL + path), null);
    assert.equal(deLocalizeUrl(new URL(path, SITE_URL)).pathname, page);
    assert.equal(
      localizeUrl(new URL(page, SITE_URL), { locale: 'ko-KR' }).pathname,
      path
    );
  }
  for (const page of ['/dwg-viewer', '/tutorials', '/blog/a']) {
    assert.equal(pageLanguagePath(page, 'ko-KR'), page);
    assert.equal(
      localizeUrl(new URL(page, SITE_URL), { locale: 'ko-KR' }).pathname,
      page
    );
  }
});

test('staged Italian and Portuguese routes have three alternates and German falls back', () => {
  for (const path of italianLanguageGroups) {
    const localized = '/it' + path;
    const portuguese = '/pt' + path;
    for (const [locale, url] of [
      ['it-IT', localized],
      ['pt-BR', portuguese],
    ] as const) {
      assert.equal(
        localizeUrl(new URL(path, SITE_URL), { locale }).pathname,
        url
      );
      assert.equal(deLocalizeUrl(new URL(url, SITE_URL)).pathname, path);
      assert.equal(pageLanguagePath(path, locale), url);
    }
    for (const locale of ['de-DE'] as const) {
      assert.equal(pageLanguagePath(path, locale), path);
      assert.equal(
        localizeUrl(new URL(path, SITE_URL), { locale }).pathname,
        path
      );
    }
    for (const locale of ['it-IT', 'pt-BR', 'en'] as const) {
      assert.deepEqual(
        pageHead({ path, locale, title: 'T', description: 'D' })
          .links.filter((link) => 'hrefLang' in link)
          .map((link) => [link.hrefLang, link.href]),
        [
          ['en', SITE_URL + path],
          ['it-IT', SITE_URL + localized],
          ['pt-BR', SITE_URL + portuguese],
          ['x-default', SITE_URL + path],
        ]
      );
    }
  }
  const path =
    '/it/pricing?checkout=cad_pro_yearly&checkout_return=%2Fit%2Fonline%3Fpro%3Dwelcome';
  assert.equal(authReturnHref(path), path);
});

test('checkout cancellation returns to the available pricing page in the original language', () => {
  assert.equal(checkoutCancelPath('/it/online?pro=welcome'), '/it/pricing');
  assert.equal(checkoutCancelPath('/pt/online?pro=welcome'), '/pt/pricing');
  for (const path of ['/online', '/de/online', '/settings/billing']) {
    assert.equal(checkoutCancelPath(path), '/pricing');
  }
});

test('cookies and Accept-Language cannot redirect English or override an explicit language URL', async () => {
  for (const path of [
    '/',
    '/download',
    '/dwg-viewer',
    '/de/',
    '/it/download',
    '/pt/dwg-viewer',
    '/de/online',
    '/it/dxf-viewer',
    '/ko/',
    '/ko/download',
    '/ko/online',
  ])
    for (const preferred of ['de-DE', 'it-IT', 'pt-BR', 'ko-KR', 'zh']) {
      const result = await shouldRedirect({
        request: new Request('https://cadcraft.org' + path, {
          headers: {
            'Accept-Language': preferred,
            cookie: `PARAGLIDE_LOCALE=${preferred}`,
          },
        }),
      });
      assert.equal(result.shouldRedirect, false, path + ' ' + preferred);
      assert.equal(
        result.locale,
        path.startsWith('/de/')
          ? 'de-DE'
          : path.startsWith('/it/')
            ? 'it-IT'
            : path.startsWith('/pt/')
              ? 'pt-BR'
              : path.startsWith('/ko/')
                ? 'ko-KR'
                : 'en'
      );
    }
  assert.equal(
    canonicalRedirectUrl('https://cadcraft.org/zh/'),
    'https://cadcraft.org/'
  );
});

test('translated messages cover the full shared templates and preserve numeric facts and placeholders', () => {
  const en = read('messages/en.json');
  const postPreviews = read('src/content/home-post-previews.json');
  const postRegistry = readFileSync(
    new URL('../src/content/posts/index.ts', import.meta.url),
    'utf8'
  )
    .split('export const BLOG_POST_SLUGS = [')[1]
    .split('] as const')[0];
  const postSlugs = [...postRegistry.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const numbers = (value: string) =>
    [
      ...new Set(
        value
          .replace(/\b[23]D\b/g, '')
          .match(/(?<![A-Za-z])\d+(?:[.,]\d+)*/g) || []
      ),
    ].sort();
  const fields = (value: string) => (value.match(/\{\w+\}/g) || []).sort();
  const requiredFiles = [
    'blocks/cad-sections.tsx',
    'blocks/cad-download-page.tsx',
    'blocks/cad-doc.tsx',
    'blocks/header.tsx',
    'blocks/footer.tsx',
    'blocks/home-hero-actions.tsx',
    'blocks/home-ads.tsx',
    'blocks/blog.tsx',
    'components/site-header.tsx',
    'components/theme-toggle.tsx',
    'components/code-block.tsx',
    'components/site-user-menu.tsx',
    'routes/index.tsx',
    'routes/download.tsx',
    'blocks/cad-guide-content.tsx',
  ];
  for (const locale of [...langs.map(([l]) => l), 'ko-KR']) {
    const dict = read(`messages/${locale}.json`);
    for (const slug of postSlugs)
      assert.ok(
        postPreviews[locale][slug]?.title,
        locale + ' missing home preview ' + slug
      );
    for (const file of requiredFiles) {
      const source = readFileSync(
        new URL('../src/' + file, import.meta.url),
        'utf8'
      );
      for (const m of source.matchAll(/m\['([^']+)'\]/g))
        assert.ok(dict[m[1]], locale + ' ' + m[1]);
    }
    for (const [key, value] of Object.entries(dict) as [string, string][]) {
      // Italian uses the EUR list price; Portuguese writes 2.000 for 2,000.
      if (
        !['it-IT', 'pt-BR'].includes(locale) ||
        key !== 'cad.cmp.row_price_ac'
      )
        assert.deepEqual(numbers(value), numbers(en[key]), locale + ' ' + key);
      assert.deepEqual(fields(value), fields(en[key]), locale + ' ' + key);
      if (
        en[key].split(' ').length >= 4 &&
        !['home.spec.files_v'].includes(key)
      )
        assert.notEqual(value, en[key], locale + ' untranslated ' + key);
      if (locale !== 'ko-KR') assert.ok(!/[\uac00-\ud7af]/.test(value));
    }
    assert.equal(
      localizedDownloadGuides[locale].paragraphs.length,
      guideCopy.download!.paragraphs.length
    );
    assert.equal(
      localizedDownloadGuides[locale].faq.length,
      guideCopy.download!.faq.length
    );
    const english = getGuideCopy('online')!;
    const online = getGuideCopy('online', locale)!;
    assert.notEqual(online.paragraphs, english.paragraphs, locale);
    assert.equal(online.paragraphs.length, english.paragraphs.length);
    assert.equal(online.faq.length, english.faq.length);
    if (locale === 'ko-KR') {
      // This page is new in Korean, so nothing on it may fall back to English.
      for (const file of [
        'routes/online.tsx',
        'blocks/cad-online-page.tsx',
        'blocks/editor-files-bar.tsx',
        'blocks/online-onboarding.tsx',
        'blocks/cloud-drawings-dialog.tsx',
        'blocks/pro-upsell-dialog.tsx',
      ]) {
        const source = readFileSync(
          new URL('../src/' + file, import.meta.url),
          'utf8'
        );
        for (const m of source.matchAll(/m\[\s*'([^']+)'/g))
          assert.ok(dict[m[1]], locale + ' ' + m[1]);
      }
      continue; // No Korean viewer page.
    }
    const viewer = localizedDwgContent(locale)!;
    assert.ok(viewer);
    assert.deepEqual(
      Object.keys(viewer.copy).sort(),
      Object.keys(dwgViewerCopy).sort()
    );
    assert.deepEqual(
      Object.keys(viewer.copy.errors).sort(),
      Object.keys(dwgViewerCopy.errors).sort()
    );
    assert.match(viewer.copy.limits, /20 MB/);
    assert.match(viewer.copy.errors.too_large, /64 MB/);
    assert.equal(viewer.body.faq.length, 4);
    assert.equal(viewer.body.comparison.length, 4);
    assert.equal(viewer.faqSchema.mainEntity.length, 4);
    assert.ok(viewer.copy.title.length <= 60);
    assert.notEqual(viewer.copy.title, dwgViewerCopy.title);
  }
  assert.equal(
    en['common.metadata.title'],
    'CADCraft: Free Open-Source AutoCAD Alternative | Online & Desktop'
  );
  assert.equal(
    en['home.hero.title'],
    'CADCraft: free, open-source CAD for people and AI agents'
  );
});

test('language policy rejects missing reciprocal alternates, wrong switcher targets and phantom pages', () => {
  const base = '/download';
  const variants = [['en', ''], ...langs, ['ko-KR', '/ko']];
  const links =
    variants
      .map(
        ([lang, prefix]) =>
          `<link rel="alternate" hreflang="${lang}" href="https://cadcraft.org${prefix}${base}">`
      )
      .join('') +
    '<link rel="alternate" hreflang="x-default" href="https://cadcraft.org/download">';
  const body = `<details data-language-switcher><nav>${variants.map(([, prefix]) => `<a href="${prefix}${base}">Language</a>`).join('')}</nav></details><a href="/de/online">Online nutzen</a><a href="/de/download">Download</a><a href="/tutorials">Anleitungen</a><h1>Herunterladen</h1>`;
  const html = `<html lang="de-DE"><head><link rel="canonical" href="https://cadcraft.org/de/download">${links}</head><body>${body}</body></html>`;
  assert.deepEqual(checkLanguagePage(html, '/de/download'), []);
  assert.ok(
    checkLanguagePage(
      html.replace('hreflang="en"', 'hreflang="zh"'),
      '/de/download'
    ).length > 0
  );
  assert.ok(
    checkLanguagePage(
      html.replace('href="/it/download"', 'href="/it/"'),
      '/de/download'
    ).length > 0
  );
  assert.ok(
    checkLanguagePage(html.replace('x-default', 'invalid'), '/de/download')
      .length > 0
  );
  assert.ok(checkLanguagePage(html, '/blog/example').length > 0);
});

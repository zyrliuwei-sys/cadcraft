const origin = 'https://cadcraft.org';
export const languageTargets = [
  ['en', ''],
  ['it-IT', '/it'],
  ['pt-BR', '/pt'],
  ['de-DE', '/de'],
];
export const languageGroups = [
  '/',
  '/download',
  '/dwg-viewer',
  '/online',
  '/dxf-viewer',
];
const urlPath = (prefix, page) => prefix + (page === '/' ? '/' : page);
function attributes(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)=["']([^"']*)["']/g)].map((m) => [
      m[1].toLowerCase(),
      m[2],
    ])
  );
}

/** An independent, explicit release matrix; no phantom translations are allowed. */
export function checkLanguagePage(html, path) {
  const errors = [];
  const group = languageGroups.find((page) =>
    languageTargets.some(([, prefix]) => urlPath(prefix, page) === path)
  );
  const head = /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? '';
  const alternates = [...head.matchAll(/<link\b[^>]*>/gi)]
    .map((m) => attributes(m[0]))
    .filter((a) => a.rel === 'alternate' && a.hreflang);
  if (
    alternates.some(
      (a) =>
        !['en', 'it-IT', 'pt-BR', 'de-DE', 'x-default'].includes(a.hreflang) ||
        /\/(?:zh|ko)(?:\/|$)/.test(a.href ?? '')
    )
  )
    errors.push(`${path}: retired/unshipped hreflang`);
  const switcher =
    /<details\b[^>]*data-language-switcher[^>]*>([\s\S]*?)<\/details>/i.exec(
      html
    )?.[1];
  if (!group) {
    if (switcher) errors.push(`${path}: switcher on an English-only page`);
    if (alternates.some((a) => !['en', 'x-default'].includes(a.hreflang)))
      errors.push(`${path}: phantom language alternate`);
    return errors;
  }
  const expected = languageTargets.map(([lang, prefix]) => ({
    lang,
    href: origin + urlPath(prefix, group),
  }));
  expected.push({ lang: 'x-default', href: origin + group });
  if (
    alternates.length !== 5 ||
    expected.some(
      (x) =>
        alternates.filter((a) => a.hreflang === x.lang && a.href === x.href)
          .length !== 1
    )
  )
    errors.push(`${path}: incomplete or incorrect five-link hreflang group`);
  const locale = languageTargets.find(
    ([, prefix]) => urlPath(prefix, group) === path
  )?.[0];
  if (attributes(/<html\b[^>]*>/i.exec(html)?.[0] ?? '').lang !== locale)
    errors.push(`${path}: incorrect html lang`);
  const canonical = [...head.matchAll(/<link\b[^>]*>/gi)]
    .map((m) => attributes(m[0]))
    .find((a) => a.rel === 'canonical');
  if (canonical?.href !== origin + path)
    errors.push(`${path}: incorrect canonical`);
  if (!switcher) errors.push(`${path}: missing language switcher`);
  const anchors = [...(switcher ?? '').matchAll(/<a\b[^>]*>/gi)].map((m) =>
    attributes(m[0])
  );
  if (
    anchors.length !== 4 ||
    languageTargets.some(
      ([, prefix]) =>
        anchors.filter((a) => a.href === urlPath(prefix, group)).length !== 1
    )
  )
    errors.push(
      `${path}: language switcher does not link to all four same-page versions`
    );
  if ((html.match(/<h1\b/gi) ?? []).length !== 1)
    errors.push(`${path}: expected one H1`);
  if (group === '/online' || group === '/dxf-viewer') {
    const title = /<title>(.*?)<\/title>/i.exec(head)?.[1] ?? '';
    const titleTerms = {
      '/online': {
        en: 'Free CAD App',
        'it-IT': 'editor CAD gratuito',
        'pt-BR': 'editor CAD grátis',
        'de-DE': 'kostenloser CAD-Editor',
      },
      '/dxf-viewer': {
        en: 'DXF Viewer',
        'it-IT': 'Visualizzatore DXF',
        'pt-BR': 'Visualizador de DXF',
        'de-DE': 'DXF-Viewer',
      },
    };
    if (!title.includes(titleTerms[group][locale]))
      errors.push(`${path}: missing localized title`);
    if (/<meta\b[^>]*name=["']robots["'][^>]*noindex/i.test(head))
      errors.push(`${path}: translated page is noindex`);
  }
  if (locale !== 'en') {
    const prefix = languageTargets.find(([lang]) => lang === locale)?.[1];
    const navigationHtml = html.replace(
      /<details\b[^>]*data-language-switcher[^>]*>[\s\S]*?<\/details>/i,
      ''
    );
    const hrefs = [...navigationHtml.matchAll(/<a\b[^>]*>/gi)].map(
      (m) => attributes(m[0]).href
    );
    for (const [target, fallback] of [
      [prefix + '/online', '/online'],
      [prefix + '/download', '/download'],
      ['/tutorials', prefix + '/tutorials'],
    ]) {
      if (!hrefs.includes(target) || hrefs.includes(fallback))
        errors.push(`${path}: incorrect navigation to ${target}`);
    }
  }
  if (
    group === '/online' &&
    locale !== 'en' &&
    !html.includes('data-slot="breadcrumb"')
  )
    errors.push(`${path}: missing online editor breadcrumb`);
  if (group === '/dxf-viewer') {
    for (const section of [
      'ascii-or-binary',
      'dxf-versions',
      'font-differences',
      'faq',
    ]) {
      if (!html.includes(`id="${section}"`))
        errors.push(`${path}: missing DXF section ${section}`);
    }
    const versionRows =
      /<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i.exec(html)?.[1] ?? '';
    if (
      (versionRows.match(/<tr\b/gi) ?? []).length !== 9 ||
      !versionRows.includes('AC1009') ||
      !versionRows.includes('AC1032')
    )
      errors.push(`${path}: incomplete DXF version table`);
  }
  if (group === '/dwg-viewer' || group === '/dxf-viewer') {
    const types = [
      ...html.matchAll(
        /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
      ),
    ].map((m) => {
      try {
        return JSON.parse(m[1])['@type'];
      } catch {
        return null;
      }
    });
    if (
      types.filter((t) => t === 'WebApplication').length !== 1 ||
      types.filter((t) => t === 'FAQPage').length !== 1
    )
      errors.push(`${path}: viewer schemas missing or duplicated`);
  }
  return errors;
}

export function checkLanguageSitemap(xml) {
  const errors = [];
  const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    body: m[1],
    url: /<loc>(.*?)<\/loc>/.exec(m[1])?.[1],
  }));
  const translated = entries.filter((e) =>
    /^https:\/\/cadcraft\.org\/(?:it|pt|de)(?:\/|$)/.test(e.url ?? '')
  );
  const expectedTranslated =
    languageGroups.length * (languageTargets.length - 1);
  if (translated.length !== expectedTranslated)
    errors.push(
      `sitemap: expected exactly ${expectedTranslated} translated URLs, found ${translated.length}`
    );
  for (const group of languageGroups)
    for (const [, prefix] of languageTargets) {
      const url = origin + urlPath(prefix, group),
        matches = entries.filter((e) => e.url === url);
      if (matches.length !== 1) {
        errors.push(`sitemap: missing/duplicate ${url}`);
        continue;
      }
      const links = [...matches[0].body.matchAll(/<xhtml:link\b[^>]*>/g)].map(
        (m) => attributes(m[0])
      );
      if (
        links.length !== 5 ||
        languageTargets.some(
          ([lang, p]) =>
            !links.some(
              (a) =>
                a.hreflang === lang && a.href === origin + urlPath(p, group)
            )
        ) ||
        !links.some(
          (a) => a.hreflang === 'x-default' && a.href === origin + group
        )
      )
        errors.push(`sitemap: incomplete language group for ${url}`);
    }
  return errors;
}

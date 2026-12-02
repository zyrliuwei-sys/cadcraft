import pages from './src/config/localized-pages.json' with { type: 'json' };

const prefixes = [
  ['it-IT', '/it'],
  ['pt-BR', '/pt'],
  ['de-DE', '/de'],
];
const paths = new Set([...pages.shared, ...Object.values(pages.staged).flat()]);

/** @type {import('@inlang/paraglide-js').CompilerOptions} */
export const paraglideConfig = {
  project: './project.inlang',
  outdir: './src/paraglide',
  outputStructure: 'message-modules',
  // Explicit paths only: never infer a language from cookies or browser headers.
  strategy: ['url', 'baseLocale'],
  urlPatterns: [
    ...Array.from(paths, (path) => ({
      pattern: path,
      localized: [
        ['en', path],
        ...prefixes
          .filter(
            ([locale]) =>
              pages.shared.includes(path) ||
              pages.staged[locale]?.includes(path)
          )
          .map(([locale, prefix]) => [locale, prefix + path]),
      ],
    })),
    {
      pattern: '/api/:path(.*)?',
      localized: [['en', '/api/:path(.*)?']],
    },
    {
      pattern: '/:path(.*)?',
      localized: [['en', '/:path(.*)?']],
    },
  ],
};

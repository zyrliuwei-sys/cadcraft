import { createFileRoute } from '@tanstack/react-router';

import { envConfigs } from '@/config';
import { blogPostHref } from '@/lib/blog-links';
import { m } from '@/paraglide/messages.js';

const STATIC_PAGES: { path: string; title: string; description: string }[] = [
  {
    path: '',
    title: 'CADCraft — free open-source AutoCAD alternative',
    description:
      'Download guide, online version, tutorials and AutoCAD comparison',
  },
  {
    path: '/privacy-policy',
    title: 'Privacy Policy',
    description: 'Privacy information',
  },
  {
    path: '/terms-of-service',
    title: 'Terms of Service',
    description: 'Terms of use',
  },
  {
    path: '/download',
    title: 'Download CADCraft',
    description:
      'Install guide for Windows, macOS, Linux, FreeBSD and the web build',
  },
  {
    path: '/online',
    title: 'Use CADCraft online',
    description: 'Run the full CADCraft app in the browser via WebAssembly',
  },
  {
    path: '/tutorials',
    title: 'CADCraft tutorials',
    description: 'Basic operations, CLI and MCP automation',
  },
  {
    path: '/vs-autocad',
    title: 'CADCraft vs AutoCAD',
    description: 'Differences, advantages and when to choose each',
  },
];

export const Route = createFileRoute('/llms-full.txt')({
  server: {
    handlers: {
      GET: async () => {
        const { app_url, app_name } = envConfigs;

        const lines: string[] = [
          `# ${app_name}`,
          '',
          `> ${m['common.metadata.description']({}, { locale: 'en' })}`,
          '',
          '## Pages',
          '',
          ...STATIC_PAGES.map(
            (p) => `- [${p.title}](${app_url}${p.path}): ${p.description}`
          ),
        ];

        let posts: {
          slug: string;
          title: string;
          description: string;
          source: 'db';
        }[] = [];
        try {
          const { listPublishedArticles, findPublishedBySlug } =
            await import('@/modules/posts/service');
          const rows = await listPublishedArticles().catch(() => []);
          const dbPosts = rows.map((row) => ({
            slug: row.slug,
            title: row.title || row.slug,
            description: row.description || '',
            createdAt: new Date(row.createdAt).toISOString(),
            source: 'db' as const,
          }));
          posts = dbPosts;

          if (posts.length > 0) {
            lines.push('', '## Blog Posts', '');

            for (const post of posts) {
              lines.push(`### ${post.title}`, '');
              lines.push(`URL: ${app_url}${blogPostHref(post.slug)}`);
              if (post.description)
                lines.push(`Description: ${post.description}`);
              lines.push('');

              if (post.source === 'db') {
                const detail = await findPublishedBySlug(post.slug).catch(
                  () => null
                );
                if (detail?.content) {
                  lines.push(detail.content, '');
                }
              }

              lines.push('---', '');
            }
          }
        } catch {
          // Database unreachable — static project pages still listed.
        }

        lines.push('');

        return new Response(lines.join('\n'), {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      },
    },
  },
});

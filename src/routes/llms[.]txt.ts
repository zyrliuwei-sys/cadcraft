import { createFileRoute } from '@tanstack/react-router';

import { envConfigs } from '@/config';
import { blogPostHref } from '@/lib/blog-links';
import { m } from '@/paraglide/messages.js';

const STATIC_PAGES: { path: string; title: string; description: string }[] = [
  {
    path: '',
    title: 'CADCraft — free open-source AutoCAD alternative',
    description: 'Overview, features, AI agent control, comparison and FAQ',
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
    description:
      'Basic operations: command line, coordinates, drawing, editing, export, CLI and MCP',
  },
  {
    path: '/vs-autocad',
    title: 'CADCraft vs AutoCAD',
    description: 'Differences, advantages and when to choose each',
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
];

export const Route = createFileRoute('/llms.txt')({
  server: {
    handlers: {
      GET: async () => {
        const { app_url, app_name } = envConfigs;

        let posts: { slug: string; title: string; description: string }[] = [];
        try {
          const { listPublishedArticles } =
            await import('@/modules/posts/service');
          const rows = await listPublishedArticles().catch(() => []);
          posts = rows.map((row) => ({
            slug: row.slug,
            title: row.title || row.slug,
            description: row.description || '',
          }));
        } catch {
          // Database unreachable — static project pages still listed.
        }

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

        if (posts.length > 0) {
          lines.push('', '## Blog Posts', '');
          for (const post of posts) {
            lines.push(
              `- [${post.title}](${app_url}${blogPostHref(post.slug)}): ${post.description}`
            );
          }
        }

        lines.push('');

        return new Response(lines.join('\n'), {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      },
    },
  },
});

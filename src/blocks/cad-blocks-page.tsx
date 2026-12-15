import { Download, Pencil } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import {
  blockCategories,
  blockCopy,
  blockId,
  categorySheet,
  type BlockCategory,
  type CadBlock,
} from '@/lib/cad-blocks';
import { ctaPrimary, ctaSecondary } from '@/lib/cta';
import { toDxf } from '@/lib/drawing-templates/dxf';
import type { Drawing } from '@/lib/drawing-templates/geometry';
import { track } from '@/lib/track';
import { cn } from '@/lib/utils';
import { useEditOnline } from '@/hooks/use-edit-online';
import { DocSection } from '@/blocks/cad-doc';
import { DrawingThumbnail } from '@/components/drawing-thumbnail';
import { PostFaq } from '@/components/post-faq';

const link = 'text-signal-ink underline underline-offset-4';
const sheetBg =
  'bg-[#172e44] bg-[linear-gradient(#89bcdf13_1px,transparent_1px),linear-gradient(90deg,#89bcdf13_1px,transparent_1px)] bg-size-[15px_15px]';

const dxfFile = (drawing: Drawing, name: string) =>
  new File([toDxf(drawing)], `${name}.dxf`, { type: 'application/dxf' });

function save(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Breadcrumb({ category }: { category?: BlockCategory }) {
  return (
    <nav aria-label="Breadcrumb" className="text-muted-foreground mb-4 text-sm">
      <Link href="/" className="hover:underline">
        CADCraft
      </Link>
      {' / '}
      {category ? (
        <>
          <Link href="/cad-blocks" className="hover:underline">
            CAD blocks
          </Link>
          {' / '}
          <span aria-current="page">{category.name}</span>
        </>
      ) : (
        <span aria-current="page">CAD blocks</span>
      )}
    </nav>
  );
}

function BlockCard({
  block,
  category,
}: {
  block: CadBlock;
  category: BlockCategory;
}) {
  const editOnline = useEditOnline('cad-blocks');
  const drawing = block.draw().fitted();
  const props = { block: block.slug, category: category.slug };
  return (
    <li className="bg-background flex flex-col border">
      <div
        className={cn(
          'flex aspect-[4/3] items-center justify-center overflow-hidden p-[8%] [&>svg]:max-h-full',
          sheetBg
        )}
      >
        <DrawingThumbnail drawing={drawing} />
      </div>
      <div className="flex flex-1 flex-col gap-1 border-t px-3 pt-3 pb-3">
        <h3 className="font-semibold">{block.name}</h3>
        <p className="font-mono text-xs">{block.size}</p>
        <p className="text-muted-foreground flex-1 text-sm leading-6">
          {block.use}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              track('block_download', props);
              save(dxfFile(drawing, `cadcraft-${block.slug}`));
            }}
            className={cn(ctaSecondary, 'h-9 px-2 text-xs')}
          >
            <Download className="size-4" aria-hidden="true" />
            DXF
          </button>
          <button
            type="button"
            onClick={() => {
              track('block_open', props);
              void blockCopy(block.slug).then((file) =>
                editOnline(file, blockId(block.slug))
              );
            }}
            className={cn(ctaPrimary, 'h-9 px-2 text-xs')}
          >
            <Pencil className="size-4" aria-hidden="true" />
            Edit online
          </button>
        </div>
      </div>
    </li>
  );
}

export function CadBlockCategoryPage({
  category,
}: {
  category: BlockCategory;
}) {
  const others = blockCategories.filter((c) => c.slug !== category.slug);
  return (
    <>
      <section className="bg-sheet-grid border-b">
        <div className="mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6">
          <Breadcrumb category={category} />
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            {category.h1}
          </h1>
          <p className="text-muted-foreground mt-2 max-w-3xl leading-7">
            {category.intro}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                track('block_pack_download', { category: category.slug });
                save(
                  dxfFile(
                    categorySheet(category),
                    `cadcraft-${category.slug}-blocks`
                  )
                );
              }}
              className={cn(ctaPrimary, 'h-10 px-4 text-sm')}
            >
              <Download className="size-4" aria-hidden="true" />
              Download all {category.blocks.length} blocks (DXF)
            </button>
            <p className="text-muted-foreground text-sm">
              Free for commercial use · millimetres · plan view
            </p>
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {category.blocks.map((block) => (
              <BlockCard key={block.slug} block={block} category={category} />
            ))}
          </ul>
        </div>
      </section>
      <div className="mx-auto max-w-3xl space-y-12 px-6 py-10 sm:py-14">
        <DocSection id="how-to-use" title="How to use these blocks">
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              <strong>Download DXF</strong> saves one block. The all-in-one file
              puts every block of this page on one sheet, labelled.
            </li>
            <li>
              In AutoCAD, BricsCAD, LibreCAD or DraftSight, run{' '}
              <code>INSERT</code> and pick the DXF. Blocks are in millimetres;
              scale by 1/25.4 for an inch drawing.
            </li>
            <li>
              No CAD program? <strong>Edit online</strong> opens the block in
              the free{' '}
              <Link href="/online" className={link}>
                online editor
              </Link>{' '}
              in your browser, where you can change it and save a copy.
            </li>
          </ol>
        </DocSection>
        <DocSection id="more-blocks" title="More CAD blocks">
          <ul className="grid gap-3 sm:grid-cols-2">
            {others.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/cad-blocks/${c.slug}`}
                  className="hover:border-signal block border p-4"
                >
                  <span className="font-semibold">{c.h1}</span>
                  <span className="text-muted-foreground block text-sm">
                    {c.blocks.length} blocks
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </DocSection>
        <DocSection id="faq" title="FAQ">
          <PostFaq items={category.faq} />
        </DocSection>
      </div>
    </>
  );
}

export function CadBlocksIndexPage() {
  return (
    <>
      <section className="bg-sheet-grid border-b">
        <div className="mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6">
          <Breadcrumb />
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            Free CAD blocks
          </h1>
          <p className="text-muted-foreground mt-2 max-w-3xl leading-7">
            Plan-view DXF blocks for floor plans, drawn at full size in
            millimetres. Download a single block or a whole category, or open
            any block in the free online editor — no sign-up.
          </p>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {blockCategories.map((category) => (
              <li key={category.slug}>
                <Link
                  href={`/cad-blocks/${category.slug}`}
                  className="group hover:border-signal bg-background flex h-full flex-col border"
                >
                  <div
                    className={cn('grid grid-cols-2 gap-px p-3', sheetBg)}
                    aria-hidden="true"
                  >
                    {category.blocks.slice(0, 4).map((block) => (
                      <div
                        key={block.slug}
                        className="flex aspect-[4/3] items-center justify-center overflow-hidden p-[10%] [&>svg]:max-h-full"
                      >
                        <DrawingThumbnail drawing={block.draw().fitted()} />
                      </div>
                    ))}
                  </div>
                  <div className="border-t p-4">
                    <h2 className="font-display text-xl font-semibold">
                      {category.h1}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                      {category.blocks.length} blocks ·{' '}
                      {category.blocks
                        .slice(0, 3)
                        .map((b) => b.name.toLowerCase())
                        .join(', ')}
                      …
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="mx-auto max-w-3xl space-y-12 px-6 py-10 sm:py-14">
        <DocSection id="about" title="About these blocks">
          <p>
            Every block is a plain DXF made of lines and arcs on two layers,
            Outline and Detail, so it opens in any CAD program and stays easy to
            edit. The insertion point is a corner or the door hinge, so the
            block snaps straight onto walls.
          </p>
          <p>
            New to blocks? The{' '}
            <Link href="/tutorials/blocks" className={link}>
              blocks tutorial
            </Link>{' '}
            explains how to insert, scale and redefine them.
          </p>
        </DocSection>
        <DocSection id="faq" title="FAQ">
          <PostFaq items={blockCategories[0].faq.slice(-3)} />
        </DocSection>
      </div>
    </>
  );
}

export function blocksFaqJsonLd(
  faq: [string, string][],
  answer: (s: string) => string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: answer(a) },
    })),
  };
}

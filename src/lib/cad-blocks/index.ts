import { Drawing } from '@/lib/drawing-templates/geometry';

import { bathroom } from './bathroom';
import { doorsWindows } from './doors-windows';
import { furniture } from './furniture';
import type { CadBlock } from './types';

export type { CadBlock } from './types';

export type BlockCategory = {
  slug: string;
  /** Card and breadcrumb label. */
  name: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  blocks: CadBlock[];
  faq: [string, string][];
};

const shared: [string, string][] = [
  [
    'Can I use these blocks in commercial projects?',
    'Yes. The blocks are free for personal and commercial drawings, with no attribution required. You may not resell them as a block library.',
  ],
  [
    'What units and scale are the blocks drawn in?',
    'Every block is drawn at full size in millimetres (1 unit = 1 mm) and the DXF header sets the insertion units to millimetres. If your drawing uses inches, insert with a scale of 1/25.4 or let your CAD program convert the units.',
  ],
  [
    'How do I insert a DXF block into my drawing?',
    'In AutoCAD or most CAD programs, use INSERT and browse to the downloaded DXF; the insertion point is the block’s base point. In the [CADCraft online editor](/online), open the block, copy it, and paste it into your drawing. See the [blocks tutorial](/tutorials/blocks) for more.',
  ],
];

export const blockCategories: BlockCategory[] = [
  {
    slug: 'doors-windows',
    name: 'Doors & windows',
    title: 'Free Door & Window CAD Blocks (DXF) — Plan View',
    description:
      'Free door and window CAD blocks in plan view: single, double, sliding, pocket and bi-fold doors and windows, drawn at full size in mm. Download DXF or edit online.',
    h1: 'Door and window CAD blocks',
    intro:
      'Plan-view doors and windows drawn in a 200 mm wall at full size. Each door has its swing or sliding direction; the base point is the hinge side or the left jamb.',
    blocks: doorsWindows,
    faq: [
      [
        'Where is the base point of the door blocks?',
        'Swing doors use the hinge-side jamb at the wall face, so you can snap the block straight onto an opening. Windows and sliding doors use the left jamb. Mirror the block to change the swing direction.',
      ],
      [
        'My walls are not 200 mm thick. Can I still use them?',
        'Yes. Stretch the jamb lines to your wall thickness, or explode the block and move the wall-face lines. The door leaf and swing arc do not depend on the wall.',
      ],
      ...shared,
    ],
  },
  {
    slug: 'furniture',
    name: 'Furniture',
    title: 'Free Furniture CAD Blocks (DXF) — Beds, Sofas, Tables',
    description:
      'Free furniture CAD blocks in plan view: beds, sofas, armchairs, dining tables, desks and wardrobes at standard sizes in mm. Download DXF or open in the online editor.',
    h1: 'Furniture CAD blocks',
    intro:
      'Plan-view furniture at common real-world sizes for floor plans and space planning. Each block is drawn from its lower-left corner, so it snaps neatly against walls.',
    blocks: furniture,
    faq: [
      [
        'Are the furniture sizes standard?',
        'They follow common European sizes: beds 900, 1400, 1600 and 1800 mm wide by 2000 mm long, sofas 900 mm deep and dining tables with about 600 mm of table edge per seat. Check the manufacturer’s size before using a block for a real order.',
      ],
      ...shared,
    ],
  },
  {
    slug: 'bathroom',
    name: 'Bathroom & kitchen',
    title: 'Free Bathroom CAD Blocks (DXF) — Toilets, Baths, Showers',
    description:
      'Free bathroom CAD blocks in plan view: toilets, basins, vanities, bathtubs, showers and a kitchen sink at standard sizes in mm. Download DXF or edit online.',
    h1: 'Bathroom CAD blocks',
    intro:
      'Plan-view sanitary fittings at standard sizes. Wall-mounted fittings are drawn with the wall side at the top, so rotate them to suit the wall they sit on.',
    blocks: bathroom,
    faq: [
      [
        'How much space should I leave around a toilet or basin?',
        'A common rule is at least 400 mm from the toilet centreline to a side wall and about 600 mm of free space in front of toilets and basins. Local building codes take priority; check them for accessible bathrooms.',
      ],
      ...shared,
    ],
  },
];

export function blockCategory(slug: string) {
  return blockCategories.find((c) => c.slug === slug);
}

export function findBlock(slug: string) {
  for (const category of blockCategories) {
    const block = category.blocks.find((b) => b.slug === slug);
    if (block) return { category, block };
  }
}

/** Every block of a category laid out in rows, each labelled with its name. */
export function categorySheet(category: BlockCategory): Drawing {
  const gap = 900;
  const perRow = 4;
  const label = 160;
  const fitted = category.blocks.map((b) => b.draw().fitted(0));
  const cell = Math.max(
    ...fitted.map(({ bounds: [l, b, r, t] }) => Math.max(r - l, t - b))
  );
  const sheet = new Drawing([0, 0, 0, 0]);
  let maxY = 0;
  fitted.forEach((drawing, i) => {
    const col = i % perRow;
    const row = Math.floor(i / perRow);
    const [l, b] = drawing.bounds;
    const dx = col * (cell + gap) - l;
    const dy = -row * (cell + gap + label * 3) - b;
    for (const e of drawing.entities) {
      const moved = { ...e, x: e.x + dx, y: e.y + dy };
      if (e.kind === 'LINE')
        Object.assign(moved, { x2: e.x2 + dx, y2: e.y2 + dy });
      sheet.entities.push(moved as (typeof sheet.entities)[number]);
    }
    sheet.text(
      col * (cell + gap),
      -row * (cell + gap + label * 3) - label * 2,
      label,
      category.blocks[i].name
    );
    maxY = Math.max(maxY, cell);
  });
  const rows = Math.ceil(fitted.length / perRow);
  const width = perRow * (cell + gap);
  const bottom = -(rows - 1) * (cell + gap + label * 3) - label * 3;
  const pad = cell * 0.3;
  const out = new Drawing([-pad, bottom - pad, width + pad, maxY + pad]);
  out.entities = sheet.entities;
  return out;
}

/** Gallery/handoff id of a block, kept apart from template ids in analytics. */
export const blockId = (slug: string) => `block:${slug}`;

/** A fresh DXF copy of a block, named uniquely like template copies. */
export async function blockCopy(slug: string) {
  const found = findBlock(slug);
  if (!found) throw new Error(`Unknown block ${slug}`);
  const { toDxf } = await import('@/lib/drawing-templates/dxf');
  // The editor identifies open tabs by file name; never reuse one.
  const suffix = crypto.randomUUID().slice(0, 8);
  return new File(
    [toDxf(found.block.draw().fitted())],
    `${slug}-${suffix}.dxf`,
    {
      type: 'application/dxf',
    }
  );
}

/** Millimetres per drawing unit for the DXF $INSUNITS codes we convert. */
const MM_PER_UNIT: Record<number, number> = {
  1: 25.4, // inches
  2: 304.8, // feet
  4: 1, // millimetres
  5: 10, // centimetres
  6: 1000, // metres
};

/**
 * A block for pasting into an open drawing: `build(units)` returns its DXF
 * and tight extents in that drawing's $INSUNITS. Unitless or unknown units
 * are treated as millimetres, the most common choice for plans.
 */
export async function blockInsert(slug: string) {
  const found = findBlock(slug);
  if (!found) throw new Error(`Unknown block ${slug}`);
  const { toDxf } = await import('@/lib/drawing-templates/dxf');
  const { Drawing } = await import('@/lib/drawing-templates/geometry');
  const mm = found.block.draw().fitted(0);
  const build = (units: number) => {
    const known = units in MM_PER_UNIT;
    const s = 1 / (MM_PER_UNIT[units] ?? 1);
    const [l, b, r, t] = mm.bounds;
    const out = new Drawing([l * s, b * s, r * s, t * s]);
    out.entities = mm.entities.map((e) => {
      const base = { ...e, x: e.x * s, y: e.y * s };
      if (e.kind === 'LINE') return { ...base, x2: e.x2 * s, y2: e.y2 * s };
      if (e.kind === 'TEXT') return { ...base, height: e.height * s };
      return { ...base, r: (e as { r: number }).r * s } as typeof e;
    }) as typeof mm.entities;
    return { dxf: toDxf(out, known ? units : 4), bounds: out.bounds };
  };
  return { name: found.block.name, build };
}

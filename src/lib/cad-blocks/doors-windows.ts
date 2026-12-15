import { Block } from './draw';
import type { CadBlock } from './types';

const WALL = 200; // Wall thickness the openings are drawn in.

/** Jambs of a wall opening, `w` wide, with the wall running along X. */
function jambs(b: Block, w: number) {
  b.path('Outline', -150, 0, 0, 0, 0, WALL, -150, WALL);
  b.path('Outline', w + 150, 0, w, 0, w, WALL, w + 150, WALL);
}

/** Single swing door: hinge at the origin, leaf open at 90°. */
function swingDoor(w: number) {
  const b = new Block();
  jambs(b, w);
  b.rect('Outline', 0, WALL, 40, w);
  b.arc('Detail', 0, WALL, w, 0, 90);
  return b;
}

function doubleDoor(w: number) {
  const b = new Block();
  const leaf = w / 2;
  jambs(b, w);
  b.rect('Outline', 0, WALL, 40, leaf);
  b.rect('Outline', w - 40, WALL, 40, leaf);
  b.arc('Detail', 0, WALL, leaf, 0, 90);
  b.arc('Detail', w, WALL, leaf, 90, 180);
  return b;
}

/** Double door with one wide leaf and one narrow leaf (`main` wide). */
function unequalDoor(w: number, main: number) {
  const b = new Block();
  const side = w - main;
  jambs(b, w);
  b.rect('Outline', 0, WALL, 40, main);
  b.rect('Outline', w - 40, WALL, 40, side);
  b.arc('Detail', 0, WALL, main, 0, 90);
  b.arc('Detail', w, WALL, side, 90, 180);
  return b;
}

function slidingDoor(w: number) {
  const b = new Block();
  jambs(b, w);
  const panel = w / 2 + 50;
  b.rect('Outline', 0, WALL / 2 - 40, panel, 30);
  b.rect('Outline', w - panel, WALL / 2 + 10, panel, 30);
  // Direction arrows.
  for (const [x, dir] of [
    [w * 0.3, 1],
    [w * 0.7, -1],
  ] as const) {
    const y = dir > 0 ? WALL / 2 - 90 : WALL / 2 + 90;
    b.path('Detail', x - 120 * dir, y, x + 120 * dir, y);
    b.path(
      'Detail',
      x + 70 * dir,
      y - 35,
      x + 120 * dir,
      y,
      x + 70 * dir,
      y + 35
    );
  }
  return b;
}

function pocketDoor(w: number) {
  const b = new Block();
  // Pocket housing on the left, opening on the right.
  b.path('Outline', -w - 150, 0, w + 150, 0);
  b.path('Outline', -w - 150, WALL, w + 150, WALL);
  b.path('Outline', -w - 150, 0, -w - 150, WALL);
  b.path('Outline', w, 0, w, WALL);
  b.path('Detail', -w, 40, 0, 40);
  b.path('Detail', -w, WALL - 40, 0, WALL - 40);
  b.rect('Outline', -w * 0.55, WALL / 2 - 15, w, 30);
  return b;
}

function bifoldDoor(w: number) {
  const b = new Block();
  jambs(b, w);
  const leaf = w / 4;
  // Two leaves per side, folded open at 60° from the wall.
  for (const [x, dir] of [
    [0, 1],
    [w, -1],
  ] as const) {
    b.path(
      'Outline',
      x,
      WALL,
      x + dir * leaf * 0.5,
      WALL + leaf * Math.sin(Math.PI / 3),
      x + dir * leaf,
      WALL
    );
  }
  b.path('Detail', 0, WALL, w, WALL);
  return b;
}

function garageDoor(w: number) {
  const b = new Block();
  jambs(b, w);
  // Sectional door panel, shown closed in the inner face of the wall.
  b.rect('Outline', 0, WALL - 60, w, 50);
  b.path('Detail', 0, 0, w, 0);
  return b;
}

function casementWindow(w: number, leaves: number) {
  const b = new Block();
  jambs(b, w);
  b.path('Outline', 0, 0, w, 0);
  b.path('Outline', 0, WALL, w, WALL);
  b.path('Detail', 0, WALL / 2 - 20, w, WALL / 2 - 20);
  b.path('Detail', 0, WALL / 2 + 20, w, WALL / 2 + 20);
  for (let i = 1; i < leaves; i++)
    b.path('Outline', (w / leaves) * i, 0, (w / leaves) * i, WALL);
  // Sill projection.
  b.path('Detail', -50, 0, -50, -60, w + 50, -60, w + 50, 0);
  return b;
}

function slidingWindow(w: number) {
  const b = new Block();
  jambs(b, w);
  b.path('Outline', 0, 0, w, 0);
  b.path('Outline', 0, WALL, w, WALL);
  b.rect('Detail', 0, WALL / 2 - 45, w / 2 + 40, 30);
  b.rect('Detail', w / 2 - 40, WALL / 2 + 15, w / 2 + 40, 30);
  b.path('Detail', -50, 0, -50, -60, w + 50, -60, w + 50, 0);
  return b;
}

export const doorsWindows: CadBlock[] = [
  {
    slug: 'door-700',
    name: 'Single door 700 mm',
    size: '700 mm clear width',
    use: 'Bathrooms, closets and other narrow internal openings.',
    draw: () => swingDoor(700),
  },
  {
    slug: 'door-800',
    name: 'Single door 800 mm',
    size: '800 mm clear width',
    use: 'Standard internal door for bedrooms and offices.',
    draw: () => swingDoor(800),
  },
  {
    slug: 'door-900',
    name: 'Single door 900 mm',
    size: '900 mm clear width',
    use: 'Entrance doors and accessible internal doors.',
    draw: () => swingDoor(900),
  },
  {
    slug: 'door-1000',
    name: 'Single door 1000 mm',
    size: '1000 mm clear width',
    use: 'Wheelchair-accessible doors and wide entrances.',
    draw: () => swingDoor(1000),
  },
  {
    slug: 'unequal-double-door-1200',
    name: 'Unequal double door 1200 mm',
    size: '800 + 400 mm leaves',
    use: 'Entrances that open one leaf daily and both for moving furniture.',
    draw: () => unequalDoor(1200, 800),
  },
  {
    slug: 'double-door-1600',
    name: 'Double door 1600 mm',
    size: '2 × 800 mm leaves',
    use: 'Living-room, meeting-room and main entrance openings.',
    draw: () => doubleDoor(1600),
  },
  {
    slug: 'sliding-door-1800',
    name: 'Sliding patio door 1800 mm',
    size: '1800 mm opening, two panels',
    use: 'Patio and balcony doors where a swing would block the room.',
    draw: () => slidingDoor(1800),
  },
  {
    slug: 'pocket-door-800',
    name: 'Pocket door 800 mm',
    size: '800 mm leaf in a wall pocket',
    use: 'Small rooms where there is no space for a door swing.',
    draw: () => pocketDoor(800),
  },
  {
    slug: 'bifold-door-1200',
    name: 'Bi-fold door 1200 mm',
    size: '1200 mm, four leaves',
    use: 'Wardrobes, laundries and storage openings.',
    draw: () => bifoldDoor(1200),
  },
  {
    slug: 'garage-door-2400',
    name: 'Garage door 2400 mm',
    size: '2400 mm opening, overhead',
    use: 'Single-car sectional or up-and-over garage doors.',
    draw: () => garageDoor(2400),
  },
  {
    slug: 'window-600',
    name: 'Window 600 mm',
    size: '600 mm, single leaf, 200 mm wall',
    use: 'Toilets, stairs and storage rooms.',
    draw: () => casementWindow(600, 1),
  },
  {
    slug: 'window-900',
    name: 'Window 900 mm',
    size: '900 mm, single leaf, 200 mm wall',
    use: 'Bathroom, kitchen and small bedroom windows.',
    draw: () => casementWindow(900, 1),
  },
  {
    slug: 'window-1200',
    name: 'Window 1200 mm',
    size: '1200 mm, two leaves, 200 mm wall',
    use: 'Typical bedroom window.',
    draw: () => casementWindow(1200, 2),
  },
  {
    slug: 'window-1800',
    name: 'Window 1800 mm',
    size: '1800 mm, three leaves, 200 mm wall',
    use: 'Living rooms and wide façades.',
    draw: () => casementWindow(1800, 3),
  },
  {
    slug: 'window-2400',
    name: 'Window 2400 mm',
    size: '2400 mm, four leaves, 200 mm wall',
    use: 'Large living rooms and open-plan spaces.',
    draw: () => casementWindow(2400, 4),
  },
  {
    slug: 'sliding-window-1500',
    name: 'Sliding window 1500 mm',
    size: '1500 mm, two sashes',
    use: 'Kitchens and rooms with furniture in front of the window.',
    draw: () => slidingWindow(1500),
  },
];

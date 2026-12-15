import { Block } from './draw';
import type { CadBlock } from './types';

/** Bed with headboard at the top (+Y), pillows and a folded sheet. */
function bed(w: number, l = 2000) {
  const b = new Block();
  b.rect('Outline', 0, 0, w, l);
  b.rect('Outline', 0, l - 60, w, 60);
  const pillows = w >= 1300 ? 2 : 1;
  const gap = 80;
  const pw = (w - gap * (pillows + 1)) / pillows;
  for (let i = 0; i < pillows; i++)
    b.round('Detail', gap + i * (pw + gap), l - 460, pw, 340, 70);
  // Folded sheet.
  b.path('Detail', 0, l - 700, w, l - 700);
  b.path('Detail', 0, l - 780, w, l - 780);
  b.path('Detail', w * 0.65, 0, w, l * 0.35);
  return b;
}

function sofa(seats: number, seat = 650) {
  const b = new Block();
  const arm = 180,
    back = 200,
    depth = 900;
  const w = seats * seat + 2 * arm;
  b.round('Outline', 0, 0, w, depth, 60);
  b.round('Detail', arm, depth - back, w - 2 * arm, back - 30, 40);
  b.round('Detail', 30, 30, arm - 50, depth - 60, 50);
  b.round('Detail', w - arm + 20, 30, arm - 50, depth - 60, 50);
  for (let i = 0; i < seats; i++)
    b.round(
      'Detail',
      arm + i * seat + 10,
      40,
      seat - 20,
      depth - back - 60,
      50
    );
  return b;
}

function cornerSofa() {
  const b = new Block();
  const depth = 900;
  b.path(
    'Outline',
    0,
    0,
    2600,
    0,
    2600,
    depth,
    depth,
    depth,
    depth,
    1700,
    0,
    1700,
    0,
    0
  );
  b.path('Detail', 0, 1700 - 200, 200, 1700 - 200, 200, 0);
  b.path('Detail', 200, depth - 200, 2600 - 180, depth - 200, 2600 - 180, 0);
  b.path('Detail', 200, depth - 200, depth, depth - 200, depth, 1700);
  b.round('Detail', 2600 - 160, 30, 130, depth - 60, 40);
  for (const x of [1000, 1650]) b.path('Detail', x, 40, x, depth - 210);
  b.path('Detail', 210, 1100, depth - 10, 1100);
  return b;
}

function armchair() {
  const b = new Block();
  b.round('Outline', 0, 0, 850, 850, 80);
  b.round('Detail', 160, 640, 530, 180, 40);
  b.round('Detail', 30, 30, 120, 790, 50);
  b.round('Detail', 700, 30, 120, 790, 50);
  b.round('Detail', 170, 40, 510, 580, 60);
  return b;
}

/** Chair seen from above with the backrest at the top. */
function chair(b: Block, x: number, y: number, angle = 0) {
  const pts: number[][] = [];
  const rot = (px: number, py: number) => {
    const a = (angle * Math.PI) / 180;
    return [
      x + px * Math.cos(a) - py * Math.sin(a),
      y + px * Math.sin(a) + py * Math.cos(a),
    ];
  };
  for (const [px, py] of [
    [-225, -225],
    [225, -225],
    [225, 225],
    [-225, 225],
    [-225, -225],
  ])
    pts.push(rot(px, py));
  b.path('Detail', ...pts.flat());
  const backA = rot(-225, 175),
    backB = rot(225, 175);
  b.path('Detail', ...backA, ...backB);
}

function diningTable(w: number, d: number, perSide: number) {
  const b = new Block();
  for (let i = 0; i < perSide; i++) {
    const x = (w / perSide) * (i + 0.5);
    chair(b, x, -180, 180);
    chair(b, x, d + 180, 0);
  }
  b.rect('Outline', 0, 0, w, d);
  return b;
}

function roundTable(diameter: number, seats: number) {
  const b = new Block();
  const r = diameter / 2;
  for (let i = 0; i < seats; i++) {
    const angle = (360 / seats) * i;
    const a = (angle * Math.PI) / 180;
    chair(b, (r + 160) * Math.cos(a), (r + 160) * Math.sin(a), angle - 90);
  }
  b.circle('Outline', 0, 0, r);
  return b;
}

function desk() {
  const b = new Block();
  b.rect('Outline', 0, 0, 1400, 700);
  b.rect('Detail', 1000, 20, 380, 660);
  b.rect('Detail', 450, 480, 500, 140);
  chair(b, 500, -200, 180);
  return b;
}

function wardrobe(w: number) {
  const b = new Block();
  b.rect('Outline', 0, 0, w, 600);
  b.path('Detail', 0, 60, w, 60);
  b.path('Detail', 40, 330, w - 40, 330);
  for (let x = 120; x < w - 80; x += 90) b.path('Detail', x, 230, x - 30, 430);
  for (let i = 1; i < w / 600; i++) b.path('Detail', i * 600, 0, i * 600, 60);
  return b;
}

function coffeeTable() {
  const b = new Block();
  b.round('Outline', 0, 0, 1200, 600, 40);
  b.round('Detail', 60, 60, 1080, 480, 20);
  return b;
}

function tvUnit() {
  const b = new Block();
  b.rect('Outline', 0, 0, 1800, 450);
  for (const x of [600, 1200]) b.path('Detail', x, 0, x, 450);
  b.rect('Detail', 450, 300, 900, 60);
  return b;
}

function bookshelf() {
  const b = new Block();
  b.rect('Outline', 0, 0, 900, 300);
  b.path('Detail', 0, 0, 900, 300);
  b.path('Detail', 0, 300, 900, 0);
  return b;
}

export const furniture: CadBlock[] = [
  {
    slug: 'single-bed',
    name: 'Single bed 900 × 2000',
    size: '900 × 2000 mm',
    use: 'Children’s rooms, guest rooms and dormitories.',
    draw: () => bed(900),
  },
  {
    slug: 'double-bed',
    name: 'Double bed 1400 × 2000',
    size: '1400 × 2000 mm',
    use: 'Standard double for smaller bedrooms.',
    draw: () => bed(1400),
  },
  {
    slug: 'queen-bed',
    name: 'Queen bed 1600 × 2000',
    size: '1600 × 2000 mm',
    use: 'Main bedrooms.',
    draw: () => bed(1600),
  },
  {
    slug: 'king-bed',
    name: 'King bed 1800 × 2000',
    size: '1800 × 2000 mm',
    use: 'Large main bedrooms and hotel rooms.',
    draw: () => bed(1800),
  },
  {
    slug: 'sofa-2-seat',
    name: 'Two-seat sofa',
    size: '1660 × 900 mm',
    use: 'Small living rooms, offices and waiting areas.',
    draw: () => sofa(2),
  },
  {
    slug: 'sofa-3-seat',
    name: 'Three-seat sofa',
    size: '2310 × 900 mm',
    use: 'Typical living-room sofa.',
    draw: () => sofa(3),
  },
  {
    slug: 'corner-sofa',
    name: 'L-shaped corner sofa',
    size: '2600 × 1700 mm',
    use: 'Living rooms with a corner seating layout.',
    draw: cornerSofa,
  },
  {
    slug: 'armchair',
    name: 'Armchair',
    size: '850 × 850 mm',
    use: 'Living rooms, lounges and reading corners.',
    draw: armchair,
  },
  {
    slug: 'dining-table-4',
    name: 'Dining table for 4',
    size: '1200 × 800 mm table',
    use: 'Kitchens and small dining rooms.',
    draw: () => diningTable(1200, 800, 2),
  },
  {
    slug: 'dining-table-6',
    name: 'Dining table for 6',
    size: '1800 × 900 mm table',
    use: 'Dining rooms.',
    draw: () => diningTable(1800, 900, 3),
  },
  {
    slug: 'round-table-4',
    name: 'Round table for 4',
    size: 'Ø 1000 mm',
    use: 'Cafés, breakfast corners and meeting rooms.',
    draw: () => roundTable(1000, 4),
  },
  {
    slug: 'office-desk',
    name: 'Office desk with chair',
    size: '1400 × 700 mm desk',
    use: 'Home offices and open-plan office layouts.',
    draw: desk,
  },
  {
    slug: 'wardrobe-1800',
    name: 'Wardrobe 1800 mm',
    size: '1800 × 600 mm',
    use: 'Bedrooms; shows the hanging rail.',
    draw: () => wardrobe(1800),
  },
  {
    slug: 'coffee-table',
    name: 'Coffee table',
    size: '1200 × 600 mm',
    use: 'In front of a sofa in living-room layouts.',
    draw: coffeeTable,
  },
  {
    slug: 'tv-unit',
    name: 'TV unit',
    size: '1800 × 450 mm',
    use: 'Living rooms and bedrooms.',
    draw: tvUnit,
  },
  {
    slug: 'bookshelf',
    name: 'Bookshelf',
    size: '900 × 300 mm',
    use: 'Studies, offices and living rooms.',
    draw: bookshelf,
  },
];

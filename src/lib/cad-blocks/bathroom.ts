import { Block } from './draw';
import type { CadBlock } from './types';

/** Toilet against the wall at the top (+Y): cistern, seat and bowl. */
function toilet(wallHung = false) {
  const b = new Block();
  const cistern = wallHung ? 0 : 180;
  if (!wallHung) b.round('Outline', 0, 520, 380, cistern, 30);
  else b.rect('Detail', 20, 640, 340, 60);
  b.round('Outline', 15, 0, 350, 560, 175);
  b.round('Detail', 65, 60, 250, 400, 125);
  return b;
}

function bidet() {
  const b = new Block();
  b.round('Outline', 15, 0, 350, 560, 175);
  b.round('Detail', 65, 60, 250, 400, 125);
  b.circle('Detail', 190, 470, 25);
  return b;
}

function urinal() {
  const b = new Block();
  b.path('Outline', 0, 350, 0, 160);
  b.path('Outline', 360, 350, 360, 160);
  b.arc('Outline', 180, 160, 180, 180, 360);
  b.round('Detail', 50, 60, 260, 220, 110);
  b.path('Outline', -40, 350, 400, 350);
  return b;
}

function basin(w = 600, d = 450) {
  const b = new Block();
  b.round('Outline', 0, 0, w, d, 40);
  b.round('Detail', 70, 50, w - 140, d - 150, (d - 150) / 2);
  b.circle('Detail', w / 2, d - 55, 18);
  return b;
}

function doubleVanity() {
  const b = new Block();
  b.rect('Outline', 0, 0, 1200, 550);
  for (const x of [80, 680]) {
    b.round('Detail', x, 60, 440, 330, 165);
    b.circle('Detail', x + 220, 470, 18);
  }
  return b;
}

function bathtub(w: number, d = 750) {
  const b = new Block();
  b.rect('Outline', 0, 0, w, d);
  b.round('Detail', 70, 70, w - 140, d - 140, (d - 140) / 2);
  b.circle('Detail', w - 180, d / 2, 25);
  return b;
}

function cornerBath() {
  const b = new Block();
  const s = 1400;
  b.path('Outline', 0, 0, s, 0, s, s, 0, s, 0, 0);
  b.arc('Detail', s, s, s - 120, 180, 270);
  b.path('Detail', 120, s, s, s);
  b.path('Detail', s, 120, s, s);
  b.circle('Detail', s - 260, s - 260, 25);
  return b;
}

function shower(w: number, d: number) {
  const b = new Block();
  b.rect('Outline', 0, 0, w, d);
  b.rect('Detail', 50, 50, w - 100, d - 100);
  b.path('Detail', 50, 50, w - 50, d - 50);
  b.path('Detail', 50, d - 50, w - 50, 50);
  b.circle('Detail', w / 2, d / 2, 45);
  return b;
}

function walkInShower() {
  const b = shower(1400, 900);
  // Fixed glass panel along the open side.
  b.rect('Outline', 0, -30, 900, 30);
  return b;
}

/** Quadrant shower: two sides along the walls, a curved glass front. */
function quadrantShower() {
  const b = new Block();
  const s = 900,
    r = 550;
  b.path('Outline', s, s, 0, s, 0, 0, s - r, 0);
  b.arc('Outline', s - r, r, r, 270, 360);
  b.path('Outline', s, r, s, s);
  b.arc('Detail', s - r, r, r - 50, 270, 360);
  b.circle('Detail', 350, 550, 45);
  return b;
}

function singleSinkDrainer() {
  const b = new Block();
  b.rect('Outline', 0, 0, 1000, 500);
  b.round('Detail', 60, 60, 440, 360, 40);
  b.circle('Detail', 280, 240, 25);
  // Ribbed drainer.
  for (let y = 110; y <= 390; y += 70) b.path('Detail', 580, y, 930, y);
  b.circle('Detail', 520, 460, 20);
  return b;
}

function kitchenSink() {
  const b = new Block();
  b.rect('Outline', 0, 0, 1000, 500);
  b.round('Detail', 60, 60, 420, 360, 40);
  b.round('Detail', 540, 60, 400, 360, 40);
  b.circle('Detail', 270, 240, 25);
  b.circle('Detail', 740, 240, 25);
  b.circle('Detail', 500, 460, 20);
  return b;
}

export const bathroom: CadBlock[] = [
  {
    slug: 'toilet',
    name: 'Toilet with cistern',
    size: '380 × 700 mm',
    use: 'Floor-standing close-coupled WC.',
    draw: () => toilet(),
  },
  {
    slug: 'wall-hung-toilet',
    name: 'Wall-hung toilet',
    size: '380 × 560 mm',
    use: 'Concealed-cistern WC for compact bathrooms.',
    draw: () => toilet(true),
  },
  {
    slug: 'bidet',
    name: 'Bidet',
    size: '380 × 560 mm',
    use: 'Placed beside the toilet in European bathrooms.',
    draw: bidet,
  },
  {
    slug: 'urinal',
    name: 'Urinal',
    size: '360 × 350 mm',
    use: 'Public and office washrooms.',
    draw: urinal,
  },
  {
    slug: 'washbasin',
    name: 'Washbasin',
    size: '600 × 450 mm',
    use: 'Standard bathroom sink.',
    draw: () => basin(),
  },
  {
    slug: 'small-washbasin',
    name: 'Hand-rinse basin',
    size: '450 × 350 mm',
    use: 'Cloakrooms and guest WCs.',
    draw: () => basin(450, 350),
  },
  {
    slug: 'double-vanity',
    name: 'Double vanity',
    size: '1200 × 550 mm',
    use: 'Main bathrooms with two sinks.',
    draw: doubleVanity,
  },
  {
    slug: 'bathtub-1700',
    name: 'Bathtub 1700 mm',
    size: '1700 × 750 mm',
    use: 'Standard built-in bath.',
    draw: () => bathtub(1700),
  },
  {
    slug: 'bathtub-1500',
    name: 'Bathtub 1500 mm',
    size: '1500 × 700 mm',
    use: 'Short bath for small bathrooms.',
    draw: () => bathtub(1500, 700),
  },
  {
    slug: 'corner-bath',
    name: 'Corner bath',
    size: '1400 × 1400 mm',
    use: 'Bathrooms with a free corner.',
    draw: cornerBath,
  },
  {
    slug: 'shower-900',
    name: 'Shower tray 900 × 900',
    size: '900 × 900 mm',
    use: 'Square shower in compact bathrooms.',
    draw: () => shower(900, 900),
  },
  {
    slug: 'shower-1200',
    name: 'Shower tray 1200 × 900',
    size: '1200 × 900 mm',
    use: 'Rectangular shower enclosure.',
    draw: () => shower(1200, 900),
  },
  {
    slug: 'walk-in-shower',
    name: 'Walk-in shower',
    size: '1400 × 900 mm',
    use: 'Level-access shower with a fixed glass panel.',
    draw: walkInShower,
  },
  {
    slug: 'quadrant-shower-900',
    name: 'Quadrant shower 900 × 900',
    size: '900 × 900 mm',
    use: 'Corner shower with a curved front that saves floor space.',
    draw: quadrantShower,
  },
  {
    slug: 'kitchen-sink-drainer',
    name: 'Kitchen sink with drainer',
    size: '1000 × 500 mm',
    use: 'Single-bowl sink with a drainer for smaller kitchens.',
    draw: singleSinkDrainer,
  },
  {
    slug: 'kitchen-sink',
    name: 'Double kitchen sink',
    size: '1000 × 500 mm',
    use: 'Kitchen worktops.',
    draw: kitchenSink,
  },
];

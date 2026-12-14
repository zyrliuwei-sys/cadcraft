import { Drawing, polar } from './geometry';

function centerMark(d: Drawing, x: number, y: number, size: number) {
  d.path('Center', x - size, y, x + size, y);
  d.path('Center', x, y - size, x, y + size);
}

export function plate() {
  const d = new Drawing([-22, -20, 173, 103]);
  // Symmetric mounting plate with four counterbores and two slots.
  d.path(
    'Outline',
    0,
    8,
    8,
    0,
    152,
    0,
    160,
    8,
    160,
    82,
    152,
    90,
    8,
    90,
    0,
    82,
    0,
    8
  );
  d.path(
    'Detail',
    5,
    10,
    10,
    5,
    150,
    5,
    155,
    10,
    155,
    80,
    150,
    85,
    10,
    85,
    5,
    80,
    5,
    10
  );
  for (const x of [18, 142])
    for (const y of [18, 72]) {
      d.circle('Outline', x, y, 5);
      d.circle('Detail', x, y, 9);
      centerMark(d, x, y, 12);
    }
  for (const x of [40, 120]) {
    d.path('Outline', x - 6, 32, x - 6, 58);
    d.path('Outline', x + 6, 32, x + 6, 58);
    d.arc('Outline', x, 32, 6, 180, 360);
    d.arc('Outline', x, 58, 6, 0, 180);
    d.path('Center', x, 22, x, 68);
  }
  for (const r of [18, 24, 28])
    d.circle(r === 24 ? 'Detail' : 'Outline', 80, 45, r);
  d.path('Center', -4, 45, 164, 45);
  d.path('Center', 80, -4, 80, 94);
  d.dimension(0, 160, 0, -13, 4);
  d.dimension(0, 90, 0, -13, 4, true);
  d.dimension(18, 142, 90, 7, 3);
  d.path('Dimensions', 22, 15, 29, 10, 50, 10);
  d.text(30, 12, 3, '4 x D10', 0, 'Dimensions');
  d.path('Dimensions', 92.728, 57.728, 103, 68, 116, 68);
  d.text(103, 70, 3, 'D36', 0, 'Dimensions');
  return d;
}

export function flange() {
  const d = new Drawing([-164, -110, 171, 110]);
  // Front view. Eight equally spaced 14 mm holes on a 140 mm pitch circle.
  const cx = -40;
  for (const r of [35, 50, 54, 86, 90])
    d.circle(r === 54 || r === 86 ? 'Detail' : 'Outline', cx, 0, r);
  for (let a = 0; a < 360; a += 45) {
    const [x, y] = polar(cx, 0, 70, a);
    d.circle('Outline', x, y, 7);
    d.circle('Detail', x, y, 10);
    centerMark(d, x, y, 13);
    d.arc('Center', cx, 0, 70, a + 10, a + 35);
  }
  d.path('Center', cx - 100, 0, cx + 100, 0);
  d.path('Center', cx, -100, cx, 100);
  d.dimension(-90, 90, cx - 90, -19, 6, true);
  d.path('Dimensions', 15, 54, 49, 88, 96, 88);
  d.text(41, 93, 6, '8 x D14', 0, 'Dimensions');
  d.path('Dimensions', ...polar(cx, 0, 35, -22.5), 54, -39, 83, -39);
  d.text(57, -35, 6, 'D70', 0, 'Dimensions');
  // Matching axial profile including hub, bore and through holes.
  d.path(
    'Outline',
    105,
    -90,
    125,
    -90,
    125,
    90,
    105,
    90,
    105,
    50,
    91,
    50,
    91,
    -50,
    105,
    -50,
    105,
    -90
  );
  for (const y of [-77, -63, -35, 35, 63, 77]) {
    for (let x = Math.abs(y) === 35 ? 91 : 105; x < 125; x += 8)
      d.path('Detail', x, y, Math.min(x + 5, 125), y);
  }
  d.path('Center', 83, 0, 139, 0);
  d.dimension(105, 125, -90, -12, 5);
  d.dimension(-50, 50, 125, 20, 6, true);
  return d;
}

export function sheet(size: 'A3' | 'A4') {
  const [w, h] = size === 'A3' ? [420, 297] : [297, 210];
  const d = new Drawing([0, 0, w, h]);
  d.rect('Detail', 0, 0, w, h);
  d.rect('Outline', 20, 10, w - 30, h - 20);
  for (const y of [0, h - 10]) {
    for (let i = 1; i < 8; i++) {
      const x = 20 + ((w - 30) * i) / 8;
      d.path('Detail', x, y, x, y + 10);
    }
    for (let i = 0; i < 8; i++)
      d.text(18 + ((w - 30) * (i + 0.5)) / 8, y + 3, 3.5, String(i + 1));
  }
  for (let i = 0; i < 6; i++) {
    const y = 10 + ((h - 20) * (i + 0.5)) / 6;
    for (const x of [12, w - 7]) d.text(x, y - 2, 3.5, 'ABCDEF'[5 - i]);
    if (i !== 0) {
      const y0 = 10 + ((h - 20) * i) / 6;
      d.path('Detail', 10, y0, 20, y0);
      d.path('Detail', w - 10, y0, w, y0);
    }
  }
  // 180 mm title block with empty fields for the drawing number, date and revision.
  const x = w - 190;
  d.path('Outline', x, 10, x, 65, w - 10, 65);
  for (const y of [23, 36, 49]) d.path('Detail', x, y, x + 65, y);
  d.path('Outline', x + 65, 10, x + 65, 65);
  d.path('Outline', x + 65, 29, w - 10, 29);
  for (const dx of [126, 151]) d.path('Detail', x + dx, 10, x + dx, 29);
  for (const [i, label] of ['DATE', 'CHECK', 'DRAWN', 'PROJECT'].entries())
    d.text(x + 2, 18 + i * 13, 2.5, label);
  d.text(x + 68, 59, 3, 'TITLE');
  d.text(x + 68, 24, 2.5, 'NO.');
  d.text(x + 128, 24, 2.5, 'REV.');
  d.text(x + 154, 24, 2.5, 'FORMAT');
  d.text(x + 155, 13, 7, size, 0, 'Dimensions');
  return d;
}

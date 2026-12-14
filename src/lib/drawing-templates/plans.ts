import { Drawing, polar } from './geometry';

function room(width: number, height: number, entry: number) {
  const d = new Drawing([-850, -710, width + 180, height + 160]);
  const wall = 'Outline';
  const t = 180;
  const door = 950;
  // The doorway breaks both faces of the exterior wall.
  d.path(
    wall,
    entry,
    t,
    entry,
    0,
    0,
    0,
    0,
    height,
    width,
    height,
    width,
    0,
    entry + door,
    0,
    entry + door,
    t
  );
  d.path(
    wall,
    entry,
    t,
    t,
    t,
    t,
    height - t,
    width - t,
    height - t,
    width - t,
    t,
    entry + door,
    t
  );
  d.path('Detail', entry, t, entry, t + door);
  d.arc('Detail', entry, t, door, 0, 90);
  d.dimension(0, width, 0, -510, 170);
  d.dimension(0, height, 0, -510, 170, true);
  return d;
}

function windowBay(d: Drawing, x: number, y: number, width: number) {
  d.rect('Detail', x, y + 45, width, 90);
  for (const end of [x, x + width / 2, x + width])
    d.path('Detail', end, y, end, y + 180);
}

function plant(d: Drawing, x: number, y: number) {
  d.circle('Detail', x, y, 175);
  for (let angle = 0; angle < 360; angle += 45) {
    d.path(
      'Center',
      x,
      y,
      ...polar(x, y, 160, angle - 18),
      ...polar(x, y, 295, angle),
      ...polar(x, y, 160, angle + 18),
      x,
      y
    );
  }
}

function table(d: Drawing, x: number, y: number, seats: number) {
  const length = seats * 700;
  d.rect('Outline', x, y, length, 950);
  d.rect('Detail', x + 60, y + 60, length - 120, 830);
  for (let i = 0; i < seats; i++) {
    const mid = x + 350 + i * 700;
    for (const side of [-1, 1]) {
      const edge = side < 0 ? y : y + 950;
      d.rect('Detail', mid - 220, edge + side * 30, 440, side * 370);
      d.path(
        'Outline',
        mid - 255,
        edge + side * 290,
        mid - 255,
        edge + side * 465,
        mid + 255,
        edge + side * 465,
        mid + 255,
        edge + side * 290
      );
    }
  }
}

function sofa(d: Drawing, x: number, y: number, seats: number) {
  const width = 720 * seats + 280;
  d.rect('Outline', x, y, width, 900);
  d.rect('Detail', x + 35, y + 45, width - 70, 155);
  for (let i = 0; i < seats; i++)
    d.rect('Detail', x + 140 + i * 720, y + 235, 700, 630);
}

export function floorPlan() {
  const d = room(10000, 7200, 3800);
  for (const x of [600, 6600]) windowBay(d, x, 7020, 2350);
  windowBay(d, 780, 0, 2000);
  windowBay(d, 7000, 0, 2050);
  for (const [bottom, top] of [
    [180, 670],
    [1570, 4000],
    [4900, 7020],
  ]) {
    d.rect('Outline', 5800, bottom, 150, top - bottom);
  }
  for (const y of [670, 4000]) {
    d.path('Detail', 5950, y, 6850, y);
    d.arc('Detail', 5950, y, 900, 0, 90);
  }
  d.rect('Outline', 5950, 3400, 3870, 150);
  d.rect('Outline', 3510, 4620, 140, 2400);
  d.rect('Outline', 3650, 4620, 920, 140);
  d.rect('Outline', 5420, 4620, 380, 140);
  d.path('Detail', 5420, 4760, 5420, 5610);
  d.arc('Detail', 5420, 4760, 850, 90, 180);
  // Bath, sink and galley counter.
  d.rect('Detail', 3780, 6120, 1840, 760);
  d.rect('Detail', 3890, 6210, 1620, 580);
  d.circle('Detail', 5300, 6500, 65);
  d.rect('Detail', 3650, 4900, 530, 790);
  d.circle('Detail', 3920, 5280, 185);
  d.path('Detail', 180, 4290, 820, 4290, 820, 6350, 3510, 6350);
  d.rect('Detail', 1280, 6450, 970, 470);
  d.path('Detail', 1765, 6450, 1765, 6920);
  for (const x of [380, 650])
    for (const y of [4850, 5160]) d.circle('Detail', x, y, 108);
  for (const y of [180, 3950]) {
    d.rect('Detail', 7600, y + 590, 2200, 1670);
    d.path('Detail', 9230, y + 590, 9230, y + 2260);
    for (const dy of [700, 1500]) d.rect('Detail', 9340, y + dy, 360, 620);
    d.rect('Detail', 9250, y + 45, 550, 500);
    d.rect('Detail', 9250, y + 2300, 550, 500);
  }
  sofa(d, 760, 500, 3);
  d.rect('Detail', 1280, 1830, 1380, 630);
  table(d, 1510, 4090, 2);
  d.dimension(5950, 9820, 3550, 250, 115);
  d.dimension(180, 5800, 3350, -480, 135);
  return d;
}

export function furniture() {
  const d = room(8000, 5200, 4180);
  windowBay(d, 910, 5020, 2620);
  windowBay(d, 5120, 5020, 1960);
  d.rect('Detail', 560, 740, 3400, 2450);
  sofa(d, 820, 500, 3);
  d.rect('Outline', 580, 1480, 940, 1500);
  d.rect('Detail', 640, 1540, 195, 1380);
  for (const y of [1550, 2260]) d.rect('Detail', 870, y, 610, 680);
  d.circle('Outline', 2540, 2170, 525);
  d.circle('Detail', 2540, 2170, 460);
  d.circle('Detail', 2760, 2300, 120);
  d.rect('Detail', 2270, 1970, 235, 315);
  d.rect('Outline', 930, 4420, 2510, 535);
  d.rect('Detail', 1380, 4640, 1600, 120);
  for (const x of [1370, 3000]) d.path('Detail', x, 4420, x, 4580);
  table(d, 5120, 2380, 3);
  d.rect('Outline', 5490, 320, 2170, 530);
  for (const x of [6020, 6560, 7110]) d.path('Detail', x, 320, x, 850);
  plant(d, 565, 4490);
  plant(d, 7460, 4650);
  d.dimension(5120, 7220, 3795, 405, 140);
  d.dimension(1520, 2015, 2170, -455, 110);
  return d;
}

export function office() {
  const d = room(12400, 7900, 6450);
  for (const x of [720, 4070, 8550]) windowBay(d, x, 7720, 3030);
  windowBay(d, 1840, 0, 3000);
  d.rect('Outline', 7580, 3230, 140, 4490);
  d.rect('Outline', 7720, 3230, 470, 140);
  d.rect('Outline', 9140, 3230, 3080, 140);
  d.path('Detail', 8190, 3370, 8190, 4320);
  d.arc('Detail', 8190, 3370, 950, 0, 90);
  table(d, 8520, 5030, 4);
  d.rect('Detail', 12030, 4630, 120, 1700);
  plant(d, 11730, 7190);
  // Two banks of workstations, each with monitors, keyboards and chairs.
  for (const base of [1190, 4820]) {
    for (let i = 0; i < 3; i++) {
      const x = 1070 + i * 1750;
      d.rect('Outline', x, base, 1750, 1500);
      d.path('Detail', x, base + 750, x + 1750, base + 750);
      for (const sign of [-1, 1]) {
        const y = base + (sign === 1 ? 1500 : 0);
        d.rect('Detail', x + 530, y - sign * 610, 690, sign * 100);
        d.rect('Detail', x + 610, y - sign * 290, 530, sign * 190);
        d.circle('Detail', x + 875, y + sign * 325, 258);
        d.path(
          'Outline',
          x + 600,
          y + sign * 490,
          x + 600,
          y + sign * 620,
          x + 1150,
          y + sign * 620,
          x + 1150,
          y + sign * 490
        );
      }
    }
  }
  sofa(d, 8640, 530, 3);
  d.rect('Detail', 9080, 1890, 1510, 690);
  plant(d, 11700, 800);
  plant(d, 630, 7150);
  d.dimension(1070, 6320, 6970, 300, 145);
  return d;
}

/** Model space in millimetres, positive Y up. Used by both DXF and thumbnails. */
export const layers = {
  Outline: { color: 7, ink: '#f2f8ff', weight: 1.3 },
  Detail: { color: 4, ink: '#74d9ee', weight: 1 },
  Center: { color: 3, ink: '#63d9ba', weight: 0.7 },
  Dimensions: { color: 2, ink: '#ffbb67', weight: 0.9 },
  Notes: { color: 7, ink: '#e0eef9', weight: 0.85 },
};

export type Layer = keyof typeof layers;
type Entity = { layer: Layer; x: number; y: number } & (
  | { kind: 'LINE'; x2: number; y2: number }
  | { kind: 'CIRCLE'; r: number }
  | { kind: 'ARC'; r: number; start: number; end: number }
  | { kind: 'TEXT'; height: number; value: string; rotation: number }
);

export function polar(x: number, y: number, r: number, angle: number) {
  const a = (angle * Math.PI) / 180;
  return [x + r * Math.cos(a), y + r * Math.sin(a)] as const;
}

export class Drawing {
  entities: Entity[] = [];
  constructor(
    readonly bounds: [left: number, bottom: number, right: number, top: number]
  ) {}

  path(layer: Layer, ...points: number[]) {
    for (let i = 2; i < points.length; i += 2) {
      this.entities.push({
        layer,
        kind: 'LINE',
        x: points[i - 2],
        y: points[i - 1],
        x2: points[i],
        y2: points[i + 1],
      });
    }
  }

  rect(layer: Layer, x: number, y: number, width: number, height: number) {
    const right = x + width,
      top = y + height;
    this.path(layer, x, y, right, y, right, top, x, top, x, y);
  }

  circle(layer: Layer, x: number, y: number, r: number) {
    this.entities.push({ layer, kind: 'CIRCLE', x, y, r });
  }

  arc(
    layer: Layer,
    x: number,
    y: number,
    r: number,
    start: number,
    end: number
  ) {
    this.entities.push({ layer, kind: 'ARC', x, y, r, start, end });
  }

  text(
    x: number,
    y: number,
    height: number,
    value: string,
    rotation = 0,
    layer: Layer = 'Notes'
  ) {
    this.entities.push({ layer, kind: 'TEXT', x, y, height, value, rotation });
  }

  // Extension lines and architectural ticks, editable as plain DXF entities.
  dimension(
    from: number,
    to: number,
    edge: number,
    offset: number,
    size: number,
    vertical = false
  ) {
    const layer = 'Dimensions';
    const line = (a: number, b: number, c: number, d: number) =>
      vertical ? this.path(layer, b, a, d, c) : this.path(layer, a, b, c, d);
    const at = edge + offset;
    const tick = size * 0.46;
    const sign = Math.sign(offset);
    for (const mark of [from, to]) {
      line(mark, edge + sign * tick, mark, at + sign * size);
      line(mark - tick, at - tick, mark + tick, at + tick);
    }
    line(from - tick, at, to + tick, at);
    const label = String(+(to - from).toFixed(4));
    const start = (from + to) / 2 - label.length * size * 0.35;
    if (vertical) this.text(at - tick, start, size, label, 90, layer);
    else this.text(start, at + tick, size, label, 0, layer);
  }
}

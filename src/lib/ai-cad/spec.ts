import { z } from 'zod';

import { Block } from '@/lib/cad-blocks/draw';
import { toDxf } from '@/lib/drawing-templates/dxf';
import { polar, type Drawing } from '@/lib/drawing-templates/geometry';

/**
 * What the model returns: plain geometry in real units. Everything that can
 * be derived is drawn here instead (dimension values and placement, hole
 * circles, rounded corners), so a label can never disagree with the shape.
 */
const coord = z.number().finite().min(-1e7).max(1e7);
const size = z.number().finite().positive().max(1e7);
const layer = z.enum(['Outline', 'Detail', 'Center', 'Notes']);
// Wording that runs long is shortened: it must not cost a good drawing.
const words = (max: number) => z.string().transform((s) => s.slice(0, max));
const label = words(200);

const shape = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('polyline'),
    layer,
    points: z.array(coord).min(4).max(1000),
    closed: z.boolean(),
  }),
  z.object({
    type: z.literal('rect'),
    layer,
    x: coord,
    y: coord,
    w: size,
    h: size,
    corner_radius: z.number().finite().min(0).max(1e7),
  }),
  z.object({
    type: z.literal('circle'),
    layer,
    x: coord,
    y: coord,
    r: size,
    show_diameter: z.boolean(),
  }),
  z.object({
    type: z.literal('arc'),
    layer,
    x: coord,
    y: coord,
    r: size,
    start: z.number().finite().min(-720).max(720),
    end: z.number().finite().min(-720).max(720),
  }),
  z.object({
    type: z.literal('hole_circle'),
    x: coord,
    y: coord,
    pitch_radius: size,
    count: z.number().int().min(2).max(200),
    start_angle: z.number().finite().min(-720).max(720),
    r: size,
    show_diameter: z.boolean(),
  }),
  z.object({
    type: z.literal('text'),
    x: coord,
    y: coord,
    height: size,
    value: label,
  }),
]);

export const aiCadSpecSchema = z.object({
  title: words(80),
  units: z.enum(['mm', 'in']),
  assumptions: z.array(label).transform((a) => a.slice(0, 12)),
  shapes: z.array(shape).min(1).max(600),
  dimensions: z
    .array(
      z.object({
        side: z.enum(['top', 'bottom', 'left', 'right']),
        from: coord,
        to: coord,
      })
    )
    .max(60),
});
export type AiCadSpec = z.infer<typeof aiCadSpecSchema>;

export const aiCadReplySchema = z.object({
  question: words(500),
  drawing: aiCadSpecSchema.nullable(),
});

const num = { type: 'number' };
const bool = { type: 'boolean' };
const str = { type: 'string' };
const obj = (properties: Record<string, unknown>) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const kind = (type: string, properties: Record<string, unknown>) =>
  obj({ type: { type: 'string', enum: [type] }, ...properties });
const layerJson = { type: 'string', enum: layer.options };

/** The same shape as `aiCadReplySchema`, in the subset the API accepts. */
export const aiCadJsonSchema = obj({
  question: str,
  drawing: {
    anyOf: [
      { type: 'null' },
      obj({
        title: str,
        units: { type: 'string', enum: ['mm', 'in'] },
        assumptions: { type: 'array', items: str },
        shapes: {
          type: 'array',
          items: {
            anyOf: [
              kind('polyline', {
                layer: layerJson,
                points: { type: 'array', items: num },
                closed: bool,
              }),
              kind('rect', {
                layer: layerJson,
                x: num,
                y: num,
                w: num,
                h: num,
                corner_radius: num,
              }),
              kind('circle', {
                layer: layerJson,
                x: num,
                y: num,
                r: num,
                show_diameter: bool,
              }),
              kind('arc', {
                layer: layerJson,
                x: num,
                y: num,
                r: num,
                start: num,
                end: num,
              }),
              kind('hole_circle', {
                x: num,
                y: num,
                pitch_radius: num,
                count: { type: 'integer' },
                start_angle: num,
                r: num,
                show_diameter: bool,
              }),
              kind('text', { x: num, y: num, height: num, value: str }),
            ],
          },
        },
        dimensions: {
          type: 'array',
          items: obj({
            side: { type: 'string', enum: ['top', 'bottom', 'left', 'right'] },
            from: num,
            to: num,
          }),
        },
      }),
    ],
  },
});

/** The same format for the prompt: not every provider route enforces it. */
export const AI_CAD_REPLY_FORMAT = `type Layer = "Outline" | "Detail" | "Center" | "Notes";
type Shape =
  | { type: "polyline"; layer: Layer; points: number[]; closed: boolean }
  | { type: "rect"; layer: Layer; x: number; y: number; w: number; h: number; corner_radius: number } // x,y = lower-left corner; corner_radius 0 for square corners
  | { type: "circle"; layer: Layer; x: number; y: number; r: number; show_diameter: boolean }
  | { type: "arc"; layer: Layer; x: number; y: number; r: number; start: number; end: number } // counter-clockwise from start to end
  | { type: "hole_circle"; x: number; y: number; pitch_radius: number; count: number; start_angle: number; r: number; show_diameter: boolean } // r = hole radius; also draws the pitch circle
  | { type: "text"; x: number; y: number; height: number; value: string }; // x,y = centre of the text
type Reply = {
  question: string; // empty when there is a drawing
  drawing: null | {
    title: string; // at most 80 characters
    units: "mm" | "in";
    assumptions: string[]; // at most 12, short
    shapes: Shape[];
    dimensions: { side: "top" | "bottom" | "left" | "right"; from: number; to: number }[];
  };
};`;

/** Average letter width of the editor's font, as a share of its height. */
const CHAR_WIDTH = 0.8;

const round = (n: number) => +n.toFixed(4);

/** Turn a validated spec into drawing entities, dimensions included. */
export function specToDrawing(spec: AiCadSpec): Drawing {
  const d = new Block();
  const leaders: { x: number; y: number; r: number; text: string }[] = [];
  const centers: { x: number; y: number; r: number }[] = [];

  for (const s of spec.shapes) {
    if (s.type === 'polyline') {
      const points = s.points.slice(0, s.points.length & ~1);
      if (s.closed) points.push(points[0], points[1]);
      // Skip repeated points: a zero-length line is an invisible entity.
      const clean = points.slice(0, 2);
      for (let i = 2; i < points.length; i += 2)
        if (
          points[i] !== clean[clean.length - 2] ||
          points[i + 1] !== clean[clean.length - 1]
        )
          clean.push(points[i], points[i + 1]);
      d.path(s.layer, ...clean);
    } else if (s.type === 'rect') {
      if (s.corner_radius > 0)
        d.round(s.layer, s.x, s.y, s.w, s.h, s.corner_radius);
      else d.rect(s.layer, s.x, s.y, s.w, s.h);
    } else if (s.type === 'circle') {
      d.circle(s.layer, s.x, s.y, s.r);
      if (s.show_diameter) {
        leaders.push({ x: s.x, y: s.y, r: s.r, text: `Ø${round(s.r * 2)}` });
        centers.push(s);
      }
    } else if (s.type === 'arc') {
      const start = ((s.start % 360) + 360) % 360;
      const sweep = (((s.end - s.start) % 360) + 360) % 360;
      if (sweep === 0) d.circle(s.layer, s.x, s.y, s.r);
      else d.arc(s.layer, s.x, s.y, s.r, start, start + sweep);
    } else if (s.type === 'hole_circle') {
      d.circle('Center', s.x, s.y, s.pitch_radius);
      for (let i = 0; i < s.count; i++) {
        const [x, y] = polar(
          s.x,
          s.y,
          s.pitch_radius,
          s.start_angle + (360 * i) / s.count
        );
        d.circle('Outline', x, y, s.r);
        if (i === 0 && s.show_diameter)
          leaders.push({
            x,
            y,
            r: s.r,
            text: `${s.count}x Ø${round(s.r * 2)}`,
          });
      }
    } else {
      const value = s.value.replace(/\s+/g, ' ').trim();
      const width = value.length * s.height * CHAR_WIDTH;
      d.text(s.x - width / 2, s.y - s.height / 2, s.height, value);
    }
  }

  const geometry = d.fitted(0);
  const [left, bottom, right, top] = geometry.bounds;
  const extent = Math.max(right - left, top - bottom) || 1;
  const text = extent * 0.022;

  for (const c of centers) {
    const arm = c.r + text * 0.6;
    d.path('Center', c.x - arm, c.y, c.x + arm, c.y);
    d.path('Center', c.x, c.y - arm, c.x, c.y + arm);
  }
  // Each label goes to the first corner where it doesn't cover another one.
  const taken: number[][] = [];
  for (const l of leaders) {
    const width = l.text.length * text * CHAR_WIDTH;
    const at = (angle: number) => {
      const dir = angle < 90 || angle > 270 ? 1 : -1;
      const [x1, y1] = polar(l.x, l.y, l.r, angle);
      const [x2, y2] = polar(l.x, l.y, l.r + text * 1.8, angle);
      const x3 = x2 + dir * text;
      const left = dir > 0 ? x3 + text * 0.3 : x3 - text * 0.3 - width;
      const box = [left, y2 - text, left + width, y2 + text * 1.2];
      return { line: [x1, y1, x2, y2, x3, y2], box, y2 };
    };
    const free = ({ box: [x1, y1, x2, y2] }: ReturnType<typeof at>) =>
      taken.every((t) => x2 < t[0] || x1 > t[2] || y2 < t[1] || y1 > t[3]);
    const options = [45, 135, 315, 225].map(at);
    const { line, box, y2 } = options.find(free) ?? options[0];
    taken.push(box);
    d.path('Dimensions', ...line);
    d.text(box[0], y2 - text * 0.4, text, l.text, 0, 'Dimensions');
  }

  // Shortest first, each on the closest row to the part that is still free.
  for (const side of ['top', 'bottom', 'left', 'right'] as const) {
    const vertical = side === 'left' || side === 'right';
    const edge = { top, bottom, left, right }[side];
    const out = side === 'top' || side === 'right' ? 1 : -1;
    const rows: [number, number][][] = [];
    const seen = new Set<string>();
    const spans = spec.dimensions
      .filter((x) => x.side === side && x.from !== x.to)
      .map((x) => [Math.min(x.from, x.to), Math.max(x.from, x.to)] as const)
      .sort((a, b) => a[1] - a[0] - (b[1] - b[0]));
    for (const [from, to] of spans) {
      const key = `${from}|${to}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let row = rows.findIndex((r) =>
        r.every(([a, b]) => to <= a || from >= b)
      );
      if (row < 0) row = rows.push([]) - 1;
      rows[row].push([from, to]);
      d.dimension(from, to, edge, out * text * 3 * (row + 1), text, vertical);
    }
  }
  return d.fitted(0.06);
}

const slug = (title: string) =>
  title
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 40) || 'drawing';

/** An editor file; the suffix keeps every version in its own editor tab. */
export function specToFile(spec: AiCadSpec, taskId: string) {
  const dxf = toDxf(specToDrawing(spec), spec.units === 'in' ? 1 : 4);
  return new File([dxf], `ai-${slug(spec.title)}-${taskId.slice(0, 6)}.dxf`, {
    type: 'application/dxf',
  });
}

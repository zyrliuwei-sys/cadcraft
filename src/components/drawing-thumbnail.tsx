import {
  layers,
  polar,
  type Drawing,
  type Layer,
} from '@/lib/drawing-templates/geometry';

// One SVG path per CAD layer, even for a floor plan with hundreds of lines.
export function DrawingThumbnail({ drawing }: { drawing: Drawing }) {
  const [left, bottom, right, top] = drawing.bounds;
  const paths = new Map<Layer, string>();
  const labels = [];
  for (const e of drawing.entities) {
    const { x, y, layer } = e;
    let path: string;
    if (e.kind === 'TEXT') {
      labels.push(
        <text
          key={labels.length}
          transform={`translate(${x} ${-y}) rotate(${-e.rotation})`}
          fontSize={e.height * 1.35}
          fill={layers[layer].ink}
        >
          {e.value}
        </text>
      );
      continue;
    } else if (e.kind === 'LINE') {
      path = `M${x} ${-y}L${e.x2} ${-e.y2}`;
    } else if (e.kind === 'CIRCLE') {
      path = `M${x - e.r} ${-y}a${e.r} ${e.r} 0 1 0 ${2 * e.r} 0a${e.r} ${e.r} 0 1 0 ${-2 * e.r} 0`;
    } else {
      const [a, b] = polar(x, y, e.r, e.start);
      const [c, d] = polar(x, y, e.r, e.end);
      path = `M${a} ${-b}A${e.r} ${e.r} 0 ${e.end - e.start > 180 ? 1 : 0} 0 ${c} ${-d}`;
    }
    paths.set(layer, (paths.get(layer) ?? '') + path);
  }

  return (
    <svg
      aria-hidden="true"
      className="h-full w-full overflow-visible font-mono motion-safe:transition-transform motion-safe:group-hover:scale-[1.04]"
      viewBox={[left, -top, right - left, top - bottom].join(' ')}
    >
      {Array.from(paths, ([layer, d]) => (
        <path
          key={layer}
          d={d}
          fill="none"
          vectorEffect="non-scaling-stroke"
          stroke={layers[layer].ink}
          strokeWidth={layers[layer].weight}
          strokeLinecap="round"
        />
      ))}
      {labels}
    </svg>
  );
}

import { layers, type Drawing } from './geometry';

/** DXF text is one line of ASCII: escape accents, and the diameter sign. */
function dxfText(value: string) {
  return value
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/[Øø⌀]/g, (c) => (c === '⌀' || c === 'Ø' ? '%%c' : '\\U+00F8'))
    .replace(
      /[^\x20-\x7e]/g,
      (c) =>
        '\\U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')
    );
}

// Serialize only the selected drawing. All objects remain ordinary editable
// DXF entities, including individual annotation lines and their labels.
/** `units` is the DXF $INSUNITS code; drawings are in millimetres (4). */
export function toDxf(drawing: Drawing, units = 4) {
  const out: (number | string)[] = [];
  const write = (...pairs: (number | string)[]) => out.push(...pairs);
  const [left, bottom, right, top] = drawing.bounds;
  write(
    0,
    'SECTION',
    2,
    'HEADER',
    9,
    '$ACADVER',
    1,
    'AC1015',
    9,
    '$INSUNITS',
    70,
    units
  );
  write(
    9,
    '$MEASUREMENT',
    70,
    units === 1 ? 0 : 1,
    9,
    '$EXTMIN',
    10,
    left,
    20,
    bottom,
    30,
    0
  );
  write(9, '$EXTMAX', 10, right, 20, top, 30, 0, 0, 'ENDSEC');
  const used = new Set(drawing.entities.map((e) => e.layer));
  let handle = 16;
  const id = () => (handle++).toString(16).toUpperCase();
  write(
    0,
    'SECTION',
    2,
    'TABLES',
    0,
    'TABLE',
    2,
    'LAYER',
    5,
    id(),
    100,
    'AcDbSymbolTable',
    70,
    used.size + 1
  );
  for (const name of ['0', ...used] as const) {
    write(
      0,
      'LAYER',
      5,
      id(),
      100,
      'AcDbSymbolTableRecord',
      100,
      'AcDbLayerTableRecord'
    );
    write(
      2,
      name,
      70,
      0,
      62,
      name === '0' ? 7 : layers[name].color,
      6,
      'CONTINUOUS'
    );
  }
  write(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
  for (const e of drawing.entities) {
    write(0, e.kind, 5, id(), 100, 'AcDbEntity', 8, e.layer);
    write(
      100,
      e.kind === 'TEXT'
        ? 'AcDbText'
        : e.kind === 'LINE'
          ? 'AcDbLine'
          : 'AcDbCircle'
    );
    write(10, e.x, 20, e.y, 30, 0);
    if (e.kind === 'LINE') write(11, e.x2, 21, e.y2, 31, 0);
    else if (e.kind === 'TEXT')
      write(40, e.height, 1, dxfText(e.value), 50, e.rotation, 100, 'AcDbText');
    else {
      write(40, e.r);
      if (e.kind === 'ARC') write(100, 'AcDbArc', 50, e.start, 51, e.end);
    }
  }
  write(0, 'ENDSEC', 0, 'EOF');
  return (
    out
      .map((value) => (typeof value === 'number' ? +value.toFixed(6) : value))
      .join('\r\n') + '\r\n'
  );
}

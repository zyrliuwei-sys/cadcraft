export const MIB = 1024 * 1024;
// Standard limits also apply to the separate PDF/SVG export engines.
export const MAX_DWG_BYTES = 20 * MIB;
export const MAX_DXF_BYTES = 64 * MIB;
export const STANDARD_LIMITS = { dwg: MAX_DWG_BYTES, dxf: MAX_DXF_BYTES };
// The editor is 32-bit WASM (4 GiB at most) and needs about 20 times the DXF
// size: 190 MiB barely opened and 250 MiB crashed it. Leave room to edit.
export const LARGE_LIMITS = { dwg: 128 * MIB, dxf: 160 * MIB };
export type DrawingLimits = typeof STANDARD_LIMITS;

type Device = {
  deviceMemory?: number;
  hardwareConcurrency?: number;
  userAgent: string;
  maxTouchPoints?: number;
};

/** Hints, not a measurement of free RAM. Keep mobile and small machines on
 * the original budget. Desktop Safari/Firefox may omit deviceMemory. */
export function drawingLimits(
  device: Device | undefined = typeof window === 'undefined'
    ? undefined
    : navigator
): DrawingLimits {
  if (
    !device ||
    /android|iphone|ipad|ipod|mobile/i.test(device.userAgent) ||
    (/macintosh/i.test(device.userAgent) && (device.maxTouchPoints ?? 0) > 1)
  )
    return STANDARD_LIMITS;
  const capable =
    device.deviceMemory !== undefined
      ? device.deviceMemory >= 8
      : (device.hardwareConcurrency ?? 0) >= 4;
  return capable ? LARGE_LIMITS : STANDARD_LIMITS;
}

export type SizeIssue = {
  stage: 'dwg' | 'dxf' | 'converted';
  bytes: number;
  limit: number;
};

export function checkDrawingSize(
  stage: SizeIssue['stage'],
  bytes: number,
  limit: number
) {
  if (bytes > limit)
    throw new DrawingImportError('too_large', { stage, bytes, limit });
}

export const DWG_TIMEOUT_MS = 45_000;
export const LARGE_TIMEOUT_MS = 120_000;
export const DWG_WASM_PATH = '/dwg-converter/2.0.1';

const VERSIONS = new Set([
  'AC1012',
  'AC1014',
  'AC1015',
  'AC1018',
  'AC1021',
  'AC1024',
  'AC1027',
  'AC1032',
]);

export type ImportErrorCode =
  | 'too_large'
  | 'invalid'
  | 'pdf'
  | 'unsupported'
  | 'version'
  | 'conversion'
  | 'reader_failed'
  | 'timeout'
  | 'cancelled'
  | 'not_ready'
  | 'open_failed'
  | 'busy';

export class DrawingImportError extends Error {
  constructor(
    public readonly code: ImportErrorCode,
    public readonly sizeIssue?: SizeIssue
  ) {
    super(code);
    this.name = 'DrawingImportError';
  }
}

export function validateDwgHeader(
  header: Uint8Array,
  size: number,
  maxBytes = MAX_DWG_BYTES
) {
  checkDrawingSize('dwg', size, maxBytes);
  const version = new TextDecoder().decode(header.subarray(0, 6));
  if (size < 128 || !/^AC10\d{2}$/.test(version))
    throw new DrawingImportError('invalid');
  if (!VERSIONS.has(version)) throw new DrawingImportError('version');
  return version;
}

/**
 * The name the editor will export this drawing under. It writes a lower-case
 * extension and drops leading spaces, and opening is confirmed by that name,
 * so "PLAN.DXF" must go in as "PLAN.dxf".
 */
export function dxfName(name: string) {
  return (name.replace(/\.(dwg|dxf)$/i, '').trimStart() || 'Drawing') + '.dxf';
}

const SNIFF_BYTES = 128 * 1024;

const IMAGE_FILE = /\.(png|jpe?g|webp|gif|bmp|tiff?|heic|avif|svg)$/i;
const CAD_FILE =
  /\.(stp|step|igs|iges|ipt|iam|idw|rvt|rfa|ifc|dgn|dwf|dwfx|sldprt|sldasm|slddrw|catpart|catdrawing|prt|3dm|skp|f3d|fcstd|scad|stl)$/i;

/** What to tell someone who picked a file the editor can't open. */
export function unsupportedFile(name: string): {
  kind: 'image' | 'cad' | 'archive' | 'other';
  format: string;
} {
  const format = /\.([a-z0-9]{1,10})$/i.exec(name)?.[1].toUpperCase() ?? '';
  const kind = IMAGE_FILE.test(name)
    ? 'image'
    : CAD_FILE.test(name)
      ? 'cad'
      : /\.(zip|rar|7z)$/i.test(name)
        ? 'archive'
        : 'other';
  return { kind, format };
}

/**
 * What a picked file really is, from its contents rather than its extension:
 * a DWG saved as .dxf (or a .bak / .dwt) still opens, and a file the editor
 * can't read is refused at once instead of after a long wait.
 */
export async function drawingKind(file: File): Promise<'dwg' | 'dxf'> {
  const bytes = new Uint8Array(await file.slice(0, SNIFF_BYTES).arrayBuffer());
  const text = new TextDecoder().decode(bytes);
  if (/^AC10\d{2}/.test(text)) return 'dwg';
  if (text.startsWith('AutoCAD Binary DXF')) {
    // The reader needs R13 or newer for binary DXF.
    if (/\$ACADVER[\s\S]{0,32}?AC1009/.test(text))
      throw new DrawingImportError('version');
    return 'dxf';
  }
  if (/^\s*%PDF-/.test(text)) throw new DrawingImportError('pdf');
  // UTF-16 text can't be checked here; let the editor decide.
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return 'dxf';
  // ASCII DXF starts with a numeric group code and is made of SECTIONs.
  if (
    /^\s*\d{1,4}[ \t]*[\r\n]/.test(text) &&
    (/\bSECTION\b/i.test(text) || file.size > SNIFF_BYTES)
  )
    return 'dxf';
  if (/\.pdf$/i.test(file.name)) throw new DrawingImportError('pdf');
  throw new DrawingImportError(
    /\.(dwg|dxf)$/i.test(file.name) ? 'invalid' : 'unsupported'
  );
}

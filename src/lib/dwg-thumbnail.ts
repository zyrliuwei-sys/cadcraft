import { MIB } from './dwg-format';

// The DWG header at 0x0d points to an optional preview directory. Read only
// the directory and one small, bounded raster. Never interpret WMF or HTML.
const PREVIEW = [
  0x1f, 0x25, 0x6d, 0x07, 0xd4, 0x36, 0x28, 0x28, 0x9d, 0x57, 0xca, 0x3f, 0x9d,
  0x44, 0x10, 0x2b,
];
const PNG = [137, 80, 78, 71, 13, 10, 26, 10];

export async function dwgThumbnail(file: Blob): Promise<Blob | null> {
  const header = new DataView(await file.slice(0, 17).arrayBuffer());
  if (header.byteLength < 17 || header.getUint32(0) !== 0x41433130) return null;
  const base = header.getUint32(13, true);
  if (base < 17 || base + 21 > file.size) return null;
  const dir = new DataView(
    await file.slice(base, base + 21 + 9 * 255).arrayBuffer()
  );
  if (!PREVIEW.every((b, i) => dir.getUint8(i) === b)) return null;
  const end = base + 20 + dir.getUint32(16, true);
  const entries = dir.getUint8(20);
  const data = 21 + 9 * entries;
  if (data > dir.byteLength || end > file.size) return null;
  for (let pos = 21; pos < data; pos += 9) {
    const kind = dir.getUint8(pos);
    const start = dir.getUint32(pos + 1, true);
    const size = dir.getUint32(pos + 5, true);
    if (
      (kind !== 6 && kind !== 2) ||
      size < 40 ||
      size > MIB ||
      start < base + data ||
      start + size > end
    )
      continue;
    const image = file.slice(start, start + size);
    const info = new DataView(await image.slice(0, 40).arrayBuffer());
    if (kind === 6) {
      if (
        !PNG.every((b, i) => info.getUint8(i) === b) ||
        info.getUint32(12) !== 0x49484452
      )
        continue;
      const width = info.getUint32(16),
        height = info.getUint32(20);
      if (width > 0 && height > 0 && width <= 2048 && height <= 2048)
        return image.slice(0, size, 'image/png');
    } else {
      // AutoCAD's common uncompressed Windows DIB is missing a BMP file header.
      const width = info.getInt32(4, true),
        height = Math.abs(info.getInt32(8, true));
      const bits = info.getUint16(14, true);
      if (
        info.getUint32(0, true) !== 40 ||
        info.getUint32(16, true) !== 0 ||
        info.getUint16(12, true) !== 1 ||
        ![1, 4, 8, 24, 32].includes(bits) ||
        width <= 0 ||
        height <= 0 ||
        width > 2048 ||
        height > 2048
      )
        continue;
      const colors = info.getUint32(32, true) || (bits <= 8 ? 1 << bits : 0);
      const pixels = 40 + 4 * colors;
      if (pixels + 4 * Math.ceil((width * bits) / 32) * height > size) continue;
      const bmp = new DataView(new ArrayBuffer(14));
      bmp.setUint16(0, 0x424d);
      bmp.setUint32(2, 14 + size, true);
      bmp.setUint32(10, 14 + pixels, true);
      return new Blob([bmp.buffer, image], { type: 'image/bmp' });
    }
  }
  return null;
}

/** Geometry only: saving metadata or selecting an object is not drawing. */
export function dxfGeometry(text: string): string {
  const normalized = text.replace(/\r\n/g, '\n');
  const section = /(?:^|\n)[ \t]*2\nENTITIES\n/.exec(normalized);
  if (!section) return '';
  const start = section.index + section[0].length;
  const content = normalized.slice(start);
  const end = /(?:^|\n)[ \t]*0\nENDSEC(?:\n|$)/.exec(content);
  return end ? content.slice(0, end.index).trim() : '';
}

/** A bounded-memory change detector for editor snapshots. Only the ENTITIES
 * payload participates. Never retain a whole drawing string in the history map.
 * This key is for activity metrics, never used to skip saving changed data. */
export async function dxfGeometryKey(file: Blob): Promise<string> {
  const chunk = 512 * 1024;
  const decoder = new TextDecoder();
  let carry = '';
  let inEntities = false;
  let hash = 2166136261;
  let length = 0;
  for (let offset = 0; offset < file.size; offset += chunk) {
    const last = offset + chunk >= file.size;
    const bytes = await file.slice(offset, offset + chunk).arrayBuffer();
    let text = carry + decoder.decode(bytes, { stream: !last });
    if (!inEntities) {
      const start = /(?:^|\n)[ \t]*2\r?\nENTITIES\r?\n/.exec(text);
      if (!start) {
        carry = text.slice(-64);
        continue;
      }
      inEntities = true;
      text = text.slice(start.index + start[0].length);
    }
    // Retain enough for a section terminator split across two reads.
    const end = /(?:^|\n)[ \t]*0\r?\nENDSEC(?:\r?\n|$)/.exec(text);
    const stop = end ? end.index : Math.max(0, text.length - 64);
    for (let i = 0; i < stop; i++) {
      const code = text.charCodeAt(i);
      if (code === 13) continue;
      hash = Math.imul(hash ^ code, 16777619);
      length++;
    }
    if (end) return length ? `${length}:${hash}` : '';
    carry = text.slice(stop);
  }
  return '';
}

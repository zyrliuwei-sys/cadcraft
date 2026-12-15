import { Drawing, type Layer } from '@/lib/drawing-templates/geometry';

/**
 * A plan-view block drawn at 1 unit = 1 mm with its insertion point at the
 * origin, so `INSERT` in any CAD program places it where you click.
 */
export class Block extends Drawing {
  constructor() {
    super([0, 0, 0, 0]);
  }

  /** Rectangle with filleted corners; `r` is clamped to half the short side. */
  round(layer: Layer, x: number, y: number, w: number, h: number, r: number) {
    r = Math.min(r, w / 2, h / 2);
    const right = x + w,
      top = y + h;
    if (w > 2 * r) {
      this.path(layer, x + r, y, right - r, y);
      this.path(layer, x + r, top, right - r, top);
    }
    if (h > 2 * r) {
      this.path(layer, x, y + r, x, top - r);
      this.path(layer, right, y + r, right, top - r);
    }
    this.arc(layer, right - r, y + r, r, 270, 360);
    this.arc(layer, right - r, top - r, r, 0, 90);
    this.arc(layer, x + r, top - r, r, 90, 180);
    this.arc(layer, x + r, y + r, r, 180, 270);
  }

  /** Bounds of every entity plus a margin, for thumbnails and $EXTMIN/$EXTMAX. */
  fitted(margin = 0.08): Drawing {
    let left = Infinity,
      bottom = Infinity,
      right = -Infinity,
      top = -Infinity;
    const add = (x: number, y: number) => {
      left = Math.min(left, x);
      right = Math.max(right, x);
      bottom = Math.min(bottom, y);
      top = Math.max(top, y);
    };
    for (const e of this.entities) {
      if (e.kind === 'LINE') {
        add(e.x, e.y);
        add(e.x2, e.y2);
      } else if (e.kind === 'TEXT') add(e.x, e.y);
      else if (e.kind === 'ARC') {
        // Endpoints plus any quadrant point the counter-clockwise sweep passes.
        const end = e.end < e.start ? e.end + 360 : e.end;
        for (const a of [e.start, end, 0, 90, 180, 270, 360, 450, 540, 630]) {
          if (a < e.start || a > end) continue;
          const r = (a * Math.PI) / 180;
          add(e.x + e.r * Math.cos(r), e.y + e.r * Math.sin(r));
        }
      } else {
        add(e.x - e.r, e.y - e.r);
        add(e.x + e.r, e.y + e.r);
      }
    }
    const pad = Math.max(right - left, top - bottom) * margin;
    const out = new Drawing([left - pad, bottom - pad, right + pad, top + pad]);
    out.entities = this.entities;
    return out;
  }
}

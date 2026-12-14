import assert from 'node:assert/strict';
import { test } from 'node:test';

import { drawings, templateCopy } from '../src/lib/drawing-templates';
import { toDxf } from '../src/lib/drawing-templates/dxf';
import { dxfGeometry } from '../src/lib/dxf-activity';

test('each template exports its thumbnail geometry as separate metric CAD entities', () => {
  for (const [id, create] of Object.entries(drawings)) {
    const drawing = create();
    const dxf = toDxf(drawing);
    assert.match(dxf, /\$INSUNITS\r\n70\r\n4\r\n/);
    assert.match(dxf, /0\r\nEOF\r\n$/);
    assert.doesNotMatch(dxf, /undefined|NaN|Infinity/);
    const records = dxfGeometry(dxf)
      .split(/(?:^|\n)0\n(?=LINE|ARC|CIRCLE|TEXT)/)
      .filter(Boolean);
    assert.equal(records.length, drawing.entities.length, id);
    assert.ok(records.length > 50, id);
    const [left, bottom, right, top] = drawing.bounds;
    for (const [index, entity] of drawing.entities.entries()) {
      const record = records[index];
      assert.equal(record.split('\n')[0], entity.kind, id);
      assert.ok(record.includes('\n8\n' + entity.layer + '\n'), id);
      assert.ok(
        entity.x >= left &&
          entity.x <= right &&
          entity.y >= bottom &&
          entity.y <= top,
        id
      );
      if (entity.kind === 'LINE') {
        assert.ok(entity.x !== entity.x2 || entity.y !== entity.y2, id);
        assert.ok(
          entity.x2 >= left &&
            entity.x2 <= right &&
            entity.y2 >= bottom &&
            entity.y2 <= top,
          id
        );
      }
    }
  }
});

test('sheet variants match their paper sizes, and opening twice yields independent copies', async () => {
  assert.deepEqual(drawings['sheet-a3']().bounds, [0, 0, 420, 297]);
  assert.deepEqual(drawings['sheet-a4']().bounds, [0, 0, 297, 210]);
  for (const id of Object.keys(drawings) as (keyof typeof drawings)[]) {
    const first = await templateCopy(id);
    const second = await templateCopy(id);
    assert.notEqual(first.name, second.name);
    assert.ok(first.name.endsWith('.dxf'));
    assert.equal(await first.text(), await second.text());
  }
});

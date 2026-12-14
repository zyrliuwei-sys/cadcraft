import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import {
  checkDrawingSize,
  DrawingImportError,
  drawingLimits,
  LARGE_LIMITS,
  MAX_DWG_BYTES,
  MAX_DXF_BYTES,
  MIB,
  STANDARD_LIMITS,
  validateDwgHeader,
} from '../src/lib/dwg-format';
import { convertDwg } from '../src/lib/dwg-import';
import { dwgThumbnail } from '../src/lib/dwg-thumbnail';
import { dxfGeometryKey } from '../src/lib/dxf-activity';

test('large budgets are restricted to capable desktop browsers', () => {
  const desktop = { userAgent: 'Windows', hardwareConcurrency: 12 };
  assert.equal(drawingLimits(), STANDARD_LIMITS);
  assert.equal(drawingLimits({ ...desktop, deviceMemory: 4 }), STANDARD_LIMITS);
  assert.equal(drawingLimits({ ...desktop, deviceMemory: 8 }), LARGE_LIMITS);
  assert.equal(
    drawingLimits({ userAgent: 'Firefox', hardwareConcurrency: 4 }),
    LARGE_LIMITS
  );
  assert.equal(
    drawingLimits({ userAgent: 'Android', deviceMemory: 8 }),
    STANDARD_LIMITS
  );
  assert.equal(
    drawingLimits({ ...desktop, userAgent: 'Macintosh', maxTouchPoints: 5 }),
    STANDARD_LIMITS
  );
  assert.deepEqual(STANDARD_LIMITS, { dwg: 20 * MIB, dxf: 64 * MIB });
  assert.deepEqual(LARGE_LIMITS, { dwg: 128 * MIB, dxf: 160 * MIB });
});

test('DWG input, DXF input and converted DXF have separate inclusive limits', async () => {
  const header = new TextEncoder().encode('AC1032');
  assert.equal(
    validateDwgHeader(header, LARGE_LIMITS.dwg, LARGE_LIMITS.dwg),
    'AC1032'
  );
  for (const stage of ['dwg', 'dxf', 'converted'] as const) {
    const limit = stage === 'dwg' ? LARGE_LIMITS.dwg : LARGE_LIMITS.dxf;
    checkDrawingSize(stage, limit, limit);
    assert.throws(
      () => checkDrawingSize(stage, limit + 1, limit),
      (e) => {
        assert.ok(e instanceof DrawingImportError);
        assert.equal(e.code, 'too_large');
        assert.deepEqual(e.sizeIssue, { stage, bytes: limit + 1, limit });
        return true;
      }
    );
  }
  const file = new File(['unused'], 'large.dwg');
  Object.defineProperty(file, 'size', { value: LARGE_LIMITS.dwg + 1 });
  file.slice = () => assert.fail('over-limit DWG should not start reading');
  await assert.rejects(
    convertDwg(file, new AbortController().signal, () => {}, LARGE_LIMITS),
    (e) => e instanceof DrawingImportError && e.sizeIssue?.stage === 'dwg'
  );
});

test('the editor transfers a File to the worker and distinguishes excessive expansion from oversized input', async (t) => {
  const file = new File(['AC1032', new Uint8Array(122)], 'plan.DWG');
  Object.defineProperty(file, 'size', { value: MAX_DWG_BYTES + 1 });
  file.arrayBuffer = () =>
    assert.fail('full input must be read off the UI thread');
  const convertedSize = MAX_DXF_BYTES + 1;
  let terminated = 0;
  const original = Object.getOwnPropertyDescriptor(globalThis, 'Worker');
  class WorkerStub {
    onmessage!: (e: { data: unknown }) => void;
    postMessage(message: { file: File; maxDxfBytes: number }) {
      assert.equal(message.file, file);
      assert.equal(message.maxDxfBytes, LARGE_LIMITS.dxf);
      this.onmessage({ data: { type: 'converting' } });
      this.onmessage({
        data: { type: 'done', bytes: new ArrayBuffer(convertedSize) },
      });
    }
    terminate() {
      terminated++;
    }
  }
  Object.defineProperty(globalThis, 'Worker', {
    configurable: true,
    value: WorkerStub,
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'Worker', original);
    else Reflect.deleteProperty(globalThis, 'Worker');
  });
  let started = 0;
  const signal = new AbortController().signal;
  const out = await convertDwg(file, signal, () => started++, LARGE_LIMITS);
  assert.equal(out.name, 'plan.dxf');
  assert.equal(out.size, convertedSize);
  assert.equal(started, 1);
  assert.equal(terminated, 1);
  WorkerStub.prototype.postMessage = function () {
    this.onmessage({
      data: {
        type: 'error',
        code: 'too_large',
        sizeIssue: {
          stage: 'converted',
          bytes: LARGE_LIMITS.dxf + 1,
          limit: LARGE_LIMITS.dxf,
        },
      },
    });
  };
  await assert.rejects(
    convertDwg(file, signal, () => {}, LARGE_LIMITS),
    (e) =>
      e instanceof DrawingImportError &&
      e.sizeIssue?.stage === 'converted' &&
      e.sizeIssue.limit === LARGE_LIMITS.dxf
  );
  assert.equal(terminated, 2);
});

test('embedded PNG preview uses bounded slices and rejects corrupt image pointers', async () => {
  const bytes = await readFile(
    new URL('./fixtures/dwg/sample_AC1032.dwg', import.meta.url)
  );
  const file = new Blob([bytes]);
  file.arrayBuffer = () => assert.fail('do not buffer the whole drawing');
  const preview = await dwgThumbnail(file);
  assert.equal(preview?.type, 'image/png');
  assert.ok(preview && preview.size < 1024 * 1024);
  const base = bytes.readUInt32LE(13);
  bytes.writeUInt32LE(bytes.length + 1, base + 31);
  assert.equal(await dwgThumbnail(new Blob([bytes])), null);
  assert.equal(await dwgThumbnail(new Blob(['bad'])), null);
});

test('editor activity key handles section markers split across chunks without storing full geometry', async () => {
  const chunk = 512 * 1024;
  const content = '0\nLINE\n10\n1\n20\n2\n'.repeat(40000);
  const key = async (prefix: string, entities: string, suffix = '') => {
    const file = new Blob([
      prefix,
      '\n  2\nENTITIES\n',
      entities,
      '  0\nENDSEC\n',
      suffix,
    ]);
    file.text = () => assert.fail('must not decode whole file');
    const slice = file.slice.bind(file);
    file.slice = (start = 0, end = file.size) => {
      assert.ok(end - start <= chunk);
      return slice(start, end);
    };
    return dxfGeometryKey(file);
  };
  const expected = await key('a', content);
  assert.ok(expected && expected.length < 32);
  assert.equal(
    await key('b'.repeat(chunk - 6), content, 'other metadata'),
    expected
  );
  assert.equal(
    await key('c'.repeat(chunk * 2 - content.length - 20), content),
    expected
  );
  assert.equal(await key('d', content.replaceAll('\n', '\r\n')), expected);
  assert.notEqual(await key('a', content + '0\nCIRCLE\n'), expected);
  assert.equal(await key('a', ''), '');
});

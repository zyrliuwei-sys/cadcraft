import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test, type TestContext } from 'node:test';
import { convertDwgToDxf } from 'dwgdxf';

import {
  DrawingImportError,
  drawingKind,
  DWG_TIMEOUT_MS,
  dxfName,
  LARGE_TIMEOUT_MS,
  MAX_DWG_BYTES,
  MIB,
  unsupportedFile,
  validateDwgHeader,
} from '../src/lib/dwg-format';
import { convertDwg } from '../src/lib/dwg-import';

test('DWG import rejects renamed files, truncated data, unsupported revisions and oversized input', () => {
  const header = (text: string) => new TextEncoder().encode(text);
  const rejects = (text: string, size: number, code: string) =>
    assert.throws(
      () => validateDwgHeader(header(text), size),
      (e) => e instanceof DrawingImportError && e.code === code
    );
  rejects('notdwg', 1024, 'invalid');
  rejects('AC1032', 10, 'invalid');
  rejects('AC1009', 1024, 'version');
  rejects('AC1099', 1024, 'version');
  rejects('AC1032', MAX_DWG_BYTES + 1, 'too_large');
  assert.equal(validateDwgHeader(header('AC1032'), MAX_DWG_BYTES), 'AC1032');
  assert.equal(dxfName('plan.v2.DWG'), 'plan.v2.dxf');
  // The editor exports lower-case extensions without leading spaces.
  assert.equal(dxfName('PLAN.DXF'), 'PLAN.dxf');
  assert.equal(dxfName(' plan.dxf'), 'plan.dxf');
  assert.equal(dxfName('.dxf'), 'Drawing.dxf');
});

test('files are recognised by content, and unreadable ones are refused with a reason', async () => {
  const kind = async (name: string, body: BlobPart) =>
    drawingKind(new File([body], name));
  const fails = (name: string, body: BlobPart, code: string) =>
    assert.rejects(
      kind(name, body),
      (e) => e instanceof DrawingImportError && e.code === code,
      name
    );
  const fixture = (path: string) =>
    readFile(new URL(`./fixtures/${path}`, import.meta.url));
  const ascii = '0\nSECTION\n2\nENTITIES\n0\nENDSEC\n0\nEOF\n';
  const dwg = await fixture('dwg/sample_AC1032.dwg');

  assert.equal(await kind('PLAN.DXF', ascii), 'dxf');
  assert.equal(await kind('a.dxf', '\ufeff  0\r\nSECTION\r\n'), 'dxf');
  assert.equal(await kind('a.dxf', '999\nmade by x\n' + ascii), 'dxf');
  assert.equal(await kind('a.dwg', ascii), 'dxf');
  assert.equal(await kind('a.dxf', dwg), 'dwg');
  assert.equal(await kind('plan.bak', dwg), 'dwg');
  for (const v of ['AC1012', 'AC1032'])
    assert.equal(
      await kind('b.dxf', await fixture(`dxf/binary-${v}.dxf`)),
      'dxf'
    );
  await fails('b.dxf', await fixture('dxf/binary-AC1009.dxf'), 'version');
  await fails('a.dxf', '', 'invalid');
  await fails('a.dwg', 'hello world', 'invalid');
  await fails('plan.pdf', '%PDF-1.7\n', 'pdf');
  await fails('plan.dwg', '%PDF-1.7\n', 'pdf');
  await fails('part.stl', 'solid part\n', 'unsupported');
});

test('unsupported files are sorted by type so each gets its own advice', () => {
  const sorted = (name: string) => {
    const { kind, format } = unsupportedFile(name);
    return `${kind}:${format}`;
  };
  assert.equal(sorted('Plan.JPG'), 'image:JPG');
  assert.equal(sorted('part.v2.stp'), 'cad:STP');
  assert.equal(sorted('house.rvt'), 'cad:RVT');
  assert.equal(sorted('drawings.zip'), 'archive:ZIP');
  assert.equal(sorted('notes.txt'), 'other:TXT');
  assert.equal(sorted('noextension'), 'other:');
});

test('the pinned WASM reader converts a real 2018 DWG into DXF with drawable entities', async () => {
  const bytes = await readFile(
    new URL('./fixtures/dwg/sample_AC1032.dwg', import.meta.url)
  );
  assert.equal(validateDwgHeader(bytes.subarray(0, 6), bytes.length), 'AC1032');
  const result = await convertDwgToDxf(bytes);
  const text = new TextDecoder().decode(result);
  assert.match(text, /\bSECTION\b/);
  assert.match(text, /\bENTITIES\b[\s\S]*\bLINE\b/);
  assert.match(text, /\bEOF\s*$/);
});

test('corrupted DWG bytes fail conversion rather than producing a successful import', async () => {
  const corrupt = new Uint8Array(1024);
  corrupt.set(new TextEncoder().encode('AC1032'));
  await assert.rejects(convertDwgToDxf(corrupt));
});

test('a cancelled DWG never starts a worker', async () => {
  const controller = new AbortController();
  controller.abort();
  const bytes = new Uint8Array(128);
  bytes.set(new TextEncoder().encode('AC1032'));
  await assert.rejects(
    convertDwg(new File([bytes], 'plan.dwg'), controller.signal, () => {}),
    (e) => e instanceof DrawingImportError && e.code === 'cancelled'
  );
});

test('cancelling an active conversion terminates its worker', async (t) => {
  let started = false;
  let terminated = false;
  class WorkerStub {
    postMessage() {
      started = true;
    }
    terminate() {
      terminated = true;
    }
  }
  const original = Object.getOwnPropertyDescriptor(globalThis, 'Worker');
  Object.defineProperty(globalThis, 'Worker', {
    configurable: true,
    value: WorkerStub,
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'Worker', original);
    else Reflect.deleteProperty(globalThis, 'Worker');
  });
  const controller = new AbortController();
  const bytes = new Uint8Array(128);
  bytes.set(new TextEncoder().encode('AC1032'));
  const pending = convertDwg(
    new File([bytes], 'plan.dwg'),
    controller.signal,
    () => {}
  );
  const rejected = assert.rejects(
    pending,
    (e) => e instanceof DrawingImportError && e.code === 'cancelled'
  );
  for (let i = 0; i < 20 && !started; i++)
    await new Promise((r) => setImmediate(r));
  assert.equal(started, true);
  controller.abort();
  await rejected;
  assert.equal(terminated, true);
});

/** Runs a conversion on a worker that goes silent, then lets `wait` ms pass. */
async function stalledImport(
  t: TestContext,
  size: number,
  readerLoads: boolean,
  wait: number
) {
  let worker: WorkerStub | undefined;
  let terminated = false;
  class WorkerStub {
    onmessage?: (event: { data: { type: string } }) => void;
    postMessage() {
      worker = this;
    }
    terminate() {
      terminated = true;
    }
  }
  const original = Object.getOwnPropertyDescriptor(globalThis, 'Worker');
  Object.defineProperty(globalThis, 'Worker', {
    configurable: true,
    value: WorkerStub,
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'Worker', original);
    else Reflect.deleteProperty(globalThis, 'Worker');
  });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const bytes = new Uint8Array(size);
  bytes.set(new TextEncoder().encode('AC1032'));
  let code: string | undefined;
  const pending = convertDwg(
    new File([bytes], 'plan.dwg'),
    new AbortController().signal,
    () => {}
  ).catch((e) => {
    code = e.code;
  });
  for (let i = 0; i < 20 && !worker; i++)
    await new Promise((r) => setImmediate(r));
  assert.ok(worker);
  if (readerLoads) {
    // Most of the loading time has passed when the reader arrives.
    t.mock.timers.tick(LARGE_TIMEOUT_MS - 1);
    worker.onmessage?.({ data: { type: 'converting' } });
  }
  t.mock.timers.tick(wait - 1);
  await new Promise((r) => setImmediate(r));
  assert.equal(code, undefined);
  t.mock.timers.tick(1);
  await pending;
  assert.equal(terminated, true);
  return code;
}

test('a reader that never loads is reported as such', async (t) => {
  assert.equal(
    await stalledImport(t, 128, false, LARGE_TIMEOUT_MS),
    'reader_failed'
  );
});

test('the conversion time limit starts when the reader has loaded', async (t) => {
  assert.equal(await stalledImport(t, 128, true, DWG_TIMEOUT_MS), 'timeout');
});

test('drawings from 2 MiB get the longer conversion time', async (t) => {
  assert.equal(
    await stalledImport(t, 2 * MIB, true, LARGE_TIMEOUT_MS),
    'timeout'
  );
});

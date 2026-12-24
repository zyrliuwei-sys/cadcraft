import {
  checkDrawingSize,
  DrawingImportError,
  DWG_TIMEOUT_MS,
  dxfName,
  LARGE_TIMEOUT_MS,
  MIB,
  STANDARD_LIMITS,
  validateDwgHeader,
  type DrawingLimits,
  type ImportErrorCode,
  type SizeIssue,
} from './dwg-format';

export * from './dwg-format';

/** One disposable worker per drawing: cancel/timeout also release WASM memory. */
export async function convertDwg(
  file: File,
  signal: AbortSignal,
  onConverting: () => void,
  limits: DrawingLimits = STANDARD_LIMITS
): Promise<File> {
  if (signal.aborted) throw new DrawingImportError('cancelled');
  checkDrawingSize('dwg', file.size, limits.dwg);
  validateDwgHeader(
    new Uint8Array(await file.slice(0, 6).arrayBuffer()),
    file.size,
    limits.dwg
  );
  if (signal.aborted) throw new DrawingImportError('cancelled');

  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL('./dwg-import.worker.ts', import.meta.url),
      { type: 'module' }
    );
    let settled = false;
    const finish = (error?: DrawingImportError, output?: ArrayBuffer) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      worker.terminate();
      if (error || !output) {
        reject(error ?? new DrawingImportError('conversion'));
        return;
      }
      try {
        checkDrawingSize('converted', output.byteLength, limits.dxf);
        resolve(
          new File([output], dxfName(file.name), { type: 'application/dxf' })
        );
      } catch (cause) {
        reject(cause);
      }
    };
    const cancel = () => finish(new DrawingImportError('cancelled'));
    // Downloading the reader has its own limit, so a slow connection doesn't
    // use up the time for the conversion.
    let timer = setTimeout(
      () => finish(new DrawingImportError('reader_failed')),
      LARGE_TIMEOUT_MS
    );
    signal.addEventListener('abort', cancel, { once: true });
    worker.onerror = (event) => {
      event.preventDefault();
      finish(new DrawingImportError('conversion'));
    };
    worker.onmessageerror = () => finish(new DrawingImportError('conversion'));
    worker.onmessage = (
      event: MessageEvent<{
        type: 'converting' | 'done' | 'error';
        bytes?: ArrayBuffer;
        code?: ImportErrorCode;
        sizeIssue?: SizeIssue;
      }>
    ) => {
      if (settled) return;
      if (event.data.type === 'converting') {
        clearTimeout(timer);
        timer = setTimeout(
          () => finish(new DrawingImportError('timeout')),
          file.size >= 2 * MIB ? LARGE_TIMEOUT_MS : DWG_TIMEOUT_MS
        );
        onConverting();
      } else if (event.data.type === 'error')
        finish(
          new DrawingImportError(
            event.data.code ?? 'conversion',
            event.data.sizeIssue
          )
        );
      else if (event.data.type === 'done') finish(undefined, event.data.bytes);
    };
    // Structured-clone the immutable File. Read its bytes in the disposable
    // worker so the main thread never holds a second copy of a large input.
    try {
      worker.postMessage({ file, maxDxfBytes: limits.dxf });
    } catch {
      finish(new DrawingImportError('reader_failed'));
    }
  });
}

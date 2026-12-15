import {
  checkDrawingSize,
  convertDwg,
  DrawingImportError,
  drawingLimits,
  DWG_TIMEOUT_MS,
  LARGE_TIMEOUT_MS,
  MIB,
  type ImportErrorCode,
} from './dwg-import';

export type PreviewPhase = 'loading' | 'converting' | 'rendering';
export type PreviewErrorCode =
  | ImportErrorCode
  | 'file_type'
  | 'graphics'
  | 'empty'
  | 'binary'
  | 'preview';
export class PreviewError extends Error {
  constructor(public readonly code: PreviewErrorCode) {
    super(code);
  }
}
export type PreviewLayer = { name: string; color: number; visible: boolean };
export type Point = { x: number; y: number };
export type DwgPreview = {
  fit: () => void;
  zoom: (factor: number) => void;
  destroy: () => void;
  layers: () => PreviewLayer[];
  showLayer: (name: string, show: boolean) => void;
  /** Canvas pixel → drawing coordinate, snapped to the nearest visible vertex within `snapPx`. */
  pick: (canvas: Point, snapPx?: number) => { point: Point; snapped: boolean };
  /** Drawing coordinate → canvas pixel. */
  project: (point: Point) => Point;
  /** Called after every pan, zoom or resize. Returns an unsubscribe function. */
  onView: (listener: () => void) => () => void;
};

/** Local DWG → existing DWG worker → local DXF (or a local DXF directly) → view-only WebGL canvas. */
export async function openDwgPreview(
  file: File,
  container: HTMLElement,
  signal: AbortSignal,
  onPhase: (phase: PreviewPhase) => void
): Promise<DwgPreview> {
  const isDxf = /\.dxf$/i.test(file.name);
  if (!isDxf && !/\.dwg$/i.test(file.name)) throw new PreviewError('file_type');
  onPhase('loading');
  let dxf: File;
  if (isDxf) {
    checkDrawingSize('dxf', file.size, drawingLimits().dxf);
    // The WebGL reader is ASCII-only; binary DXF goes to the CADCraft engine instead.
    const head = new TextDecoder().decode(
      await file.slice(0, 18).arrayBuffer()
    );
    if (head === 'AutoCAD Binary DXF') throw new PreviewError('binary');
    dxf = file;
  } else {
    dxf = await convertDwg(
      file,
      signal,
      () => onPhase('converting'),
      drawingLimits()
    );
  }
  if (signal.aborted) throw new DrawingImportError('cancelled');
  onPhase('rendering');
  // No renderer, parser or GPU context is loaded until a valid DWG is selected.
  const { DxfViewer } = await import('dxf-viewer');
  if (signal.aborted) throw new DrawingImportError('cancelled');
  let viewer: InstanceType<typeof DxfViewer>;
  try {
    viewer = new DxfViewer(container, {
      autoResize: true,
      antialias: true,
      canvasWidth: container.clientWidth,
      canvasHeight: container.clientHeight,
      sceneOptions: { suppressPaperSpace: true },
    });
    if (!viewer.HasRenderer()) throw new Error('No renderer');
    viewer.SetClearColor(0x22282f); // Matches the existing online editor canvas.
  } catch {
    container.replaceChildren();
    throw new PreviewError('graphics');
  }

  let destroyed = false;
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    viewer.Destroy();
    container.replaceChildren();
  };
  const url = URL.createObjectURL(dxf);
  let cancel!: () => void;
  let timeout!: ReturnType<typeof setTimeout>;
  const interrupted = new Promise<never>((_, reject) => {
    cancel = () => {
      destroy();
      reject(new DrawingImportError('cancelled'));
    };
    signal.addEventListener('abort', cancel, { once: true });
    timeout = setTimeout(
      () => {
        destroy();
        reject(new DrawingImportError('timeout'));
      },
      dxf.size >= 16 * MIB ? LARGE_TIMEOUT_MS : DWG_TIMEOUT_MS
    );
  });
  try {
    await Promise.race([
      viewer.Load({
        url,
        fonts: [
          new URL(
            '/fonts/dwg-viewer/NotoSans-Regular.ttf',
            window.location.origin
          ).href,
        ],
        workerFactory: () =>
          new Worker(new URL('./dwg-viewer.worker.ts', import.meta.url), {
            type: 'module',
          }),
      }),
      interrupted,
    ]);
    if (signal.aborted) throw new DrawingImportError('cancelled');
    const bounds = viewer.GetBounds();
    if (!bounds || !Object.values(bounds).every(Number.isFinite))
      throw new PreviewError('empty');
    const canvas = viewer.GetCanvas();
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      isDxf ? 'DXF drawing preview' : 'DWG drawing preview'
    );
    const fit = () => {
      const origin = viewer.GetOrigin();
      viewer.FitView(
        bounds.minX - origin.x,
        bounds.maxX - origin.x,
        bounds.minY - origin.y,
        bounds.maxY - origin.y
      );
      viewer.Render();
    };
    fit();
    const origin = viewer.GetOrigin();
    const vertices = () => {
      // Scene-space vertices of visible, non-instanced geometry; block inserts are skipped.
      const out: Float32Array[] = [];
      viewer.GetScene().traverse((object) => {
        const geometry = (object as { geometry?: any }).geometry;
        if (!object.visible || !geometry || geometry.isInstancedBufferGeometry)
          return;
        const position = geometry.getAttribute?.('position');
        if (position?.itemSize === 2 && position.array instanceof Float32Array)
          out.push(position.array);
      });
      return out;
    };
    return {
      destroy,
      fit,
      layers: () =>
        [...viewer.GetLayers(true)].map(({ name, color, visible }) => ({
          name,
          color,
          visible,
        })),
      showLayer: (name, show) => {
        viewer.ShowLayer(name, show);
        viewer.Render();
      },
      pick: (at, snapPx = 10) => {
        const scene = viewer.CanvasToSceneCoord(at.x, at.y);
        const edge = viewer.CanvasToSceneCoord(at.x + snapPx, at.y);
        const radius = Math.abs(edge.x - scene.x);
        let best = radius * radius;
        let hit: Point | null = null;
        for (const array of vertices()) {
          for (let i = 0; i + 1 < array.length; i += 2) {
            const dx = array[i] - scene.x;
            const dy = array[i + 1] - scene.y;
            const d = dx * dx + dy * dy;
            if (d <= best) {
              best = d;
              hit = { x: array[i], y: array[i + 1] };
            }
          }
        }
        const point = hit ?? scene;
        return {
          point: { x: point.x + origin.x, y: point.y + origin.y },
          snapped: !!hit,
        };
      },
      project: (point) =>
        viewer.SceneToCanvasCoord(point.x - origin.x, point.y - origin.y),
      onView: (listener) => {
        viewer.Subscribe('viewChanged', listener);
        return () => {
          if (!destroyed) viewer.Unsubscribe('viewChanged', listener);
        };
      },
      zoom: (factor) => {
        const camera = viewer.GetCamera();
        const width = (camera.right - camera.left) / camera.zoom / factor;
        if (Number.isFinite(width) && width > 0) {
          viewer.SetView(camera.position.clone(), width);
          viewer.Render();
        }
      },
    };
  } catch (error) {
    destroy();
    if (error instanceof DrawingImportError || error instanceof PreviewError)
      throw error;
    throw new PreviewError('preview');
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', cancel);
    URL.revokeObjectURL(url);
  }
}

import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  File as FileIcon,
  Layers,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Ruler,
  Scan,
  Upload,
  X,
} from 'lucide-react';

import { ctaPrimary, ctaSecondary } from '@/lib/cta';
import { DrawingImportError, type SizeIssue } from '@/lib/dwg-format';
import {
  openDwgPreview,
  PreviewError,
  type DwgPreview,
  type Point,
  type PreviewLayer,
  type PreviewPhase,
} from '@/lib/dwg-preview';
import { trackToolOpen } from '@/lib/tool-events';
import { cn } from '@/lib/utils';

export type DwgViewerLabels = {
  uploadTitle: string;
  choose: string;
  change: string;
  edit: string;
  limits: string;
  empty: string;
  readOnly: string;
  canvas: string;
  fit: string;
  zoomIn: string;
  zoomOut: string;
  cancel: string;
  ready: string;
  cancelled: string;
  hint: string;
  fidelity: string;
  phases: Record<PreviewPhase, string>;
  errors: Record<string, string>;
  layers: string;
  showAll: string;
  hideAll: string;
  measure: string;
  measureHint: string;
  length: string;
  area: string;
  clear: string;
  sample: string;
};

const format = (value: number) =>
  // A room in millimetres is already over 1e7 square units.
  Math.abs(value) >= 1e12 || (value !== 0 && Math.abs(value) < 1e-3)
    ? value.toExponential(4)
    : Number(value.toFixed(4)).toLocaleString('en-US', {
        maximumFractionDigits: 4,
      });

function measurement(points: Point[]) {
  let length = 0;
  for (let i = 1; i < points.length; i++)
    length += Math.hypot(
      points[i].x - points[i - 1].x,
      points[i].y - points[i - 1].y
    );
  let twice = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    twice += a.x * b.y - b.x * a.y;
  }
  return { length, area: points.length >= 3 ? Math.abs(twice) / 2 : null };
}

export function DwgViewer({
  tool,
  labels,
  sizeError,
  onEdit,
  accept = '.dwg',
  sampleUrl,
}: {
  /** Tool page name in analytics, e.g. `dwg-viewer`. */
  tool: string;
  labels: DwgViewerLabels;
  sizeError: (issue: SizeIssue) => string;
  onEdit: (file: File) => void;
  accept?: string;
  /** A drawing on this site to try the viewer with. */
  sampleUrl?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const preview = useRef<DwgPreview | null>(null);
  const operation = useRef<AbortController | null>(null);
  const [phase, setPhase] = useState<PreviewPhase | null>(null);
  const [source, setSource] = useState<File | null>(null);
  const name = source?.name;
  const [ready, setReady] = useState(false);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [layers, setLayers] = useState<PreviewLayer[]>([]);
  const [layersOpen, setLayersOpen] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const [points, setPoints] = useState<Point[]>([]);
  const [, setViewTick] = useState(0);
  const press = useRef<{ x: number; y: number; id: number } | null>(null);

  useEffect(() => {
    if (!ready || !preview.current) return;
    return preview.current.onView(() => setViewTick((n) => n + 1));
  }, [ready]);

  useEffect(() => {
    if (!measuring) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPoints([]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [measuring]);

  useEffect(
    () => () => {
      const pending = operation.current;
      operation.current = null;
      pending?.abort();
      preview.current?.destroy();
      preview.current = null;
    },
    []
  );

  const open = async (file: File, sample = false) => {
    operation.current?.abort();
    preview.current?.destroy();
    preview.current = null;
    const controller = new AbortController();
    operation.current = controller;
    setError('');
    setReady(false);
    setLayers([]);
    setLayersOpen(false);
    setMeasuring(false);
    setPoints([]);
    setSource(file);
    setPhase('loading');
    const opening = trackToolOpen(tool, file, sample);
    try {
      const drawing = await openDwgPreview(
        file,
        container.current!,
        controller.signal,
        (next) => {
          if (operation.current === controller) setPhase(next);
        }
      );
      if (operation.current !== controller || controller.signal.aborted) {
        drawing.destroy();
        return;
      }
      preview.current = drawing;
      setLayers(drawing.layers());
      setReady(true);
      opening.success();
    } catch (cause) {
      if (operation.current !== controller) return;
      if (cause instanceof PreviewError && cause.code === 'binary') {
        opening.handoff();
        onEdit(file);
        return;
      }
      const code =
        cause instanceof DrawingImportError || cause instanceof PreviewError
          ? cause.code
          : 'preview';
      opening.failed(
        code,
        cause instanceof DrawingImportError ? cause.sizeIssue : undefined
      );
      setError(
        cause instanceof DrawingImportError && cause.sizeIssue
          ? sizeError(cause.sizeIssue)
          : code === 'cancelled'
            ? labels.cancelled
            : (labels.errors[code] ?? labels.errors.preview)
      );
    } finally {
      if (operation.current === controller) {
        setPhase(null);
        operation.current = null;
      }
    }
  };

  const openSample = async (url: string) => {
    setSampleLoading(true);
    setError('');
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(String(response.status));
      const file = new File([await response.blob()], url.split('/').pop()!);
      // The visitor may have picked their own drawing meanwhile.
      if (container.current && !operation.current && !preview.current)
        void open(file, true);
    } catch {
      setError(labels.errors.reader_failed ?? labels.errors.preview);
    } finally {
      setSampleLoading(false);
    }
  };

  return (
    <div
      data-dwg-viewer
      data-state={phase ?? (ready ? 'ready' : 'empty')}
      data-clarity-mask="true"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) void open(file);
      }}
      className={cn(
        'border-foreground/80 bg-background overflow-hidden border',
        dragging && 'ring-signal ring-2'
      )}
    >
      <input
        ref={input}
        type="file"
        accept={accept}
        className="sr-only"
        aria-label={labels.choose}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void open(file);
        }}
      />
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b px-3 py-2 sm:px-4">
        <p className="flex min-w-0 flex-1 items-center gap-2 truncate text-sm">
          <FileIcon className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{name || labels.empty}</span>
        </p>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            disabled={!ready || layers.length === 0}
            aria-expanded={layersOpen}
            aria-controls="viewer-layers"
            onClick={() => setLayersOpen((open) => !open)}
            className={cn(
              'flex h-10 items-center gap-2 border px-3 text-xs font-semibold disabled:opacity-35',
              layersOpen && 'bg-foreground text-background'
            )}
          >
            <Layers className="size-4" aria-hidden="true" />
            {labels.layers}
            {layers.length > 0 && (
              <span className="tabular-nums opacity-70">{layers.length}</span>
            )}
          </button>
          <button
            type="button"
            disabled={!ready}
            aria-pressed={measuring}
            onClick={() => {
              setMeasuring((on) => !on);
              setPoints([]);
            }}
            className={cn(
              'flex h-10 items-center gap-2 border px-3 text-xs font-semibold disabled:opacity-35',
              measuring && 'bg-foreground text-background'
            )}
          >
            <Ruler className="size-4" aria-hidden="true" />
            {labels.measure}
          </button>
          <button
            type="button"
            disabled={!ready}
            aria-label={labels.zoomOut}
            onClick={() => preview.current?.zoom(1 / 1.25)}
            className="flex size-10 items-center justify-center border disabled:opacity-35"
          >
            <Minus className="size-4" />
          </button>
          <button
            type="button"
            disabled={!ready}
            aria-label={labels.zoomIn}
            onClick={() => preview.current?.zoom(1.25)}
            className="flex size-10 items-center justify-center border disabled:opacity-35"
          >
            <Plus className="size-4" />
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => preview.current?.fit()}
            className="flex h-10 items-center gap-2 border px-3 text-xs font-semibold disabled:opacity-35"
          >
            <Scan className="size-4" />
            {labels.fit}
          </button>
        </div>
      </div>
      <p className="text-muted-foreground border-b px-4 py-2 text-xs leading-5">
        {labels.limits}
      </p>
      <div
        className={cn(
          'relative h-[clamp(240px,42vh,420px)]',
          ready || phase === 'rendering' ? 'bg-[#22282f]' : 'bg-sheet-grid'
        )}
      >
        <div
          ref={container}
          role="region"
          aria-label={labels.canvas}
          onPointerDown={(event) => {
            press.current = {
              x: event.clientX,
              y: event.clientY,
              id: event.pointerId,
            };
          }}
          onPointerUp={(event) => {
            const start = press.current;
            press.current = null;
            if (!measuring || !ready || !preview.current || !start) return;
            if (start.id !== event.pointerId || event.button !== 0) return;
            // A drag pans the drawing; only a click adds a point.
            if (
              Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5
            )
              return;
            const rect = event.currentTarget.getBoundingClientRect();
            const { point } = preview.current.pick({
              x: event.clientX - rect.left,
              y: event.clientY - rect.top,
            });
            setPoints((list) => [...list, point]);
          }}
          className={cn(
            'absolute inset-0 h-full w-full touch-none overflow-hidden [&_canvas]:block',
            measuring && 'cursor-crosshair'
          )}
        />
        {ready && measuring && points.length > 0 && preview.current && (
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {(() => {
              const projected = points.map((p) => preview.current!.project(p));
              const path = projected.map((p) => `${p.x},${p.y}`).join(' ');
              return (
                <>
                  {projected.length >= 3 && (
                    <polygon
                      points={path}
                      fill="rgb(250 204 21 / 0.12)"
                      stroke="none"
                    />
                  )}
                  <polyline
                    points={path}
                    fill="none"
                    stroke="#facc15"
                    strokeWidth={2}
                  />
                  {projected.map((p, i) => (
                    <circle
                      key={i}
                      cx={p.x}
                      cy={p.y}
                      r={4}
                      fill="#22282f"
                      stroke="#facc15"
                      strokeWidth={2}
                    />
                  ))}
                </>
              );
            })()}
          </svg>
        )}
        {ready && measuring && (
          <div
            role="status"
            className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] space-y-1 bg-black/75 px-3 py-2 text-xs text-white"
          >
            {points.length === 0 ? (
              <p>{labels.measureHint}</p>
            ) : (
              (() => {
                const { length, area } = measurement(points);
                const last = points[points.length - 1];
                return (
                  <>
                    <p className="font-mono tabular-nums">
                      X {format(last.x)} · Y {format(last.y)}
                    </p>
                    {points.length > 1 && (
                      <p className="font-mono tabular-nums">
                        {labels.length}: {format(length)}
                      </p>
                    )}
                    {area !== null && (
                      <p className="font-mono tabular-nums">
                        {labels.area}: {format(area)}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => setPoints([])}
                      className="underline underline-offset-4"
                    >
                      {labels.clear}
                    </button>
                  </>
                );
              })()
            )}
          </div>
        )}
        {ready && layersOpen && layers.length > 0 && (
          <div
            id="viewer-layers"
            className="bg-background absolute top-2 right-2 bottom-2 flex w-64 max-w-[calc(100%-1rem)] flex-col border shadow-lg"
          >
            <div className="flex items-center justify-between gap-2 border-b px-3 py-2 text-xs font-semibold">
              <span>
                {labels.layers} ({layers.length})
              </span>
              <button
                type="button"
                aria-label={labels.cancel}
                onClick={() => setLayersOpen(false)}
                className="flex size-7 items-center justify-center"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex gap-3 border-b px-3 py-2 text-xs">
              {[true, false].map((show) => (
                <button
                  key={String(show)}
                  type="button"
                  onClick={() => {
                    for (const layer of layers)
                      preview.current?.showLayer(layer.name, show);
                    setLayers((list) =>
                      list.map((layer) => ({ ...layer, visible: show }))
                    );
                  }}
                  className="underline underline-offset-4"
                >
                  {show ? labels.showAll : labels.hideAll}
                </button>
              ))}
            </div>
            <ul className="min-h-0 flex-1 overflow-y-auto py-1 text-sm">
              {layers.map((layer) => (
                <li key={layer.name}>
                  <label className="hover:bg-muted flex cursor-pointer items-center gap-2 px-3 py-1.5">
                    <input
                      type="checkbox"
                      checked={layer.visible}
                      onChange={(event) => {
                        const show = event.currentTarget.checked;
                        preview.current?.showLayer(layer.name, show);
                        setLayers((list) =>
                          list.map((item) =>
                            item.name === layer.name
                              ? { ...item, visible: show }
                              : item
                          )
                        );
                      }}
                    />
                    <span
                      className="size-3 shrink-0 border"
                      style={{
                        backgroundColor: `#${layer.color.toString(16).padStart(6, '0')}`,
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{layer.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        )}
        {!ready && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-5 text-center">
            {phase ? (
              <>
                <Loader2
                  className="text-muted-foreground size-7 animate-spin"
                  aria-hidden="true"
                />
                <p
                  role="status"
                  className={cn(
                    'text-sm',
                    phase === 'rendering' && 'text-white'
                  )}
                >
                  {labels.phases[phase]}
                </p>
                <button
                  type="button"
                  onClick={() => operation.current?.abort()}
                  className={cn(
                    'text-sm underline underline-offset-4',
                    phase === 'rendering' && 'text-white'
                  )}
                >
                  {labels.cancel}
                </button>
              </>
            ) : (
              <>
                <Upload
                  className="text-muted-foreground size-7"
                  aria-hidden="true"
                />
                <p className="font-display text-xl font-semibold">
                  {labels.uploadTitle}
                </p>
                <button
                  type="button"
                  onClick={() => input.current?.click()}
                  className={cn(ctaPrimary, 'h-11 px-5 text-sm')}
                >
                  <Upload className="size-4" />
                  {labels.choose}
                </button>
                {sampleUrl && (
                  <button
                    type="button"
                    disabled={sampleLoading}
                    onClick={() => void openSample(sampleUrl)}
                    className="text-sm underline underline-offset-4 disabled:opacity-50"
                  >
                    {labels.sample}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
      {ready && source && (
        <div className="flex flex-wrap justify-end gap-2 border-t px-4 py-3 text-sm">
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={cn(ctaSecondary, 'h-10 px-3 text-xs')}
          >
            {labels.change}
          </button>
          <button
            type="button"
            onClick={() => onEdit(source)}
            className={cn(ctaPrimary, 'h-10 px-3 text-xs')}
          >
            <Pencil className="size-4" aria-hidden="true" />
            {labels.edit}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-destructive border-t px-4 py-3 text-sm">
          {error}
        </p>
      )}
      {ready && (
        <div className="space-y-1 border-t px-4 py-3 text-sm">
          <p role="status" className="flex items-center gap-2">
            <CheckCircle2 className="size-4" />
            {labels.ready} · {labels.readOnly}
          </p>
          <p className="text-muted-foreground">{labels.hint}</p>
          <p className="text-muted-foreground text-xs leading-5">
            {labels.fidelity}
          </p>
        </div>
      )}
    </div>
  );
}

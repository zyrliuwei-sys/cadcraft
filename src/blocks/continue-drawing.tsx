import { useEffect, useState } from 'react';
import { ArrowRight, History } from 'lucide-react';

import { useRouter } from '@/core/i18n/navigation';
import { listDrawings, type StoredDrawing } from '@/lib/drawing-store';
import { setEditorHandoff } from '@/lib/editor-handoff';
import { ago } from '@/lib/relative-time';
import { track } from '@/lib/track';
import { m } from '@/paraglide/messages.js';

/**
 * Homepage shortcut back to the last drawing auto-saved in this browser.
 * Renders nothing for visitors who have none.
 */
export function ContinueDrawing() {
  const router = useRouter();
  const [drawing, setDrawing] = useState<StoredDrawing | null>(null);

  useEffect(() => {
    let active = true;
    void listDrawings().then(([latest]) => {
      if (!active || !latest) return;
      setDrawing(latest);
      track('home_continue_view');
    });
    return () => {
      active = false;
    };
  }, []);

  if (!drawing) return null;
  return (
    <button
      type="button"
      data-clarity-mask="true"
      onClick={() => {
        track('home_continue_click');
        setEditorHandoff(drawing);
        router.push('/online');
      }}
      className="group bg-background hover:border-foreground flex min-h-11 w-full items-center gap-2.5 border px-3 py-2 text-left text-sm transition-colors"
    >
      <History className="text-signal-ink size-4 shrink-0" aria-hidden />
      {/* w-0 + grow: a long file name must not widen the buttons above. */}
      <span className="w-0 grow">
        <span className="block font-semibold">{m['home.hero.continue']()}</span>
        <span className="text-muted-foreground flex gap-1.5 text-xs">
          <span className="truncate">{drawing.name}</span>
          <span className="shrink-0">· {ago(drawing.savedAt)}</span>
        </span>
      </span>
      <ArrowRight
        className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </button>
  );
}

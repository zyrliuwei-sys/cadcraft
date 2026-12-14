import type { StoredDrawing } from './drawing-store';

/**
 * Carries a drawing from another page into /online: a file picked on a viewer
 * or converter page, or a drawing auto-saved earlier in this browser (which
 * keeps saving into the same entry). In memory only: the navigation is
 * client-side, so nothing is uploaded or stored again.
 */
export type EditorHandoff = File | StoredDrawing;

let pending: EditorHandoff | null = null;

export function setEditorHandoff(drawing: EditorHandoff) {
  pending = drawing;
}

export function takeEditorHandoff() {
  const drawing = pending;
  pending = null;
  return drawing;
}

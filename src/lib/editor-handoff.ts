/**
 * Carries a drawing from a viewer/converter page into /online. In memory only:
 * the navigation is client-side, so nothing is uploaded or stored.
 */
export type EditorHandoff = {
  file: File;
  /** Set for a starter copy (e.g. `block:door-800`), which opens like a template. */
  template?: string;
};

let pending: EditorHandoff | null = null;

export function setEditorHandoff(file: File, template?: string) {
  pending = { file, template };
}

export function takeEditorHandoff() {
  const handoff = pending;
  pending = null;
  return handoff;
}

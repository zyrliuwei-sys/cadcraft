/**
 * Carries a drawing from a viewer/converter page into /online. In memory only:
 * the navigation is client-side, so nothing is uploaded or stored.
 */
let pending: File | null = null;

export function setEditorHandoff(file: File) {
  pending = file;
}

export function takeEditorHandoff() {
  const file = pending;
  pending = null;
  return file;
}

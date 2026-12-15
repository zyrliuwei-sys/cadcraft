import { m } from '@/paraglide/messages.js';

/** Labels for the viewer's layer and measure tools, shared by the DWG and DXF pages. */
export function viewerToolLabels() {
  return {
    layers: m['cad.viewer.layers'](),
    showAll: m['cad.viewer.show_all'](),
    hideAll: m['cad.viewer.hide_all'](),
    measure: m['cad.viewer.measure'](),
    measureHint: m['cad.viewer.measure_hint'](),
    length: m['cad.viewer.length'](),
    area: m['cad.viewer.area'](),
    clear: m['cad.viewer.clear'](),
  };
}

import { m } from '@/paraglide/messages.js';

/**
 * The site's own "Floor plan" starter template (lib/drawing-templates), written
 * out as DWG 2018 with acadrust and as DXF. 10 × 7.2 m, in millimetres.
 */
export const sampleDwg = '/examples/viewer/sample-floor-plan.dwg';
export const sampleDxf = '/examples/viewer/sample-floor-plan.dxf';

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
    sample: m['cad.viewer.sample'](),
  };
}

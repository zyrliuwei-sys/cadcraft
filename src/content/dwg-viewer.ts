import { MAX_DWG_BYTES, MAX_DXF_BYTES } from '@/lib/dwg-format';
import { faqAnswerText } from '@/lib/faq-links';

const limit = MAX_DWG_BYTES / (1024 * 1024);
const dxfLimit = MAX_DXF_BYTES / (1024 * 1024);

// English-only tool copy. File limits come from the same converter as /online.
export const dwgViewerCopy = {
  title: 'Free DWG Viewer Online — Open DWG Files, No Sign-In',
  description:
    'Open and view DWG files online for free, with no upload or sign-up. Turn layers on and off, measure distances and areas, then edit in the online editor.',
  h1: 'Free online DWG viewer',
  lead: 'Open a DWG file in your browser, check its layers and measure lengths and areas. The file stays on your device.',
  uploadTitle: 'Drop a DWG file here',
  choose: 'Choose DWG file',
  change: 'Choose another DWG',
  limits: `Up to ${limit} MB per DWG. No upload or sign-in.`,
  empty: 'No drawing selected',
  readOnly: 'Read-only preview',
  canvas: 'DWG drawing preview. Drag to pan; scroll or pinch to zoom.',
  fit: 'Fit drawing',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  cancel: 'Cancel',
  ready: 'Preview ready',
  cancelled: 'Opening cancelled. Choose a DWG to try again.',
  hint: 'Drag to pan · Scroll or pinch to zoom',
  fidelity:
    '2D model-space preview. Fonts, layouts and unsupported objects may differ; keep the original DWG.',
  phases: {
    loading: 'Loading the local DWG reader…',
    converting: 'Reading your DWG on this device…',
    rendering: 'Preparing the drawing preview…',
  },
  errors: {
    file_type: 'Choose a .dwg file to view.',
    too_large: `This drawing exceeds the browser limit (${limit} MB DWG / ${dxfLimit} MB converted DXF). Try a smaller drawing or the desktop app.`,
    invalid: 'This is not a valid DWG file, or the file is incomplete.',
    version:
      'This DWG revision is not supported here. R12 (AC1009) and older files cannot be opened.',
    conversion:
      'This DWG could not be converted. The file may be damaged or contain unsupported objects.',
    reader_failed:
      'The local reader could not load. Check your connection and try again.',
    timeout:
      'The drawing took too long to open. Try a smaller drawing or the desktop app.',
    graphics:
      'The viewer needs WebGL2 graphics. Try a current desktop browser with hardware acceleration.',
    empty:
      'No previewable 2D geometry was found. This file may contain only unsupported objects or paper-space content.',
    preview:
      'The preview could not be rendered. Try another drawing or use the desktop app.',
  },
};

// Codes and format labels mirror /blog/how-to-open-dwg-file, including its caveats.
export const dwgViewerVersions = [
  ['AC1009 or lower', 'R12 and earlier', 'Not supported'],
  ['AC1012', 'R13', 'Listed support; not fully tested'],
  ['AC1014', 'R14', 'Listed support; not fully tested'],
  ['AC1015', '2000', 'Supported for preview'],
  ['AC1018', '2004', 'Supported for preview'],
  ['AC1021', '2007', 'Supported for preview'],
  ['AC1024', '2010', 'Supported for preview'],
  ['AC1027', '2013', 'Supported for preview'],
  ['AC1032', '2018', 'Supported for preview'],
];

export const dwgViewerSteps = [
  'Choose a DWG file, or drop it on the viewer. No file at hand? Select “Try a sample drawing” to open a small floor plan.',
  'Drag to move around the drawing and scroll or pinch to zoom. “Fit drawing” brings everything back into view.',
  'Open “Layers” to hide what you don’t need, such as dimensions or furniture.',
  'Select “Measure” and click points: two give a length, three or more also give the area.',
  'Need to change something? “Edit in the online editor” opens the same file for editing, and you can save the result as DXF.',
];

export const dwgViewerFaq: [string, string][] = [
  [
    'How can I open a DWG file online without AutoCAD?',
    'Choose the file in the viewer at the top of this page. It opens in your browser without AutoCAD, an Autodesk account or any installation. [How to open a DWG file](/blog/how-to-open-dwg-file) compares this with the free desktop options.',
  ],
  [
    'Do I need to sign in or create an account?',
    'No. The DWG viewer works without a login, an email address or a trial. The drawing stays on your device.',
  ],
  [
    'Which DWG versions can I open?',
    'The browser reader accepts DWG R13 through the 2018 format (AC1012–AC1032). R13/R14 support is listed but not fully tested. R12 (AC1009) and earlier files are not supported. Conversion fidelity depends on the drawing’s entities, fonts and objects.',
  ],
  [
    'Will my drawing be uploaded to a server?',
    `No. Your DWG is converted and previewed on this device; the file is not uploaded or saved to an account. The browser downloads the reader, viewer and font assets. The DWG and converted DXF limits depend on your device, as in the online editor.`,
  ],
  [
    'Can I use the DWG viewer on a phone?',
    'You can try a small drawing in a current mobile browser with WebAssembly and WebGL2 support. Drag to pan and pinch to zoom. Memory and graphics support vary by device; a desktop browser is recommended for larger or complex drawings.',
  ],
  [
    'Can I turn layers off or measure a distance?',
    'Yes. After the drawing opens, use Layers to switch individual layers on and off, and Measure to click points: the viewer shows the length of the path and, from three points, the enclosed area. Points snap to nearby line ends. Values are in drawing units, so check the drawing’s units before relying on them.',
  ],
  [
    'Can I open a DXF file here?',
    'This page opens DWG only. Use the [DXF viewer](/dxf-viewer) for DXF files; it has the same layer and measuring tools.',
  ],
  [
    'Can I edit a DWG directly in this browser viewer?',
    'This page is for viewing only. To modify geometry or save a copy, use the [online editor](/online), which imports DWG locally and edits/saves DXF copies. Use the [desktop download](/download) for the desktop DWG workflow.',
  ],
];

export function dwgViewerFaqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: dwgViewerFaq.map(([question, answer]) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: faqAnswerText(answer) },
    })),
  };
}

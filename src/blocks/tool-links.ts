import { m } from '@/paraglide/messages.js';

/** Browser file tools and the block library, listed in the header menu and the footer. */
export const toolLinks = () => [
  { href: '/dwg-viewer', label: m['cad.nav.dwg_viewer']() },
  { href: '/dxf-viewer', label: m['cad.nav.dxf_viewer']() },
  { href: '/dwg-to-pdf', label: m['cad.nav.dwg_to_pdf']() },
  { href: '/cad-blocks', label: m['cad.nav.cad_blocks']() },
];

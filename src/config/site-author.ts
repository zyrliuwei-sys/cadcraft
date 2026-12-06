import { envConfigs } from '@/config';
import { SITE_URL } from '@/config/site-url';

const name = envConfigs.site_author_name.trim() || 'ben';
const customBiography = envConfigs.site_author_biography.trim();

export const siteAuthor = {
  name,
  biography:
    customBiography ||
    `I’m ${name}, the independent maintainer of cadcraft.org. My work on this guide focuses on checking release links, documenting installation steps and preserving reproducible CADCraft examples. I want readers to be able to distinguish the upstream software, this hosted browser edition and optional cloud features without guessing. I use the official GitHub releases, tagged project documentation and recorded CLI tests as sources, and make limitations explicit when a workflow is still experimental. CADCraft itself is developed by the ArtCraft team; I do not represent ArtCraft or Autodesk. For corrections, questions or feedback about this guide, contact support@cadcraft.org.`,
  /** Italian translation of the default biography; empty when the owner supplied a custom one. */
  biographyIt: customBiography
    ? ''
    : `Sono ${name}, il curatore indipendente di cadcraft.org. Il mio lavoro su questa guida consiste nel controllare i link alle versioni, documentare i passaggi di installazione e conservare esempi di CADCraft riproducibili. Voglio che chi legge possa distinguere senza dover indovinare il software originale, questa edizione per browser ospitata sul sito e le funzioni cloud opzionali. Uso come fonti le versioni ufficiali su GitHub, la documentazione del progetto contrassegnata da tag e test registrati della CLI, e indico chiaramente i limiti quando un flusso di lavoro è ancora sperimentale. CADCraft è sviluppato dal team ArtCraft; non rappresento ArtCraft né Autodesk. Per correzioni, domande o commenti su questa guida, scrivi a support@cadcraft.org.`,
  email: 'support@cadcraft.org',
};

export function siteAuthorJsonLd() {
  if (!siteAuthor.name) return undefined;
  return {
    '@type': 'Person',
    name: siteAuthor.name,
    url: `${SITE_URL}/about`,
  };
}

import { envConfigs } from '@/config';
import { SITE_URL } from '@/config/site-url';

const name = envConfigs.site_author_name.trim() || 'cadcraft.org team';
const customBiography = envConfigs.site_author_biography.trim();

export const siteAuthor = {
  name,
  biography:
    customBiography ||
    `cadcraft.org is run by a professional team. Our work on this guide focuses on checking release links, documenting installation steps and preserving reproducible CADCraft examples. We want readers to be able to distinguish the upstream software, this hosted browser edition and optional cloud features without guessing. We use the official GitHub releases, tagged project documentation and recorded CLI tests as sources, and make limitations explicit when a workflow is still experimental. For corrections, questions or feedback about this guide, contact support@cadcraft.org.`,
  /** Italian translation of the default biography; empty when the owner supplied a custom one. */
  biographyIt: customBiography
    ? ''
    : `cadcraft.org è curato da un team professionale. Il nostro lavoro su questa guida consiste nel controllare i link alle versioni, documentare i passaggi di installazione e conservare esempi di CADCraft riproducibili. Vogliamo che chi legge possa distinguere senza dover indovinare il software originale, questa edizione per browser ospitata sul sito e le funzioni cloud opzionali. Usiamo come fonti le versioni ufficiali su GitHub, la documentazione del progetto contrassegnata da tag e test registrati della CLI, e indichiamo chiaramente i limiti quando un flusso di lavoro è ancora sperimentale. Per correzioni, domande o commenti su questa guida, scrivi a support@cadcraft.org.`,
  /** Brazilian Portuguese translation of the default biography; empty when the owner supplied a custom one. */
  biographyPt: customBiography
    ? ''
    : `O cadcraft.org é mantido por uma equipe profissional. Nosso trabalho neste guia é conferir os links das versões, documentar os passos de instalação e preservar exemplos reproduzíveis do CADCraft. Queremos que quem lê consiga distinguir, sem adivinhar, o software original, esta edição hospedada para navegador e os recursos opcionais de nuvem. Usamos como fontes as versões oficiais no GitHub, a documentação do projeto marcada com tags e testes registrados da CLI, e deixamos claros os limites quando um fluxo de trabalho ainda é experimental. Para correções, dúvidas ou comentários sobre este guia, escreva para support@cadcraft.org.`,
  email: 'support@cadcraft.org',
  /** Localized heading for the team card on the about page. */
  teamName: {
    en: 'The cadcraft.org team',
    'it-IT': 'Il team di cadcraft.org',
    'pt-BR': 'Equipe do cadcraft.org',
    'de-DE': 'Das Team von cadcraft.org',
    'ko-KR': 'cadcraft.org 팀',
    zh: 'cadcraft.org 团队',
  } as Record<string, string>,
};

export function siteAuthorJsonLd() {
  if (!siteAuthor.name) return undefined;
  return {
    '@type': 'Organization',
    name: siteAuthor.name,
    url: `${SITE_URL}/about`,
  };
}

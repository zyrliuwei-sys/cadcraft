import { italianDwgToPdf } from './localized-dwg-to-pdf.it';
import { portugueseDwgToPdf } from './localized-dwg-to-pdf.pt';

const byLocale: Record<string, typeof italianDwgToPdf> = {
  'it-IT': italianDwgToPdf,
  'pt-BR': portugueseDwgToPdf,
};

export const localizedDwgToPdf = (locale: string) => byLocale[locale];

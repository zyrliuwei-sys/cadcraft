import { pricingCatalog } from './pricing';

const usd = (cents: number) => `$${cents / 100}`;

// Presentation only: checkout, subscription prices and payment logic stay in
// the existing authoritative catalog and are not changed by this module.
export const cadcraftPriceText = {
  monthly: usd(pricingCatalog.cad_pro_monthly.priceInCents),
  yearly: usd(pricingCatalog.cad_pro_yearly.priceInCents),
  annualMonthly: usd(pricingCatalog.cad_pro_monthly.priceInCents * 12),
  yearlyMonthly: usd(
    Math.round(pricingCatalog.cad_pro_yearly.priceInCents / 12)
  ),
};

const italianUsd = new Intl.NumberFormat('it-IT', {
  style: 'currency',
  currency: 'USD',
  currencyDisplay: 'code',
});

export const formatItalianUsd = (cents: number) =>
  italianUsd.format(cents / 100);

const localUsd: Record<string, Intl.NumberFormat> = {
  'it-IT': italianUsd,
  'pt-BR': new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'USD',
  }),
};

/** Localized USD formatter for translated pricing pages; undefined = English `$4.9`. */
export function localUsdFormatter(locale: string) {
  const format = localUsd[locale];
  return format ? (cents: number) => format.format(cents / 100) : undefined;
}

export function cadcraftPriceTextFor(locale: string) {
  const format = localUsdFormatter(locale);
  return format
    ? {
        monthly: format(pricingCatalog.cad_pro_monthly.priceInCents),
        yearly: format(pricingCatalog.cad_pro_yearly.priceInCents),
        annualMonthly: format(pricingCatalog.cad_pro_monthly.priceInCents * 12),
        yearlyMonthly: format(
          Math.round(pricingCatalog.cad_pro_yearly.priceInCents / 12)
        ),
      }
    : cadcraftPriceText;
}

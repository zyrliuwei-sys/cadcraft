import { pricingCatalog } from './pricing';

const usd = (cents: number) => `$${cents / 100}`;

// Presentation only: checkout, subscription prices and payment logic stay in
// the existing authoritative catalog and are not changed by this module.
export const cadcraftPriceText = {
  monthly: usd(pricingCatalog.cad_pro_monthly.priceInCents),
  yearly: usd(pricingCatalog.cad_pro_yearly.priceInCents),
  annualMonthly: usd(pricingCatalog.cad_pro_monthly.priceInCents * 12),
};

const italianUsd = new Intl.NumberFormat('it-IT', {
  style: 'currency',
  currency: 'USD',
  currencyDisplay: 'code',
});

export const formatItalianUsd = (cents: number) =>
  italianUsd.format(cents / 100);

export function cadcraftPriceTextFor(locale: string) {
  return locale === 'it-IT'
    ? {
        monthly: formatItalianUsd(pricingCatalog.cad_pro_monthly.priceInCents),
        yearly: formatItalianUsd(pricingCatalog.cad_pro_yearly.priceInCents),
        annualMonthly: formatItalianUsd(
          pricingCatalog.cad_pro_monthly.priceInCents * 12
        ),
      }
    : cadcraftPriceText;
}

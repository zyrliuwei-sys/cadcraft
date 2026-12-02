import { cadcraftPriceTextFor } from '@/config/cadcraft-pricing';
import { m } from '@/paraglide/messages.js';
import type { Locale } from '@/paraglide/runtime.js';

export function cadcraftPricingFaq(locale: Locale) {
  const options = { locale };
  return [
    [m['cad.pricing.q1']({}, options), m['cad.pricing.a1']({}, options)],
    [m['cad.pricing.q2']({}, options), m['cad.pricing.a2']({}, options)],
    [m['cad.pricing.q3']({}, options), m['cad.pricing.a3']({}, options)],
    [
      m['cad.pricing.q4']({}, options),
      m['cad.pricing.a4'](cadcraftPriceTextFor(locale), options),
    ],
  ];
}

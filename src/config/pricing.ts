/**
 * Authoritative pricing catalog.
 *
 * The checkout API uses this as the SOURCE OF TRUTH for price/credits/duration.
 * Any price, credits, or plan info sent by the client is IGNORED — only the
 * product_id is honored, and everything else is looked up here.
 *
 * To change pricing, edit this file and redeploy. Admin UI cannot alter prices.
 */

import { PaymentInterval, PaymentType } from '@/core/payment/types';

export type PricingPlanInfo = {
  name: string;
  interval: PaymentInterval;
  intervalCount: number;
};

export type PricingProduct = {
  productId: string;
  productName: string;
  planName: string;
  description: string;
  type: PaymentType;
  priceInCents: number;
  currency: string;
  credits: number;
  creditsValidDays?: number;
  plan?: PricingPlanInfo;
};

/** Keys MUST match what the pricing UI sends as product_id. */
export const pricingCatalog: Record<string, PricingProduct> = {
  // CADCraft Online Pro: cloud drawings, no credits. First prices, set
  // 2026-10-20 for a mostly IT/IN/BR/DE audience — compare paid orders/day.
  cad_pro_monthly: {
    productId: 'cad_pro_monthly',
    productName: 'CADCraft Online Pro',
    planName: 'Pro Monthly',
    description: 'CADCraft Online Pro (monthly)',
    type: PaymentType.SUBSCRIPTION,
    priceInCents: 490,
    currency: 'usd',
    credits: 0,
    plan: { name: 'Pro', interval: PaymentInterval.MONTH, intervalCount: 1 },
  },
  cad_pro_yearly: {
    productId: 'cad_pro_yearly',
    productName: 'CADCraft Online Pro',
    planName: 'Pro Yearly',
    description: 'CADCraft Online Pro (yearly)',
    type: PaymentType.SUBSCRIPTION,
    priceInCents: 2900,
    currency: 'usd',
    credits: 0,
    plan: { name: 'Pro', interval: PaymentInterval.YEAR, intervalCount: 1 },
  },
  // AI drawing credits: 100 credits = US$1 (src/config/ai-cad.ts).
  cad_credits_500: {
    productId: 'cad_credits_500',
    productName: 'CADCraft AI credits',
    planName: '500 AI credits',
    description: '500 credits for AI drawings, no expiry',
    type: PaymentType.ONE_TIME,
    priceInCents: 499,
    currency: 'usd',
    credits: 500,
  },
  cad_credits_1500: {
    productId: 'cad_credits_1500',
    productName: 'CADCraft AI credits',
    planName: '1,500 AI credits',
    description: '1,500 credits for AI drawings, no expiry',
    type: PaymentType.ONE_TIME,
    priceInCents: 1299,
    currency: 'usd',
    credits: 1500,
  },
  cad_credits_4000: {
    productId: 'cad_credits_4000',
    productName: 'CADCraft AI credits',
    planName: '4,000 AI credits',
    description: '4,000 credits for AI drawings, no expiry',
    type: PaymentType.ONE_TIME,
    priceInCents: 2999,
    currency: 'usd',
    credits: 4000,
  },
};

export function getPricingProduct(productId: string): PricingProduct | null {
  if (!productId) return null;
  return Object.hasOwn(pricingCatalog, productId)
    ? pricingCatalog[productId]
    : null;
}

export function listPricingProducts(): PricingProduct[] {
  return Object.values(pricingCatalog);
}

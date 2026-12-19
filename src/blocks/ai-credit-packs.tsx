import {
  AI_CAD_PACKS,
  AI_CAD_RECOMMENDED_PACK,
  aiCadDrawings,
} from '@/config/ai-cad';
import { m } from '@/paraglide/messages.js';
import { catalogPlan } from '@/hooks/use-checkout';
import { CreditPacks } from '@/components/credit-packs';
import type { PricingPlan } from '@/components/pricing-table';

/** AI drawing credit packs, for the AI panel and the pricing page. */
export function AiCreditPacks({
  compact,
  busy,
  onBuy,
}: {
  compact?: boolean;
  busy: boolean;
  onBuy: (pack: PricingPlan) => void;
}) {
  const packs = AI_CAD_PACKS.flatMap((id) => {
    const plan = catalogPlan(id);
    if (!plan) return [];
    const drawings = aiCadDrawings(plan.credits ?? 0);
    const recommended = id === AI_CAD_RECOMMENDED_PACK;
    return {
      ...plan,
      description: compact
        ? m['cad.ai.pack_parts'](drawings)
        : m['cad.ai.pack_estimate'](drawings),
      featured: recommended,
      badge: recommended ? m['cad.ai.pack_recommended']() : undefined,
      buttonText: m['cad.ai.pack_buy'](),
    };
  });
  return (
    <CreditPacks packs={packs} compact={compact} busy={busy} onBuy={onBuy} />
  );
}

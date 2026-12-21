import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

import { useRouter } from '@/core/i18n/navigation';
import { AI_CAD_FREE_DRAWINGS } from '@/config/ai-cad';
import { localUsdFormatter } from '@/config/cadcraft-pricing';
import { pricingCatalog } from '@/config/pricing';
import { ctaPrimary } from '@/lib/cta';
import { pageLanguagePath } from '@/lib/site-languages';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { useCheckout } from '@/hooks/use-checkout';
import { usePublicConfig } from '@/hooks/use-public-config';
import { AiCreditPacks } from '@/blocks/ai-credit-packs';
import { PageHero } from '@/blocks/cad-doc';
import {
  PricingTable,
  type PricingGroup,
  type PricingPlan,
} from '@/components/pricing-table';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { cadcraftPricingFaq } from '@/content/cadcraft-pricing-faq';

// $4.9 rather than $4.90; whole dollars stay $29.
function usd(cents: number) {
  return `$${(cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

const FREE_ID = 'free';

export function CadPricingPage() {
  const router = useRouter();
  const locale = getLocale();
  const { data: config } = usePublicConfig();
  // The server never renders this section, so wait for the mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const aiEnabled = mounted && config?.ai_cad_enabled === 'true';
  const formatPrice = localUsdFormatter(locale) ?? usd;
  const { checkout, modal, busy, resumePlan, continueCheckout } = useCheckout({
    backTo: pageLanguagePath('/pricing', locale),
    resume: true,
    returnTo: `${pageLanguagePath('/online', locale)}?pro=welcome`,
  });

  // Credits bring the buyer back to AI drawing, not to the Pro welcome.
  const credits = useCheckout({
    backTo: pageLanguagePath('/pricing', locale),
    returnTo: `${pageLanguagePath('/online', locale)}?ai=1`,
    source: 'ai_credits',
  });

  const freePlan: PricingPlan = {
    id: FREE_ID,
    name: m['cad.pricing.free'](),
    description: m['cad.pricing.free_desc'](),
    price: formatPrice(0),
    buttonText: m['cad.pricing.free_cta'](),
    features: [
      m['cad.pricing.f_editor'](),
      m['cad.pricing.f_autosave'](),
      m['cad.pricing.f_export'](),
      m['cad.pricing.f_desktop'](),
    ],
  };

  const proFeatures = [
    m['cad.pricing.f_everything'](),
    m['cad.pricing.f_cloud'](),
    m['cad.pricing.f_unlimited'](),
    m['cad.pricing.f_history'](),
    m['cad.pricing.f_share'](),
  ];

  function pro(productId: string): PricingPlan {
    const product = pricingCatalog[productId];
    const monthly = pricingCatalog.cad_pro_monthly.priceInCents;
    const yearly = product.plan?.interval === 'year';
    return {
      id: productId,
      name: m['cad.pricing.pro'](),
      description: yearly
        ? m['cad.pricing.billed_yearly']({
            price: formatPrice(product.priceInCents),
          })
        : m['cad.pricing.pro_desc'](),
      price: formatPrice(
        yearly ? Math.round(product.priceInCents / 12) : product.priceInCents
      ),
      originalPrice: yearly ? formatPrice(monthly) : undefined,
      interval: m['cad.pricing.per_month'](),
      featured: true,
      badge: yearly ? m['cad.pricing.save']() : undefined,
      buttonText: m['cad.pricing.pro_cta'](),
      features: proFeatures,
      productId,
      productName: product.productName,
      priceInCents: product.priceInCents,
      currency: product.currency,
      credits: product.credits,
      plan: product.plan,
    };
  }

  const groups: PricingGroup[] = [
    {
      key: 'yearly',
      label: m['cad.pricing.yearly'](),
      badge: m['cad.pricing.save'](),
      plans: [freePlan, pro('cad_pro_yearly')],
    },
    {
      key: 'monthly',
      label: m['cad.pricing.monthly'](),
      plans: [freePlan, pro('cad_pro_monthly')],
    },
  ];

  const faq = cadcraftPricingFaq(locale);

  return (
    <>
      <PageHero
        eyebrow={m['cad.pricing.eyebrow']()}
        title={m['cad.pricing.title']()}
        lead={m['cad.pricing.lead']()}
      />

      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:py-20">
        {resumePlan && (
          <div
            className="bg-muted/30 mb-8 flex flex-wrap items-center justify-between gap-4 border p-5"
            role="status"
          >
            <p className="text-sm">
              {m['common.pricing.resume_selected']({
                plan: resumePlan.name,
                price: resumePlan.price,
              })}
            </p>
            <button
              type="button"
              className={ctaPrimary}
              disabled={busy}
              onClick={continueCheckout}
            >
              {busy && <Loader2 className="size-4 animate-spin" />}
              {busy
                ? m['common.pricing.resuming']()
                : m['common.pricing.continue_checkout']()}
            </button>
          </div>
        )}
        <PricingTable
          key={resumePlan?.productId ?? 'default'}
          checkoutPending={busy}
          groups={groups}
          defaultGroup={
            resumePlan?.plan?.interval === 'month' ? 'monthly' : 'yearly'
          }
          onCheckout={(plan) =>
            plan.id === FREE_ID ? router.push('/online') : checkout(plan)
          }
        />
        <p className="text-muted-foreground mx-auto mt-10 max-w-2xl text-center text-sm leading-relaxed">
          {m['cad.pricing.dwg_note']()}
        </p>
        <p className="text-muted-foreground mx-auto mt-4 max-w-2xl text-center text-sm leading-relaxed">
          {m['cad.pricing.note']()}
        </p>
      </section>

      {aiEnabled && (
        <section id="ai-credits" className="scroll-mt-20 border-t">
          <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:py-20">
            <h2 className="font-display text-3xl font-semibold">
              {m['cad.ai.packs_title']()}
            </h2>
            <p className="text-muted-foreground mt-3 max-w-2xl text-base leading-relaxed">
              {m['cad.ai.packs_lead']()}
            </p>
            {AI_CAD_FREE_DRAWINGS > 0 && (
              <p className="mt-3 font-semibold">{m['cad.ai.free_offer']()}</p>
            )}
            <div className="mt-8">
              <AiCreditPacks
                busy={busy || credits.busy}
                onBuy={(pack) => void credits.checkout(pack)}
              />
            </div>
            <p className="text-muted-foreground mt-6 text-sm leading-relaxed">
              {m['cad.ai.packs_note']()}
            </p>
          </div>
        </section>
      )}

      <section className="border-t">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:py-24">
          <h2 className="font-display text-3xl font-semibold lg:col-span-4">
            {m['cad.pricing.faq_title']()}
          </h2>
          <Accordion className="border-foreground/80 border-t lg:col-span-8">
            {faq.map(([q, a]) => (
              <AccordionItem key={q} value={q} className="border-b">
                <AccordionTrigger className="py-5 text-left text-[17px] font-semibold hover:no-underline">
                  {q}
                </AccordionTrigger>
                <AccordionContent
                  keepMounted
                  className="text-muted-foreground pb-6 text-base leading-relaxed"
                >
                  {a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {modal}
      {credits.modal}
    </>
  );
}

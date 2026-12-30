import assert from 'node:assert/strict';
import test from 'node:test';

import { PaymentManager } from '../src/core/payment';
import { StripeProvider } from '../src/core/payment/stripe';
import { PaymentInterval, PaymentType } from '../src/core/payment/types';
import {
  enabledPaymentProviders,
  pickPaymentProvider,
} from '../src/lib/payment-provider';

test('a turned-off default or request falls back to an enabled provider', () => {
  assert.equal(pickPaymentProvider(['waffo'], 'paypal'), 'waffo');
  assert.equal(pickPaymentProvider(['waffo'], 'paypal', 'paypal'), 'waffo');
  assert.equal(pickPaymentProvider(['waffo'], undefined, ''), 'waffo');
});

test('an enabled choice wins, then the default', () => {
  const enabled = ['waffo', 'paypal'] as const;
  assert.equal(pickPaymentProvider(enabled, 'paypal', 'waffo'), 'paypal');
  assert.equal(pickPaymentProvider(enabled, undefined, 'paypal'), 'paypal');
  assert.equal(pickPaymentProvider(enabled, 'stripe', 'paypal'), 'paypal');
});

test('nothing enabled gives nothing', () => {
  assert.equal(pickPaymentProvider([], 'paypal'), undefined);
});

test('providers that are off are not offered but stay registered', () => {
  const registered = ['stripe', 'waffo', 'paypal'];
  const configs = { stripe_enabled: 'true', waffo_enabled: 'false' };
  const enabled = enabledPaymentProviders(registered, configs);
  assert.deepEqual(enabled, ['stripe']);
  assert.equal(pickPaymentProvider(enabled, 'waffo', 'paypal'), 'stripe');
});

function stripeWithCalls(reply: (params: any, call: number) => any) {
  const provider = new StripeProvider({
    secretKey: 'sk_test_unit',
    publishableKey: '',
    brandName: 'CADCraft',
    brandIconUrl: 'https://cadcraft.org/apple-touch-icon.png',
  });
  const calls: any[] = [];
  (provider as any).client = {
    checkout: {
      sessions: {
        create: async (params: any) => {
          calls.push(params);
          return reply(params, calls.length);
        },
      },
    },
    subscriptions: {
      update: async (id: string, params: any) => {
        calls.push({ id, ...params });
        return reply(params, calls.length);
      },
    },
  };
  return { provider, calls };
}

const monthly = {
  type: PaymentType.SUBSCRIPTION,
  price: { amount: 490, currency: 'usd' },
  description: 'CADCraft Online Pro (monthly)',
  plan: { name: 'Pro', interval: PaymentInterval.MONTH, intervalCount: 1 },
};
const created = { id: 'cs_1', url: 'https://checkout.stripe.com/c/pay/cs_1' };

test('Stripe checkout shows the site name and charges in USD only', async () => {
  const { provider, calls } = stripeWithCalls(() => created);
  await provider.createPayment({ order: monthly });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].adaptive_pricing, { enabled: false });
  assert.equal(calls[0].branding_settings.display_name, 'CADCraft');
  assert.equal(calls[0].line_items[0].price_data.currency, 'usd');
});

test('rejected branding never blocks a sale; other errors surface', async () => {
  const rejected = stripeWithCalls((_params, call) => {
    if (call === 1) {
      throw Object.assign(new Error('no'), {
        param: 'branding_settings[icon]',
      });
    }
    return created;
  });
  const result = await rejected.provider.createPayment({ order: monthly });
  assert.equal(result.checkoutInfo.checkoutUrl, created.url);
  assert.equal(rejected.calls[1].branding_settings, undefined);
  assert.deepEqual(rejected.calls[1].adaptive_pricing, { enabled: false });

  const broken = stripeWithCalls(() => {
    throw new Error('Invalid API Key');
  });
  await assert.rejects(
    broken.provider.createPayment({ order: monthly }),
    /API/
  );
  assert.equal(broken.calls.length, 1);
});

test('cancelling a Stripe plan keeps the paid period', async () => {
  const end = 1_800_000_000;
  const { provider, calls } = stripeWithCalls(() => ({
    id: 'sub_1',
    status: 'active',
    canceled_at: 1_790_000_000,
    cancel_at: end,
    items: {
      data: [
        {
          price: { product: 'p', id: 'x', unit_amount: 490, currency: 'usd' },
          plan: { interval: 'month', interval_count: 1 },
          current_period_start: 1_789_000_000,
          current_period_end: end,
        },
      ],
    },
  }));
  const session = await provider.cancelSubscription({
    subscriptionId: 'sub_1',
  });
  assert.equal(calls[0].cancel_at_period_end, true);
  assert.equal(session.subscriptionInfo?.status, 'pending_cancel');
});

test('an unknown provider is never handled by the default one', () => {
  const pm = new PaymentManager();
  pm.addProvider(stripeWithCalls(() => created).provider, true);
  assert.equal(pm.getProvider('waffo'), undefined);
});

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { eq, getTableColumns, sql } from 'drizzle-orm';
import { getTableConfig } from 'drizzle-orm/sqlite-core';

// Run with AI_CAD_D1=1 to repeat everything on a local Cloudflare D1, whose
// transactions are emulated (see src/core/db/create-db.ts).
const directory = await mkdtemp(join(tmpdir(), 'ai-cad-'));
Object.assign(process.env, {
  DATABASE_PROVIDER: 'sqlite',
  DATABASE_URL: `file:${directory}/test.db`,
  NODE_ENV: 'test',
  AUTH_SECRET: 'isolated-test-only',
});
let dispose: (() => Promise<void>) | undefined;
if (process.env.AI_CAD_D1 === '1') {
  const configPath = join(directory, 'wrangler.json');
  await writeFile(
    configPath,
    JSON.stringify({
      name: 'ai-cad-tests',
      compatibility_date: '2026-10-01',
      d1_databases: [
        {
          binding: 'DB',
          database_name: 'test',
          database_id: '00000000-0000-0000-0000-000000000001',
        },
      ],
    })
  );
  const { getPlatformProxy } = await import('wrangler');
  const proxy = await getPlatformProxy({
    configPath,
    persist: false,
    remoteBindings: false,
  });
  (globalThis as any).__CF_ENV__ = proxy.env;
  process.env.DATABASE_PROVIDER = 'd1';
  dispose = proxy.dispose;
}
after(async () => {
  await dispose?.();
  await rm(directory, { recursive: true, force: true });
});

const { db } = await import('@/core/db');
const { aiTask, credit, user } = await import('@/config/db/schema');
const { consume, getBalance, grant, revoke, settle } =
  await import('@/modules/credits/service');
const { AiCadError, claimGuestDrawings, generate, getGuestState, getState } =
  await import('@/modules/ai-cad/service');
const {
  AI_CAD_DAILY_LIMIT,
  AI_CAD_FREE_DRAWINGS,
  AI_CAD_GUEST,
  AI_CAD_MARKUP,
  AI_CAD_PACKS,
  AI_CAD_RECOMMENDED_PACK,
  aiCadCostMicros,
  aiCadCredits,
} = await import('@/config/ai-cad');
const { getPricingProduct } = await import('@/config/pricing');
const { aiCadSpecSchema, specToDrawing, specToFile } =
  await import('@/lib/ai-cad/spec');

for (const table of [credit, aiTask, user]) {
  const { name } = getTableConfig(table as any);
  const columns = Object.values(getTableColumns(table as any)).map(
    (c: any) =>
      `"${c.name}" ${c.getSQLType()}${c.primary ? ' primary key' : ''}${c.isUnique ? ' unique' : ''}${/_at$/.test(c.name) && c.notNull ? ' default (unixepoch() * 1000)' : ''}${['remaining_credits', 'cost_credits'].includes(c.name) ? ' default 0' : ''}`
  );
  await db().run(sql.raw(`create table "${name}" (${columns.join(', ')})`));
}

const spec = {
  title: 'Base plate',
  units: 'mm' as const,
  assumptions: ['Thickness not drawn'],
  shapes: [
    {
      type: 'rect',
      layer: 'Outline',
      x: 0,
      y: 0,
      w: 200,
      h: 100,
      corner_radius: 5,
    },
    {
      type: 'circle',
      layer: 'Outline',
      x: 20,
      y: 20,
      r: 5,
      show_diameter: true,
    },
    {
      type: 'hole_circle',
      x: 100,
      y: 50,
      pitch_radius: 30,
      count: 6,
      start_angle: 0,
      r: 3,
      show_diameter: true,
    },
    { type: 'arc', layer: 'Detail', x: 150, y: 50, r: 10, start: 350, end: 10 },
    {
      type: 'polyline',
      layer: 'Detail',
      points: [10, 80, 30, 80, 30, 80, 30, 90],
      closed: true,
    },
    { type: 'text', x: 80, y: 90, height: 4, value: 'Qualità\nØ test' },
  ],
  dimensions: [
    { side: 'bottom', from: 0, to: 200 },
    { side: 'bottom', from: 0, to: 20 },
    { side: 'left', from: 0.1, to: 0.4 },
  ],
};
const usage = { input_tokens: 2_000, output_tokens: 4_000 };
const reply = (drawing: unknown, question = '', stopReason = 'end_turn') => {
  const fn = async () => {
    fn.calls++;
    return { text: JSON.stringify({ question, drawing }), stopReason, usage };
  };
  fn.calls = 0;
  return fn;
};
const request = (userId: string) => ({
  id: randomUUID(),
  userId,
  prompt: 'a base plate',
  units: 'mm' as const,
  configs: { evolink_api_key: 'test' },
});
const code = (expected: string) => (e: unknown) =>
  e instanceof AiCadError && e.code === expected;

test('prices are the model cost times eight, in whole credits', () => {
  const cost = aiCadCostMicros('claude-sonnet-5-5', usage);
  assert.equal(cost, 41_800); // 2k x $1.9 + 4k x $9.5 per 1M
  assert.equal(aiCadCredits(cost), 34); // $0.0418 x 8 = $0.3344
  assert.equal(aiCadCredits(1), 1);
});

test('every credit pack is sold for credits and keeps a margin', () => {
  for (const id of AI_CAD_PACKS) {
    const pack = getPricingProduct(id);
    assert.ok(pack, id);
    assert.equal(pack.type, 'one-time');
    assert.equal(pack.creditsValidDays, undefined);
    const modelCents = pack.credits / AI_CAD_MARKUP;
    assert.ok(pack.priceInCents > modelCents * 5, id);
  }
  assert.ok(AI_CAD_PACKS.includes(AI_CAD_RECOMMENDED_PACK));
});

test('simultaneous charges never overspend', async () => {
  const userId = randomUUID();
  await grant({ userId, credits: 60 });
  await grant({ userId, credits: 40 });
  const results = await Promise.all(
    Array.from({ length: 8 }, () => consume({ userId, credits: 30 }))
  );
  const charged = results.filter((r) => r.success).length;
  assert.ok(charged >= 1 && charged <= 3);
  assert.equal(await getBalance(userId), 100 - charged * 30);
});

test('credits that expire are spent before bought ones', async () => {
  const userId = randomUUID();
  await grant({ userId, credits: 50 });
  await grant({
    userId,
    credits: 20,
    expiresAt: new Date(Date.now() + 86_400_000),
  });
  await consume({ userId, credits: 20 });
  const rows = await db()
    .select()
    .from(credit)
    .where(eq(credit.userId, userId));
  const left = rows.filter((r: any) => r.transactionType === 'grant');
  assert.equal(left.find((r: any) => r.expiresAt).remainingCredits, 0);
  assert.equal(left.find((r: any) => !r.expiresAt).remainingCredits, 50);
});

test('settling and refunding each happen once', async () => {
  const userId = randomUUID();
  await grant({ userId, credits: 100 });
  const { consumedCredit } = await consume({ userId, credits: 80 });
  await Promise.all([1, 2, 3].map(() => settle(consumedCredit.id, 30)));
  assert.equal(await getBalance(userId), 70);
  await Promise.all([1, 2, 3].map(() => revoke(consumedCredit.id)));
  assert.equal(await getBalance(userId), 100);
});

/** An account whose free drawings are used up, with credits. */
/** Tests of free drawing, which AI_CAD_FREE_DRAWINGS = 0 turns off. */
const freeOnly = { skip: !AI_CAD_FREE_DRAWINGS && 'free drawing is off' };

const payer = async (credits: number) => {
  const userId = randomUUID();
  if (credits) await grant({ userId, credits, orderNo: `order-${userId}` });
  for (let i = 0; i < AI_CAD_FREE_DRAWINGS; i++)
    await db()
      .insert(aiTask)
      .values({
        id: randomUUID(),
        userId,
        mediaType: 'cad',
        provider: 'evolink',
        model: 'x',
        prompt: 'x',
        status: 'success',
        scene: 'free_drawing',
        options: '{"costMicros":0}',
        createdAt: new Date(Date.now() - 3 * 86_400_000),
      });
  return userId;
};

test(
  'the free drawings are used first, then the model is not called',
  freeOnly,
  async () => {
    const userId = randomUUID();
    const call = reply(spec);
    assert.equal((await getState(userId)).freeLeft, AI_CAD_FREE_DRAWINGS);
    const first = await generate(request(userId), call as any);
    assert.equal(first.credits, 0);
    // A change counts as well.
    for (let i = 1; i < AI_CAD_FREE_DRAWINGS; i++)
      await generate({ ...request(userId), parentId: first.id }, call as any);
    const state = await getState(userId);
    assert.equal(state.freeLeft, 0);
    assert.equal(state.balance, 0);
    await assert.rejects(
      generate(request(userId), call as any),
      code('no_credits')
    );
    assert.equal(call.calls, AI_CAD_FREE_DRAWINGS);
    // Drawings made for free stay available.
    assert.equal(state.items.length, AI_CAD_FREE_DRAWINGS);
    // Bought credits continue from here.
    await grant({ userId, credits: 500, orderNo: 'order-after-free' });
    assert.equal((await generate(request(userId), call as any)).credits, 34);
    assert.equal(await getBalance(userId), 500 - 34);
  }
);

test('free drawings come before bought credits', freeOnly, async () => {
  const userId = randomUUID();
  await grant({ userId, credits: 500, orderNo: 'order-early' });
  await generate(request(userId), reply(spec) as any);
  assert.equal(await getBalance(userId), 500);
});

test('simultaneous requests never give an extra free drawing', async () => {
  const userId = randomUUID();
  const slow = async () => {
    await new Promise((r) => setTimeout(r, 50));
    return reply(spec)();
  };
  for (let round = 0; round < 4; round++)
    await Promise.allSettled(
      Array.from({ length: 5 }, () => generate(request(userId), slow as any))
    );
  const { items } = await getState(userId);
  assert.ok(items.filter((i) => i.drawing).length <= AI_CAD_FREE_DRAWINGS);
});

test('failed free attempts are limited per day', freeOnly, async () => {
  const userId = randomUUID();
  const bad = reply(spec, '', 'max_tokens');
  for (let i = 0; i < AI_CAD_DAILY_LIMIT.free; i++)
    await assert.rejects(generate(request(userId), bad as any), code('failed'));
  await assert.rejects(
    generate(request(userId), bad as any),
    code('daily_limit')
  );
  const state = await getState(userId);
  assert.equal(state.freeLeft, AI_CAD_FREE_DRAWINGS);
  assert.equal(state.freeNow, false);
});

test('a drawing is charged once at its real cost, even when sent twice', async () => {
  const userId = await payer(100);
  const call = reply(spec);
  const params = request(userId);
  const [a, b] = await Promise.all([
    generate(params, call as any),
    generate(params, call as any),
  ]);
  const again = await generate(params, call as any);
  assert.equal(call.calls, 1);
  assert.ok([a.status, b.status].includes('success'));
  assert.equal(again.credits, 34);
  assert.equal(again.drawing?.title, 'Base plate');
  const state = await getState(userId);
  assert.equal(state.balance, 100 - 34);
  assert.equal(state.items.filter((i) => i.drawing).length, 1);
});

test('questions, refusals and errors cost the user nothing', async () => {
  const userId = await payer(100);
  const asked = await generate(
    request(userId),
    reply(null, 'What should I draw?') as any
  );
  assert.equal(asked.question, 'What should I draw?');
  assert.equal(asked.credits, 0);
  for (const bad of [
    reply(spec, '', 'max_tokens'),
    reply(null, '', 'refusal'),
    reply({ ...spec, shapes: [] }),
    async () => {
      throw new Error('network');
    },
  ])
    await assert.rejects(generate(request(userId), bad as any), code('failed'));
  assert.equal((await getState(userId)).balance, 100);
});

test('a reply without the enforced format is read, or asked for once more', async () => {
  const userId = await payer(100);
  const fenced = async () => ({
    text: `Here it is:\n\`\`\`json\n${JSON.stringify({ question: '', drawing: spec })}\n\`\`\``,
    stopReason: 'end_turn',
    usage,
  });
  assert.equal(
    (await generate(request(userId), fenced as any)).drawing?.title,
    'Base plate'
  );
  let calls = 0;
  const second = await generate(request(userId), (async () =>
    ++calls === 1
      ? { text: '{"drawing": []}', stopReason: 'end_turn', usage }
      : fenced()) as any);
  assert.equal(calls, 2);
  assert.equal(second.credits, 34); // the rejected reply is not charged
  assert.equal((await getState(userId)).balance, 100 - 2 * 34);
});

test('a user can only change their own drawings', async () => {
  const owner = await payer(500);
  const first = await generate(request(owner), reply(spec) as any);
  await assert.rejects(
    generate(
      { ...request(randomUUID()), parentId: first.id },
      reply(spec) as any
    ),
    code('not_found')
  );
  let sent = '';
  await generate({ ...request(owner), parentId: first.id }, (async (p: any) => {
    sent = p.messages[0].content;
    return reply(spec)();
  }) as any);
  assert.match(sent, /Current drawing:\n\{"title":"Base plate"/);
});

test('an empty balance stops before the model is called', async () => {
  const userId = await payer(5);
  const call = reply(spec);
  await assert.rejects(
    generate(request(userId), call as any),
    code('no_credits')
  );
  assert.equal(call.calls, 0);
});

test('a lost request is refunded', async () => {
  const userId = await payer(100);
  const { consumedCredit } = await consume({ userId, credits: 90 });
  await db()
    .insert(aiTask)
    .values({
      id: randomUUID(),
      userId,
      mediaType: 'cad',
      provider: 'evolink',
      model: 'x',
      prompt: 'x',
      status: 'pending',
      scene: 'free',
      options: '{"costMicros":0}',
      creditId: consumedCredit.id,
      createdAt: new Date(Date.now() - 10 * 60_000),
    });
  assert.equal((await getState(userId)).balance, 100);
});

test(
  "a visitor's lost request is closed by anyone's next visit",
  freeOnly,
  async () => {
    const id = randomUUID();
    const lost = visitor();
    await generate(guestRequest(visitor()), reply(spec) as any);
    await db()
      .insert(aiTask)
      .values({
        id,
        userId: 'ai-cad-guest',
        mediaType: 'cad',
        provider: 'evolink',
        model: 'x',
        prompt: 'x',
        status: 'pending',
        scene: 'free',
        options: '{"costMicros":0}',
        taskId: lost.id,
        taskInfo: lost.network,
        createdAt: new Date(Date.now() - 10 * 60_000),
      });
    await getState(await payer(0));
    const [row] = await db().select().from(aiTask).where(eq(aiTask.id, id));
    assert.equal(row.status, 'failed');
  }
);

const visitor = (network: string = randomUUID()) => ({
  id: randomUUID(),
  network,
});
const guestRequest = (guest: ReturnType<typeof visitor>) => ({
  ...request(''),
  userId: undefined,
  guest,
});

test(
  'a visitor draws once, and the drawing moves to their account',
  freeOnly,
  async () => {
    const guest = visitor();
    const call = reply(spec);
    assert.equal((await getGuestState(guest)).freeNow, true);
    // Questions don't use it up.
    await generate(guestRequest(guest), reply(null, 'Which size?') as any);
    const params = guestRequest(guest);
    const first = await generate(params, call as any);
    assert.equal(first.drawing?.title, 'Base plate');
    assert.equal((await generate(params, call as any)).id, first.id);
    await assert.rejects(
      generate(guestRequest(guest), call as any),
      code('sign_in')
    );
    assert.equal(call.calls, 1);
    const state = await getGuestState(guest);
    assert.equal(state.freeNow, false);
    assert.equal(state.items.filter((i) => i.drawing).length, 1);

    const userId = randomUUID();
    // Changing it may take credits once the free drawings are used.
    await grant({ userId, credits: 500, orderNo: `order-${userId}` });
    await claimGuestDrawings(userId, guest.id);
    const account = await getState(userId);
    assert.ok(account.items.some((i) => i.id === first.id));
    assert.equal(account.freeLeft, AI_CAD_FREE_DRAWINGS - 1);
    // It can be changed there, and signing out gives no second one.
    await generate({ ...request(userId), parentId: first.id }, call as any);
    assert.equal((await getGuestState(guest)).freeNow, false);
    assert.equal((await getGuestState(guest)).items.length, 0);
  }
);

test('visitors see and change nothing of each other', freeOnly, async () => {
  const guest = visitor();
  const params = guestRequest(guest);
  const first = await generate(params, reply(spec) as any);
  const other = visitor();
  assert.equal((await getGuestState(other)).items.length, 0);
  await assert.rejects(
    generate({ ...guestRequest(other), id: first.id }, reply(spec) as any),
    code('not_found')
  );
  await assert.rejects(
    generate(
      { ...guestRequest(guest), parentId: first.id },
      reply(spec) as any
    ),
    code('sign_in')
  );
  await assert.rejects(
    generate({ ...request(''), userId: undefined }, reply(spec) as any),
    code('sign_in')
  );
});

test('new cookies and simultaneous requests stay within the network limit', async () => {
  const network = randomUUID();
  const call = reply(spec);
  const results = await Promise.allSettled(
    Array.from({ length: 20 }, () =>
      generate(guestRequest(visitor(network)), call as any)
    )
  );
  const made = results.filter((r) => r.status === 'fulfilled').length;
  assert.ok(made <= AI_CAD_GUEST.networkAttempts, String(made));
  assert.equal(call.calls, made);
  const guest = visitor();
  await Promise.allSettled(
    Array.from({ length: 5 }, () => generate(guestRequest(guest), call as any))
  );
  assert.ok((await getGuestState(guest)).items.length <= 1);
});

test(
  'visitors stop at their own budget, accounts go on',
  freeOnly,
  async () => {
    await db()
      .insert(aiTask)
      .values({
        id: randomUUID(),
        userId: randomUUID(),
        mediaType: 'cad',
        provider: 'evolink',
        model: 'x',
        prompt: 'x',
        status: 'success',
        scene: 'free',
        taskId: randomUUID(),
        taskInfo: 'x',
        options: JSON.stringify({ costMicros: AI_CAD_GUEST.dailyUsd * 1e6 }),
        createdAt: new Date(),
      });
    await assert.rejects(
      generate(guestRequest(visitor()), reply(spec) as any),
      code('sign_in')
    );
    const account = await generate(request(randomUUID()), reply(spec) as any);
    assert.ok(account.drawing);
  }
);

test(
  'free users share a daily budget that credits are outside of',
  freeOnly,
  async () => {
    await db().insert(aiTask).values({
      id: randomUUID(),
      userId: randomUUID(),
      mediaType: 'cad',
      provider: 'evolink',
      model: 'x',
      prompt: 'x',
      status: 'success',
      scene: 'free',
      options: '{"costMicros":4950000}',
      createdAt: new Date(),
    });
    await assert.rejects(
      generate(request(randomUUID()), reply(spec) as any),
      code('free_budget')
    );
    // Nothing is lost: tomorrow the free drawings are still there.
    const waiting = await getState(randomUUID());
    assert.equal(waiting.freeLeft, AI_CAD_FREE_DRAWINGS);
    assert.equal(waiting.freeNow, false);
    const buyer = randomUUID();
    await grant({ userId: buyer, credits: 500, orderNo: 'order-1' });
    const bought = await generate(request(buyer), reply(spec) as any);
    assert.equal(bought.status, 'success');
    assert.equal(bought.credits, 34);
  }
);

test(
  'without free drawing, visitors sign in and accounts pay first',
  {
    skip: AI_CAD_FREE_DRAWINGS > 0,
  },
  async () => {
    const call = reply(spec);
    const guest = visitor();
    assert.equal((await getGuestState(guest)).freeNow, false);
    await assert.rejects(
      generate(guestRequest(guest), call as any),
      code('sign_in')
    );
    const userId = randomUUID();
    const state = await getState(userId);
    assert.equal(state.freeLeft, 0);
    await assert.rejects(
      generate(request(userId), call as any),
      code('no_credits')
    );
    assert.equal(call.calls, 0);

    await grant({ userId, credits: 500, orderNo: `order-${userId}` });
    const paid = await generate(request(userId), call as any);
    assert.ok(paid.drawing);
    assert.ok(paid.credits > 0);
    assert.equal(call.calls, 1);
  }
);

test('the drawing is exact and its DXF is plain ASCII', async () => {
  const parsed = aiCadSpecSchema.parse(spec);
  const drawing = specToDrawing(parsed);
  const texts = drawing.entities.flatMap((e) =>
    e.kind === 'TEXT' ? [e.value] : []
  );
  for (const label of ['200', '20', '0.3', 'Ø10', '6x Ø6'])
    assert.ok(texts.includes(label), label);
  const holes = drawing.entities.filter(
    (e) => e.kind === 'CIRCLE' && e.r === 3
  );
  assert.equal(holes.length, 6);
  assert.ok(holes.some((h) => Math.abs(h.x - 130) < 1e-9 && h.y === 50));
  for (const e of drawing.entities)
    if (e.kind === 'LINE') assert.ok(e.x !== e.x2 || e.y !== e.y2);
  const file = specToFile(parsed, randomUUID());
  const dxf = await file.text();
  assert.match(file.name, /^ai-base-plate-[0-9a-f]{6}\.dxf$/);
  assert.doesNotMatch(dxf, /[^\x00-\x7f]|undefined|NaN|Infinity/);
  assert.ok(dxf.includes('Qualit\\U+00E0 %%c test'));
  assert.match(dxf, /\$INSUNITS\r\n70\r\n4\r\n/);
  const inches = await specToFile(
    { ...parsed, units: 'in' },
    randomUUID()
  ).text();
  assert.match(inches, /\$INSUNITS\r\n70\r\n1\r\n/);
});

test('long wording is shortened instead of losing the drawing', () => {
  const parsed = aiCadSpecSchema.parse({
    ...spec,
    title: 'x'.repeat(300),
    assumptions: Array(20).fill('y'.repeat(300)),
  });
  assert.equal(parsed.title.length, 80);
  assert.equal(parsed.assumptions.length, 12);
  assert.equal(parsed.assumptions[0].length, 200);
});

test('invalid geometry from the model is rejected', () => {
  const bad = (shape: object) =>
    aiCadSpecSchema.safeParse({ ...spec, shapes: [shape] }).success;
  assert.equal(
    bad({
      type: 'circle',
      layer: 'Outline',
      x: 0,
      y: 0,
      r: 0,
      show_diameter: false,
    }),
    false
  );
  assert.equal(
    bad({ type: 'text', x: 0, y: 1e9, height: 1, value: '' }),
    false
  );
  assert.equal(bad({ type: 'solid' }), false);
});

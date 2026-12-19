/**
 * Draws the prompts in `ai-cad-live-cases.ts` with the real model and checks
 * sizes, hole counts and units. Costs real Evolink credit, so it is not part
 * of any test run. The key comes from the local settings database and is only
 * kept in memory; drawings and charges go to a temporary database.
 *
 *   pnpm ai-cad:live <output folder>
 *   ONLY=01,11  MODEL=claude-haiku-5-5  MAX_USD=2.5  (all optional)
 */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getTableColumns, sql } from 'drizzle-orm';
import { getTableConfig } from 'drizzle-orm/sqlite-core';

import { cases, type LiveCase } from './ai-cad-live-cases';

const out = process.argv[2];
if (!out) throw new Error('Usage: pnpm ai-cad:live <output folder>');
await mkdir(out, { recursive: true });
const only = (process.env.ONLY ?? '').split(',').filter(Boolean);
const model = process.env.MODEL ?? 'claude-sonnet-5-5';
const maxMicros = Number(process.env.MAX_USD ?? 2.5) * 1e6;

const temp = await mkdtemp(join(tmpdir(), 'ai-cad-live-'));
process.env.DATABASE_PROVIDER = 'sqlite';
process.env.DATABASE_URL = `file:${temp}/test.db`;

const { decryptSecret, isEncryptedSecret } = await import('@/lib/crypto');
const stored = execFileSync('sqlite3', [
  'data/local.db',
  "select value from config where name = 'evolink_api_key'",
])
  .toString()
  .trim();
const apiKey = isEncryptedSecret(stored) ? await decryptSecret(stored) : stored;
if (!apiKey) throw new Error('No readable Evolink key in the local settings');

const { db } = await import('@/core/db');
const { aiTask, credit } = await import('@/config/db/schema');
const { grant } = await import('@/modules/credits/service');
const { generate } = await import('@/modules/ai-cad/service');
const { evolinkJson } = await import('@/core/ai/evolink');
const { aiCadCostMicros } = await import('@/config/ai-cad');
const { specToDrawing } = await import('@/lib/ai-cad/spec');
type Spec = import('@/lib/ai-cad/spec').AiCadSpec;
type Model = Parameters<typeof aiCadCostMicros>[0];

for (const table of [credit, aiTask]) {
  const { name } = getTableConfig(table as any);
  const columns = Object.values(getTableColumns(table as any)).map(
    (c: any) =>
      `"${c.name}" ${c.getSQLType()}${c.primary ? ' primary key' : ''}${c.isUnique ? ' unique' : ''}${/_at$/.test(c.name) && c.notNull ? ' default (unixepoch() * 1000)' : ''}${['remaining_credits', 'cost_credits'].includes(c.name) ? ' default 0' : ''}`
  );
  await db().run(sql.raw(`create table "${name}" (${columns.join(', ')})`));
}

function check(c: LiveCase, question: string, spec: Spec | null): string[] {
  if (c.ask) return question ? [] : ['drew instead of asking'];
  if (!spec) return [`asked: ${question}`];
  const wrong: string[] = [];
  if (c.u && spec.units !== c.u) wrong.push(`units ${spec.units}`);
  const xs: number[] = [];
  const ys: number[] = [];
  const circles: number[] = [];
  const texts: string[] = [];
  for (const e of specToDrawing(spec).entities) {
    if (e.kind === 'TEXT') texts.push(e.value);
    if (e.layer === 'Dimensions' || e.layer === 'Center') continue;
    if (e.kind === 'LINE') {
      xs.push(e.x, e.x2);
      ys.push(e.y, e.y2);
    } else if (e.kind === 'CIRCLE') {
      circles.push(e.r);
      xs.push(e.x - e.r, e.x + e.r);
      ys.push(e.y - e.r, e.y + e.r);
    }
  }
  const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
  const w = Math.max(...xs) - Math.min(...xs);
  const h = Math.max(...ys) - Math.min(...ys);
  const tol = c.tol ?? 0.01;
  if (c.w && !near(w, c.w, tol)) wrong.push(`width ${w}, not ${c.w}`);
  if (c.h && !near(h, c.h, tol)) wrong.push(`height ${h}, not ${c.h}`);
  for (const [count, r] of c.c ?? []) {
    const n = circles.filter((x) => near(x, r, 0.001)).length;
    if (n !== count) wrong.push(`${n} circles of r ${r}, not ${count}`);
  }
  for (const value of c.dims ?? [])
    if (!texts.includes(String(value))) wrong.push(`no dimension ${value}`);
  for (const re of c.texts ?? [])
    if (!texts.some((t) => re.test(t))) wrong.push(`no label ${re}`);
  return wrong;
}

let spent = 0;
async function run(c: LiveCase) {
  const userId = randomUUID();
  await grant({ userId, credits: 1000, orderNo: 'live-test' });
  const calls: Record<string, any>[] = [];
  const call: typeof evolinkJson = async (params) => {
    const started = Date.now();
    try {
      const reply = await evolinkJson(params);
      const cost = aiCadCostMicros(params.model as Model, reply.usage);
      spent += cost;
      calls.push({ ms: Date.now() - started, cost, ...reply });
      return reply;
    } catch (e: any) {
      calls.push({
        ms: Date.now() - started,
        error: e.message,
        code: e.status,
      });
      throw e;
    }
  };
  const base = {
    userId,
    units: c.units ?? ('mm' as const),
    configs: { evolink_api_key: apiKey as string, ai_cad_model: model },
  };
  let result: Awaited<ReturnType<typeof generate>> | null = null;
  let failed = '';
  try {
    result = await generate(
      { ...base, id: randomUUID(), prompt: c.prompt },
      call
    );
    if (c.edit && result.drawing)
      result = await generate(
        { ...base, id: randomUUID(), prompt: c.edit, parentId: result.id },
        call
      );
  } catch (e: any) {
    failed = e.code ?? String(e);
  }
  const wrong = failed
    ? [`failed: ${failed}`]
    : check(c, result!.question, result!.drawing);
  await writeFile(
    join(out, `${c.id}.json`),
    JSON.stringify({ ...c, model, wrong, calls, result }, null, 1)
  );
  const stats = calls.map((x) =>
    x.error
      ? `${Math.round(x.ms / 1000)}s error ${x.code} ${x.error}`
      : `${Math.round(x.ms / 1000)}s $${(x.cost / 1e6).toFixed(4)} ${x.stopReason} ${JSON.stringify(x.usage)}`
  );
  console.log(
    `${wrong.length ? 'WRONG' : 'ok   '} ${c.id} credits ${result?.credits ?? '-'} | ${wrong.join('; ')} | ${stats.join(' + ')}`
  );
}

const queue = cases.filter(
  (c) => !only.length || only.some((o) => c.id.startsWith(o))
);
await Promise.all(
  Array.from({ length: 5 }, async () => {
    while (queue.length && spent < maxMicros) await run(queue.shift()!);
  })
);
console.log(`Total $${(spent / 1e6).toFixed(4)}, not run: ${queue.length}`);
process.exit(0);

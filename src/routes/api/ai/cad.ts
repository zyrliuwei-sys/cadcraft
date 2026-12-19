import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { getAuth } from '@/core/auth';
import { AI_CAD_PROMPT_MAX } from '@/config/ai-cad';
import { AiCadError, generate, getState } from '@/modules/ai-cad/service';
import { getAllConfigs } from '@/modules/config/service';
import { respData, respErr } from '@/lib/resp';

const noStore = { headers: { 'cache-control': 'private, no-store' } };

const body = z.object({
  id: z.uuid(),
  prompt: z.string().trim().min(3).max(AI_CAD_PROMPT_MAX),
  units: z.enum(['mm', 'in']),
  parentId: z.uuid().optional(),
});

async function access(request: Request) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user) return { ok: false, error: 'unauthorized' } as const;
  const configs = await getAllConfigs();
  if (configs.ai_cad_enabled !== 'true' || !configs.evolink_api_key)
    return { ok: false, error: 'disabled' } as const;
  return { ok: true, user: session.user, configs } as const;
}

/** Free drawings left, balance and recent drawings. */
async function GET({ request }: { request: Request }) {
  try {
    const a = await access(request);
    if (!a.ok) return respErr(a.error, noStore);
    return respData(await getState(a.user.id, a.configs), noStore);
  } catch (error) {
    console.error('[ai-cad] state failed', error);
    return respErr('failed', noStore);
  }
}

async function POST({ request }: { request: Request }) {
  try {
    const a = await access(request);
    if (!a.ok) return respErr(a.error, noStore);
    const input = body.safeParse(await request.json().catch(() => null));
    if (!input.success) return respErr('invalid', noStore);
    const result = await generate({
      ...input.data,
      userId: a.user.id,
      userEmail: a.user.email,
      configs: a.configs,
    });
    return respData(result, noStore);
  } catch (error) {
    if (error instanceof AiCadError) return respErr(error.code, noStore);
    console.error('[ai-cad] request failed', error);
    return respErr('failed', noStore);
  }
}

export const Route = createFileRoute('/api/ai/cad')({
  server: { handlers: { GET, POST } },
});

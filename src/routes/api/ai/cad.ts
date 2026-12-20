import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { getAuth } from '@/core/auth';
import { envConfigs } from '@/config';
import { AI_CAD_GUEST, AI_CAD_PROMPT_MAX } from '@/config/ai-cad';
import {
  AiCadError,
  claimGuestDrawings,
  generate,
  getGuestState,
  getState,
  type Guest,
} from '@/modules/ai-cad/service';
import { getAllConfigs } from '@/modules/config/service';
import { getClientIpFromCtx, getCookieFromHeader } from '@/lib/cookie';
import { respData, respErr } from '@/lib/resp';

const noStore = { headers: { 'cache-control': 'private, no-store' } };
const GUEST_COOKIE = 'cc_ai_guest';

const body = z.object({
  id: z.uuid(),
  prompt: z.string().trim().min(3).max(AI_CAD_PROMPT_MAX),
  units: z.enum(['mm', 'in']),
  parentId: z.uuid().optional(),
});

const guestCookie = (request: Request) => {
  const id = z
    .uuid()
    .safeParse(
      getCookieFromHeader(request.headers.get('cookie'), GUEST_COOKIE)
    );
  return id.success ? id.data : undefined;
};

/** A keyed hash, so the address itself is never stored. */
async function networkOf(request: Request) {
  const ip =
    request.headers.get('cf-connecting-ip') || getClientIpFromCtx(request);
  // One IPv6 line has a whole /64 of addresses to pick from.
  const line = ip.includes(':')
    ? ip.split('::')[0].split(':').slice(0, 4).join(':')
    : ip;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(`ai-cad-guest:${envConfigs.auth_secret}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const hash = await crypto.subtle.sign('HMAC', key, encoder.encode(line));
  return Array.from(new Uint8Array(hash).slice(0, 16), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
}

async function access(request: Request) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  const configs = await getAllConfigs();
  if (configs.ai_cad_enabled !== 'true' || !configs.evolink_api_key)
    return { ok: false, error: 'disabled' } as const;
  const known = guestCookie(request);
  if (session?.user) {
    if (known) await claimGuestDrawings(session.user.id, known);
    return {
      ok: true,
      user: session.user,
      guest: undefined,
      configs,
      init: noStore,
    } as const;
  }
  const guest: Guest = {
    id: known ?? crypto.randomUUID(),
    network: await networkOf(request),
  };
  const secure = envConfigs.app_url.startsWith('https:') ? '; Secure' : '';
  const init = known
    ? noStore
    : {
        headers: {
          ...noStore.headers,
          'set-cookie': `${GUEST_COOKIE}=${guest.id}; Path=/api/ai; Max-Age=${AI_CAD_GUEST.keepDays * 86_400}; HttpOnly; SameSite=Lax${secure}`,
        },
      };
  return { ok: true, user: undefined, guest, configs, init } as const;
}

/** Free drawings left, balance and recent drawings. */
async function GET({ request }: { request: Request }) {
  try {
    const a = await access(request);
    if (!a.ok) return respErr(a.error, noStore);
    return respData(
      a.guest
        ? await getGuestState(a.guest, a.configs)
        : await getState(a.user!.id, a.configs),
      a.init
    );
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
      userId: a.user?.id,
      userEmail: a.user?.email,
      guest: a.guest,
      configs: a.configs,
    });
    return respData(result, a.init);
  } catch (error) {
    if (error instanceof AiCadError) return respErr(error.code, noStore);
    console.error('[ai-cad] request failed', error);
    return respErr('failed', noStore);
  }
}

export const Route = createFileRoute('/api/ai/cad')({
  server: { handlers: { GET, POST } },
});

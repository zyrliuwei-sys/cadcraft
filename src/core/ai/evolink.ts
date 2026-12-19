import type { AiCadUsage } from '@/config/ai-cad';

// Evolink recommends this host for text models: the default API host sits
// behind a gateway that times out on long replies.
const TEXT_BASE_URL = 'https://direct.evolink.ai';
const DEFAULT_BASE_URL = 'https://api.evolink.ai';

export class EvolinkError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
    this.name = 'EvolinkError';
  }
}

export type EvolinkReply = {
  text: string;
  stopReason: string;
  usage: AiCadUsage;
};

/**
 * One Claude reply, through Evolink's Anthropic Messages endpoint. Streamed,
 * because a complex drawing can take minutes and an idle request times out.
 */
export async function evolinkJson(params: {
  apiKey: string;
  baseUrl?: string;
  model: string;
  system: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
  schema: object;
  maxTokens: number;
  effort: 'low' | 'medium' | 'high';
  signal?: AbortSignal;
}): Promise<EvolinkReply> {
  const configured = (params.baseUrl || '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/v1$/, '');
  const base =
    !configured || configured === DEFAULT_BASE_URL ? TEXT_BASE_URL : configured;

  const resp = await fetch(`${base}/v1/messages`, {
    method: 'POST',
    signal: params.signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: params.model,
      max_tokens: params.maxTokens,
      stream: true,
      system: params.system,
      messages: params.messages,
      output_config: {
        effort: params.effort,
        format: { type: 'json_schema', schema: params.schema },
      },
    }),
  });

  if (!resp.ok || !resp.body) {
    const data: any = await resp.json().catch(() => null);
    throw new EvolinkError(
      data?.error?.message || `Evolink request failed (${resp.status})`,
      resp.status
    );
  }

  let text = '';
  let stopReason = '';
  let done = false;
  let usage: AiCadUsage = {};
  const handle = (line: string) => {
    if (!line.startsWith('data:')) return;
    const raw = line.slice(5).trim();
    if (!raw.startsWith('{')) return;
    const event = JSON.parse(raw);
    if (event.type === 'error')
      throw new EvolinkError(
        event.error?.message || 'Evolink stream failed',
        resp.status
      );
    if (event.type === 'message_start')
      usage = { ...usage, ...event.message?.usage };
    else if (event.type === 'content_block_delta') {
      if (event.delta?.type === 'text_delta') text += event.delta.text;
    } else if (event.type === 'message_delta') {
      stopReason = event.delta?.stop_reason ?? stopReason;
      usage = { ...usage, ...event.usage };
    } else if (event.type === 'message_stop') done = true;
  };

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const chunk = await reader.read();
    buffer += decoder.decode(chunk.value, { stream: !chunk.done });
    const lines = buffer.split('\n');
    buffer = chunk.done ? '' : lines.pop()!;
    lines.forEach(handle);
    if (chunk.done) break;
  }
  if (!done) throw new EvolinkError('The reply was cut off', resp.status);
  return { text, stopReason, usage };
}

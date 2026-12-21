/**
 * AI drawing: models, prices and limits. Prices are Evolink's, in USD per
 * 1M tokens, read from https://evolink.ai/models on 2026-12-19. Re-check them
 * when adding a model: users are charged from these numbers.
 */
export const AI_CAD_MODELS = {
  'claude-haiku-5-5': {
    label: 'Claude Haiku 5.5',
    input: 0.096,
    cacheWrite: 0.12,
    cacheRead: 0.011,
    output: 0.475,
  },
  'claude-sonnet-5-5': {
    label: 'Claude Sonnet 5.5',
    input: 1.9,
    cacheWrite: 2.375,
    cacheRead: 0.096,
    output: 9.5,
  },
  'claude-opus-5-5': {
    label: 'Claude Opus 5.5',
    input: 3.8,
    cacheWrite: 4.75,
    cacheRead: 0.192,
    output: 19,
  },
} as const;

export type AiCadModel = keyof typeof AI_CAD_MODELS;
export const AI_CAD_DEFAULT_MODEL: AiCadModel = 'claude-sonnet-5-5';

/** Users pay this many times the model cost; 100 credits = US$1. */
export const AI_CAD_MARKUP = 8;
export const CREDITS_PER_USD = 100;

/** Output cap per drawing, including the model's thinking. */
export const AI_CAD_MAX_TOKENS = 24_000;
/**
 * How long the model thinks. At "medium" (until 2026-12-20) house plans often
 * thought through all of AI_CAD_MAX_TOKENS and failed after ~3 minutes with
 * nothing to show, while parts used under 1,500 tokens either way.
 */
export const AI_CAD_EFFORT = 'low';
export const AI_CAD_PROMPT_MAX = 2_000;
export const AI_CAD_MIN_BALANCE = 20;

/**
 * Drawings each account gets for free, whatever they cost. Changing a drawing
 * uses one too; questions and failures don't. 0 turns free drawing off, for
 * visitors too: since 2026-12-21, as free use cost ~$4 a day and sold nothing.
 */
export const AI_CAD_FREE_DRAWINGS = 0;
/** Model spend per UTC day on free drawings, all users together. */
export const AI_CAD_FREE_DAILY_USD = 2;
/**
 * One drawing before signing in. It moves to the account at sign-in and counts
 * as one of its free drawings. Attempts include failures and questions, per
 * UTC day. Guests' spend also counts towards AI_CAD_FREE_DAILY_USD, and stays
 * below it so that they can't use up what accounts get.
 */
export const AI_CAD_GUEST = {
  attempts: 3,
  /** One IP address, which an office or a mobile network can share. */
  networkAttempts: 6,
  dailyUsd: 1,
  /** Drawings never claimed by an account are deleted after this. */
  keepDays: 30,
};
/** Credit packs in src/config/pricing.ts, in the order they are shown. */
export const AI_CAD_PACKS = [
  'cad_credits_500',
  'cad_credits_1500',
  'cad_credits_4000',
];
export const AI_CAD_RECOMMENDED_PACK = 'cad_credits_1500';

/**
 * Roughly how many drawings some credits buy. Typical charges with the default
 * model, measured on 2026-12-19: 15 for a simple part, 35 for one room.
 */
export function aiCadDrawings(credits: number) {
  return { parts: Math.floor(credits / 15), rooms: Math.floor(credits / 35) };
}
/** Attempts per user and UTC day, with failures and questions. */
export const AI_CAD_DAILY_LIMIT = { free: 6, paid: 200 };

export type AiCadUsage = {
  input_tokens?: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  output_tokens?: number;
};

export function aiCadModel(value?: string): AiCadModel {
  return value && Object.hasOwn(AI_CAD_MODELS, value)
    ? (value as AiCadModel)
    : AI_CAD_DEFAULT_MODEL;
}

/** Model cost in millionths of a US dollar. */
export function aiCadCostMicros(model: AiCadModel, usage: AiCadUsage) {
  const p = AI_CAD_MODELS[model];
  return Math.ceil(
    (usage.input_tokens ?? 0) * p.input +
      (usage.cache_creation_input_tokens ?? 0) * p.cacheWrite +
      (usage.cache_read_input_tokens ?? 0) * p.cacheRead +
      (usage.output_tokens ?? 0) * p.output
  );
}

/** Cost times the markup, rounded up to a whole credit. */
export function aiCadCredits(costMicros: number) {
  return Math.max(
    1,
    Math.ceil((costMicros * AI_CAD_MARKUP * CREDITS_PER_USD) / 1_000_000)
  );
}

/** The most one drawing can cost, assuming a 10k-token prompt. */
export function aiCadMaxCostMicros(model: AiCadModel) {
  return aiCadCostMicros(model, {
    input_tokens: 10_000,
    output_tokens: AI_CAD_MAX_TOKENS,
  });
}

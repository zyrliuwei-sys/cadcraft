import { and, asc, desc, eq, gt, gte, isNull, or, sql, sum } from 'drizzle-orm';

import { db } from '@/core/db';
import { credit } from '@/config/db/schema';
import { getSnowId, getUuid } from '@/lib/hash';

// --- Enums ---

export enum CreditStatus {
  ACTIVE = 'active',
  EXPIRED = 'expired',
  DELETED = 'deleted',
}

export enum CreditTransactionType {
  GRANT = 'grant',
  CONSUME = 'consume',
}

export enum CreditTransactionScene {
  PAYMENT = 'payment',
  SUBSCRIPTION = 'subscription',
  RENEWAL = 'renewal',
  GIFT = 'gift',
  REWARD = 'reward',
}

type NewCredit = typeof credit.$inferInsert;

// --- Expiration ---

export function calculateCreditExpirationTime(params: {
  creditsValidDays: number;
  currentPeriodEnd?: Date;
}): Date | null {
  const { creditsValidDays, currentPeriodEnd } = params;

  if (!creditsValidDays || creditsValidDays <= 0) {
    return null; // never expires
  }

  if (currentPeriodEnd) {
    return new Date(currentPeriodEnd.getTime());
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + creditsValidDays);
  return expiresAt;
}

function validCreditConditions(userId: string) {
  const now = new Date();
  return and(
    eq(credit.userId, userId),
    eq(credit.transactionType, CreditTransactionType.GRANT),
    eq(credit.status, CreditStatus.ACTIVE),
    gt(credit.remainingCredits, 0),
    or(isNull(credit.expiresAt), gt(credit.expiresAt, now))
  );
}

// --- Balance ---

export async function getBalance(userId: string): Promise<number> {
  const [result] = await db()
    .select({ total: sum(credit.remainingCredits) })
    .from(credit)
    .where(validCreditConditions(userId));

  return parseInt(result?.total || '0');
}

// --- Grant ---

export async function grant(params: {
  userId: string;
  userEmail?: string;
  credits: number;
  description?: string;
  orderNo?: string;
  subscriptionNo?: string;
  scene?: string;
  expiresAt?: Date | null;
}) {
  if (!Number.isSafeInteger(params.credits) || params.credits <= 0) {
    throw new Error('Credits must be a positive safe integer');
  }
  const newCredit: NewCredit = {
    id: getUuid(),
    userId: params.userId,
    userEmail: params.userEmail || '',
    transactionNo: getSnowId(),
    transactionType: CreditTransactionType.GRANT,
    transactionScene: params.scene || CreditTransactionScene.GIFT,
    credits: params.credits,
    remainingCredits: params.credits,
    status: CreditStatus.ACTIVE,
    description: params.description || 'Grant credit',
    orderNo: params.orderNo || '',
    subscriptionNo: params.subscriptionNo || '',
    expiresAt: params.expiresAt !== undefined ? params.expiresAt : null,
  };

  await db().insert(credit).values(newCredit);
  return newCredit;
}

// --- Consume (soonest-expiring first) ---

type ConsumedItem = {
  creditId: string;
  transactionNo: string;
  creditsConsumed: number;
};

/**
 * Give credits back to the grants they came from. Each update is a single
 * atomic increment, so it is safe without a transaction (D1 has none).
 */
async function restoreItems(tx: any, items: ConsumedItem[]) {
  for (const item of items) {
    if (item.creditsConsumed <= 0) continue;
    await tx
      .update(credit)
      .set({
        remainingCredits: sql`${credit.remainingCredits} + ${item.creditsConsumed}`,
      })
      .where(eq(credit.id, item.creditId));
  }
}

/**
 * Take credits from a user's grants, soonest-expiring first.
 *
 * `db().transaction` is only emulated on Cloudflare D1, so this never relies
 * on one: every decrement is conditional on the grant still holding enough,
 * and a lost race gives back what was taken and tries again.
 */
export async function consume(params: {
  userId: string;
  userEmail?: string;
  credits: number;
  scene?: string;
  description?: string;
  metadata?: string;
  tx?: any;
}): Promise<{ success: boolean; consumedCredit?: any }> {
  const { userId, userEmail, credits: amount, scene, description } = params;
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error('Credits must be a positive safe integer');
  }

  const execute = async (tx: any) => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const grants = await tx
        .select()
        .from(credit)
        .where(validCreditConditions(userId))
        // Grants that never expire (usually bought) are spent last.
        .orderBy(
          sql`case when ${credit.expiresAt} is null then 1 else 0 end`,
          asc(credit.expiresAt),
          asc(credit.createdAt)
        )
        .limit(1000);

      const taken: ConsumedItem[] = [];
      let left = amount;
      let raced = false;
      for (const item of grants) {
        if (left <= 0) break;
        const take = Math.min(left, item.remainingCredits);
        const updated = await tx
          .update(credit)
          .set({ remainingCredits: sql`${credit.remainingCredits} - ${take}` })
          .where(
            and(eq(credit.id, item.id), gte(credit.remainingCredits, take))
          )
          .returning({ id: credit.id });
        if (!updated.length) {
          raced = true;
          break;
        }
        taken.push({
          creditId: item.id,
          transactionNo: item.transactionNo,
          creditsConsumed: take,
        });
        left -= take;
      }

      if (left > 0) {
        await restoreItems(tx, taken);
        if (raced) continue;
        return { success: false };
      }

      const consumedCredit: NewCredit = {
        id: getUuid(),
        userId,
        userEmail: userEmail || '',
        transactionNo: getSnowId(),
        transactionType: CreditTransactionType.CONSUME,
        transactionScene: scene || '',
        status: CreditStatus.ACTIVE,
        description: description || '',
        credits: -amount,
        remainingCredits: 0,
        consumedDetail: JSON.stringify(taken),
        metadata: params.metadata || '',
      };
      try {
        await tx.insert(credit).values(consumedCredit);
      } catch (error) {
        await restoreItems(tx, taken);
        throw error;
      }
      return { success: true, consumedCredit };
    }
    return { success: false };
  };

  return execute(params.tx ?? db());
}

/**
 * Lower a consume record to what was really used and give the rest back.
 * Runs at most once per record: the first call wins.
 */
export async function settle(consumeCreditId: string, actual: number) {
  if (!Number.isSafeInteger(actual) || actual < 0) {
    throw new Error('Credits must be a non-negative safe integer');
  }
  if (actual === 0) return revoke(consumeCreditId);

  const [record] = await db()
    .select()
    .from(credit)
    .where(
      and(
        eq(credit.id, consumeCreditId),
        eq(credit.transactionType, CreditTransactionType.CONSUME),
        eq(credit.status, CreditStatus.ACTIVE)
      )
    )
    .limit(1);
  if (!record?.consumedDetail) return;
  if (actual >= -record.credits) return;

  let left = actual;
  const kept: ConsumedItem[] = [];
  const surplus: ConsumedItem[] = [];
  for (const item of JSON.parse(record.consumedDetail) as ConsumedItem[]) {
    const keep = Math.min(left, item.creditsConsumed);
    left -= keep;
    if (keep > 0) kept.push({ ...item, creditsConsumed: keep });
    if (item.creditsConsumed > keep)
      surplus.push({ ...item, creditsConsumed: item.creditsConsumed - keep });
  }

  const claimed = await db()
    .update(credit)
    .set({ credits: -actual, consumedDetail: JSON.stringify(kept) })
    .where(
      and(
        eq(credit.id, consumeCreditId),
        eq(credit.status, CreditStatus.ACTIVE),
        eq(credit.credits, record.credits)
      )
    )
    .returning({ id: credit.id });
  if (claimed.length) await restoreItems(db(), surplus);
}

// --- Revoke (restore credits from a consumed record) ---

export async function revoke(consumeCreditId: string) {
  // Claim the record first, so two callers can never both refund it.
  const [record] = await db()
    .update(credit)
    .set({ status: CreditStatus.DELETED })
    .where(
      and(
        eq(credit.id, consumeCreditId),
        eq(credit.transactionType, CreditTransactionType.CONSUME),
        eq(credit.status, CreditStatus.ACTIVE)
      )
    )
    .returning({ consumedDetail: credit.consumedDetail });
  if (!record?.consumedDetail) return;
  await restoreItems(db(), JSON.parse(record.consumedDetail));
}

// --- Auto-grant for new user ---

export async function grantForNewUser(params: {
  userId: string;
  userEmail?: string;
  configs: Record<string, string>;
}) {
  const { userId, userEmail, configs } = params;

  if (configs.initial_credits_enabled !== 'true') return;

  const credits = parseInt(configs.initial_credits_amount) || 0;
  if (credits <= 0) return;

  const validDays = parseInt(configs.initial_credits_valid_days) || 0;
  const description = configs.initial_credits_description || 'Initial credits';

  const expiresAt = calculateCreditExpirationTime({
    creditsValidDays: validDays,
  });

  return grant({
    userId,
    userEmail,
    credits,
    description,
    scene: CreditTransactionScene.GIFT,
    expiresAt,
  });
}

// --- History ---

export async function getHistory(userId: string, limit = 50) {
  return db()
    .select()
    .from(credit)
    .where(and(eq(credit.userId, userId), isNull(credit.deletedAt)))
    .orderBy(desc(credit.createdAt))
    .limit(limit);
}

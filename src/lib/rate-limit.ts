import { createHash } from 'node:crypto';

import { prisma } from '@/lib/db';

interface RateLimitOptions {
  /** Requests allowed per window for one visitor. */
  perClient: number;
  /** Requests allowed per window for all visitors together. Caps spend if someone fakes many IPs. */
  total: number;
  windowMs: number;
}

/** Counts one request for the key and returns how many there are in this window. */
export type Counter = (key: string, windowMs: number) => Promise<number>;

const CLEANUP_CHANCE = 0.01;

const countInDatabase: Counter = async (key, windowMs) => {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);

  // One statement, so requests on different servers cannot miscount.
  const [row] = await prisma.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN ${resetAt} ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;

  if (Math.random() < CLEANUP_CHANCE) {
    await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: now } } });
  }
  return row.count;
};

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip') || 'unknown';
}

/** Limits one key. The key is hashed, so no IP or email is stored in plain text. */
export async function isKeyAllowed(
  key: string,
  limit: number,
  windowMs: number,
  counter: Counter = countInDatabase,
): Promise<boolean> {
  const hashed = createHash('sha256').update(key).digest('hex');
  return (await counter(hashed, windowMs)) <= limit;
}

export async function isAllowed(
  request: Request,
  scope: string,
  { perClient, total, windowMs }: RateLimitOptions,
  counter: Counter = countInDatabase,
): Promise<boolean> {
  return (
    (await isKeyAllowed(`${scope}:client:${getClientIp(request)}`, perClient, windowMs, counter)) &&
    (await isKeyAllowed(`${scope}:total`, total, windowMs, counter))
  );
}

export function tooManyRequests(error: string, retryAfterSeconds: number): Response {
  return Response.json(
    { error },
    { status: 429, headers: [['Retry-After', String(retryAfterSeconds)]] },
  );
}

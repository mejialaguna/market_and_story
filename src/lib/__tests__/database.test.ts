import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { prisma } from '@/lib/db';
import { getOrder } from '@/lib/dal/orders';
import { addToWishlist, getWishlist, removeFromWishlist } from '@/lib/dal/saved-items';
import { isKeyAllowed } from '@/lib/rate-limit';
import { mergeGuestInto } from '@/lib/visitor';

const { testUrl, jar } = vi.hoisted(() => {
  const url = process.env.TEST_DATABASE_URL;
  // Never fall back to the normal database: these tests write to it.
  process.env.DATABASE_URL = url ?? 'postgresql://not-set.invalid/none';
  return { testUrl: url, jar: new Map<string, string>() };
});

vi.mock('server-only', () => ({}));
vi.mock('@/auth', () => ({ auth: async () => null }));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}));

// Needs a seeded, throwaway database: TEST_DATABASE_URL=... npm test
describe.skipIf(!testUrl)('with a database', () => {
  let ann: string;
  let bob: string;

  beforeEach(() => {
    ann = crypto.randomUUID();
    bob = crypto.randomUUID();
    jar.clear();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const order = (userId: string): Promise<{ id: string }> =>
    prisma.order.create({ data: { userId, totalCents: 1, paymentId: `test_${crypto.randomUUID()}` } });

  it('keeps visitors apart', async () => {
    await addToWishlist(ann, 1);
    const { id } = await order(ann);

    expect(await getWishlist(bob)).toEqual([]);
    expect(await getOrder(bob, id)).toBeNull();
    await removeFromWishlist(bob, 1);
    expect(await getWishlist(ann)).toHaveLength(1);
    expect((await getOrder(ann, id))?.id).toBe(id);
  });

  it('moves a guest into an account without losing or doubling items', async () => {
    await addToWishlist(ann, 1);
    await addToWishlist(ann, 2);
    await addToWishlist(bob, 2);
    const { id } = await order(ann);
    jar.set('market-and-story-guest', ann);

    await mergeGuestInto(bob);

    expect((await getWishlist(bob)).map((item) => item.productId).sort()).toEqual([1, 2]);
    expect((await getOrder(bob, id))?.id).toBe(id);
    expect(await prisma.user.count({ where: { id: ann } })).toBe(0);
    expect(jar.size).toBe(0);
  });

  it('counts requests, then starts again when the window ends', async () => {
    const key = crypto.randomUUID();
    const tryOnce = (): Promise<boolean> => isKeyAllowed(key, 2, 300);
    expect([await tryOnce(), await tryOnce(), await tryOnce()]).toEqual([true, true, false]);
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(await tryOnce()).toBe(true);
  });
});

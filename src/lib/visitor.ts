import 'server-only';

import { cookies } from 'next/headers';

import { z } from 'zod';

import { auth } from '@/auth';
import { prisma } from '@/lib/db';

const GUEST_COOKIE = 'market-and-story-guest';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

// Accounts use cuid ids, so a guest cookie (always a UUID) can never name an account.
const guestIdSchema = z.uuid();

async function getGuestId(): Promise<string | null> {
  const value = (await cookies()).get(GUEST_COOKIE)?.value;
  const parsed = guestIdSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** The signed-in account id, else the private guest id, else null. */
export async function getVisitorId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? getGuestId();
}

/** Only call from a route handler, before the response starts: it may set a cookie. */
export async function getOrCreateVisitorId(): Promise<string> {
  const existing = await getVisitorId();
  if (existing) {
    return existing;
  }

  const id = crypto.randomUUID();
  (await cookies()).set(GUEST_COOKIE, id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: ONE_YEAR_SECONDS,
    path: '/',
  });
  return id;
}

export async function ensureVisitorUser(id: string): Promise<void> {
  await prisma.user.upsert({
    where: { id },
    update: {},
    create: { id, name: 'Guest' },
  });
}

/** Moves everything a guest saved into their account, then forgets the guest. */
export async function mergeGuestInto(userId: string): Promise<void> {
  const guestId = await getGuestId();
  if (!guestId) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    const from = { userId: guestId };

    const [wishlist, readingList, likes] = await Promise.all([
      tx.wishlistItem.findMany({ where: from }),
      tx.readingListItem.findMany({ where: from }),
      tx.articleLike.findMany({ where: from }),
    ]);

    // skipDuplicates: the account may already hold the same item.
    await tx.wishlistItem.createMany({
      data: wishlist.map(({ productId, createdAt }) => ({ userId, productId, createdAt })),
      skipDuplicates: true,
    });
    await tx.readingListItem.createMany({
      data: readingList.map(({ articleId, createdAt }) => ({ userId, articleId, createdAt })),
      skipDuplicates: true,
    });
    await tx.articleLike.createMany({
      data: likes.map(({ articleId, createdAt }) => ({ userId, articleId, createdAt })),
      skipDuplicates: true,
    });
    await tx.order.updateMany({ where: from, data: { userId } });
    await tx.user.deleteMany({ where: { id: guestId } });
  });

  (await cookies()).delete(GUEST_COOKIE);
}

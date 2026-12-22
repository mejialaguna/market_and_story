import 'server-only';

import { Prisma } from '@prisma/client';

import { prisma } from '@/lib/db';
import { ensureVisitorUser } from '@/lib/visitor';

const wishlistInclude = {
  product: {
    select: {
      id: true,
      title: true,
      slug: true,
      price: true,
      thumbnail: true,
      rating: true,
      badge: true,
      category: true,
    },
  },
} satisfies Prisma.WishlistItemInclude;

const readingListInclude = {
  article: {
    select: {
      id: true,
      title: true,
      excerpt: true,
      category: true,
      heroImage: true,
      author: true,
      readTime: true,
      publishedAt: true,
    },
  },
} satisfies Prisma.ReadingListItemInclude;

type WishlistEntry = Prisma.WishlistItemGetPayload<{ include: typeof wishlistInclude }>;
type ReadingListEntry = Prisma.ReadingListItemGetPayload<{ include: typeof readingListInclude }>;

export type AddResult = 'added' | 'exists' | 'not_found';

/** Runs an insert and turns "already there" and "no such item" errors into results. */
async function insert(create: () => Promise<unknown>): Promise<AddResult> {
  try {
    await create();
    return 'added';
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {return 'exists';}
      if (error.code === 'P2003') {return 'not_found';}
    }
    throw error;
  }
}

export async function getWishlist(userId: string | null): Promise<WishlistEntry[]> {
  if (!userId) {return [];}
  return prisma.wishlistItem.findMany({
    where: { userId },
    include: wishlistInclude,
    orderBy: { createdAt: 'desc' },
  });
}

export async function getWishlistProductIds(userId: string | null): Promise<number[]> {
  if (!userId) {return [];}
  const items = await prisma.wishlistItem.findMany({ where: { userId }, select: { productId: true } });
  return items.map((item) => item.productId);
}

export async function addToWishlist(userId: string, productId: number): Promise<AddResult> {
  await ensureVisitorUser(userId);
  return insert(() => prisma.wishlistItem.create({ data: { userId, productId } }));
}

export async function removeFromWishlist(userId: string, productId: number): Promise<void> {
  await prisma.wishlistItem.deleteMany({ where: { userId, productId } });
}

export async function getReadingList(userId: string | null): Promise<ReadingListEntry[]> {
  if (!userId) {return [];}
  return prisma.readingListItem.findMany({
    where: { userId },
    include: readingListInclude,
    orderBy: { createdAt: 'desc' },
  });
}

export async function addToReadingList(userId: string, articleId: string): Promise<AddResult> {
  await ensureVisitorUser(userId);
  return insert(() => prisma.readingListItem.create({ data: { userId, articleId } }));
}

export async function removeFromReadingList(userId: string, articleId: string): Promise<void> {
  await prisma.readingListItem.deleteMany({ where: { userId, articleId } });
}

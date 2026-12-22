import 'server-only';

import { prisma } from '@/lib/db';
import { ensureVisitorUser } from '@/lib/visitor';

export interface LikeState {
  count: number;
  isLiked: boolean;
}

export async function getLikeState(userId: string | null, articleId: string): Promise<LikeState> {
  const [count, mine] = await Promise.all([
    prisma.articleLike.count({ where: { articleId } }),
    userId ? prisma.articleLike.count({ where: { articleId, userId } }) : 0,
  ]);
  return { count, isLiked: mine > 0 };
}

/** Returns false if the article does not exist. */
export async function likeArticle(userId: string, articleId: string): Promise<boolean> {
  if ((await prisma.article.count({ where: { id: articleId } })) === 0) {
    return false;
  }
  await ensureVisitorUser(userId);
  await prisma.articleLike.createMany({ data: [{ userId, articleId }], skipDuplicates: true });
  return true;
}

export async function unlikeArticle(userId: string, articleId: string): Promise<void> {
  await prisma.articleLike.deleteMany({ where: { userId, articleId } });
}

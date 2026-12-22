import 'server-only';

import { prisma } from '@/lib/db';
import { generateEmbedding } from '@/lib/ai/embeddings';

/** Cosine similarity below this is treated as "not a match". Tuned for text-embedding-3-small. */
const MIN_SIMILARITY = 0.25;

export interface ProductMatch {
  id: number;
  title: string;
  slug: string;
  description: string;
  category: string;
  price: number;
  rating: number;
  features: string[];
  brand: string;
  thumbnail: string;
  badge: string | null;
  similarity?: number;
}

export interface ArticleMatch {
  id: string;
  title: string;
  excerpt: string;
  author: string;
  category: string;
  heroImage: string;
  readTime: string;
  publishedAt: string;
  tags: string[];
  similarity?: number;
}

/** Returns null when embeddings are unavailable, so callers fall back to text search. */
export async function embedQuery(query: string): Promise<string | null> {
  try {
    return `[${(await generateEmbedding(query)).join(',')}]`;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Embedding error, using text search:', error);
    return null;
  }
}

export async function findProducts(query: string, vector: string | null, limit: number): Promise<ProductMatch[]> {
  if (vector) {
    const matches = await prisma.$queryRaw<ProductMatch[]>`
      SELECT id, title, slug, description, category, price, rating, features, brand, thumbnail, badge,
        1 - (embedding <=> ${vector}::vector) AS similarity
      FROM "Product"
      WHERE embedding IS NOT NULL
      ORDER BY embedding <=> ${vector}::vector
      LIMIT ${limit}`;
    const good = matches.filter((match) => Number(match.similarity) >= MIN_SIMILARITY);
    // Short words can score low, so a text match below still gets a chance.
    if (good.length > 0) {return good;}
  }

  return prisma.product.findMany({
    where: {
      // eslint-disable-next-line @typescript-eslint/naming-convention
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { tags: { hasSome: query.toLowerCase().split(' ') } },
      ],
    },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      category: true,
      price: true,
      rating: true,
      features: true,
      brand: true,
      thumbnail: true,
      badge: true,
    },
    take: limit,
  });
}

export async function findArticles(query: string, vector: string | null, limit: number): Promise<ArticleMatch[]> {
  if (vector) {
    const matches = await prisma.$queryRaw<ArticleMatch[]>`
      SELECT id, title, excerpt, author, category, "heroImage", "readTime", "publishedAt", tags,
        1 - (embedding <=> ${vector}::vector) AS similarity
      FROM "Article"
      WHERE embedding IS NOT NULL
      ORDER BY embedding <=> ${vector}::vector
      LIMIT ${limit}`;
    const good = matches.filter((match) => Number(match.similarity) >= MIN_SIMILARITY);
    // Short words can score low, so a text match below still gets a chance.
    if (good.length > 0) {return good;}
  }

  return prisma.article.findMany({
    where: {
      // eslint-disable-next-line @typescript-eslint/naming-convention
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { excerpt: { contains: query, mode: 'insensitive' } },
        { tags: { hasSome: query.toLowerCase().split(' ') } },
      ],
    },
    select: {
      id: true,
      title: true,
      excerpt: true,
      author: true,
      category: true,
      heroImage: true,
      readTime: true,
      publishedAt: true,
      tags: true,
    },
    take: limit,
  });
}

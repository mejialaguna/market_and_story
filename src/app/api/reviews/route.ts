import { NextResponse } from 'next/server';

import { z } from 'zod';

import { auth } from '@/auth';
import { prisma } from '@/lib/db';
import { reviewSchema } from '@/lib/content-types';
import { createReview } from '@/lib/dal/reviews';
import { isAllowed, tooManyRequests } from '@/lib/rate-limit';

const bodySchema = reviewSchema.extend({ productId: z.number().int().positive() });

export async function POST(request: Request): Promise<Response> {
  if (!(await isAllowed(request, 'reviews', { perClient: 5, total: 100, windowMs: 60_000 }))) {
    return tooManyRequests('Too many reviews. Please wait a minute.', 60);
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.issues }, { status: 400 });
  }

  try {
    const { productId, rating, comment } = parsed.data;
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { slug: true } });
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // The name comes from the account, never from the request, so nobody can post as someone else.
    const user = (await auth())?.user;
    const review = await createReview({
      productId,
      productSlug: product.slug,
      userName: user?.name || 'Guest',
      userId: user?.id,
      rating,
      comment,
    });
    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error creating review:', error);
    return NextResponse.json({ error: 'Failed to create review' }, { status: 500 });
  }
}

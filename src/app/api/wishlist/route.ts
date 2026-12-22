import { NextResponse } from 'next/server';

import { z } from 'zod';

import { addToWishlist, getWishlist, removeFromWishlist } from '@/lib/dal/saved-items';
import { isAllowed, tooManyRequests } from '@/lib/rate-limit';
import { getVisitorId, getOrCreateVisitorId } from '@/lib/visitor';

const bodySchema = z.object({ productId: z.number().int().positive() });

async function parseBody(request: Request): Promise<z.infer<typeof bodySchema> | null> {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  return parsed.success ? parsed.data : null;
}

export async function GET(): Promise<Response> {
  return NextResponse.json(await getWishlist(await getVisitorId()), {
    headers: [['Cache-Control', 'private, no-store']],
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!(await isAllowed(request, 'wishlist', { perClient: 60, total: 3000, windowMs: 60_000 }))) {
    return tooManyRequests('Too many changes. Please wait a minute.', 60);
  }

  const body = await parseBody(request);
  if (!body) {
    return NextResponse.json({ error: 'productId is required' }, { status: 400 });
  }

  const result = await addToWishlist(await getOrCreateVisitorId(), body.productId);

  if (result === 'exists') {
    return NextResponse.json({ error: 'Already in wishlist' }, { status: 409 });
  }
  if (result === 'not_found') {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true }, { status: 201 });
}

export async function DELETE(request: Request): Promise<Response> {
  const body = await parseBody(request);
  if (!body) {
    return NextResponse.json({ error: 'productId is required' }, { status: 400 });
  }

  const visitorId = await getVisitorId();
  if (visitorId) {
    await removeFromWishlist(visitorId, body.productId);
  }

  return NextResponse.json({ success: true });
}

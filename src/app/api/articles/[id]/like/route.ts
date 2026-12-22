import { NextResponse } from 'next/server';

import { getLikeState, likeArticle, unlikeArticle } from '@/lib/dal/likes';
import { isAllowed, tooManyRequests } from '@/lib/rate-limit';
import { getOrCreateVisitorId, getVisitorId } from '@/lib/visitor';

interface Context {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: Context): Promise<Response> {
  if (!(await isAllowed(request, 'like', { perClient: 60, total: 3000, windowMs: 60_000 }))) {
    return tooManyRequests('Too many changes. Please wait a minute.', 60);
  }

  const { id } = await params;
  const visitorId = await getOrCreateVisitorId();

  if (!(await likeArticle(visitorId, id))) {
    return NextResponse.json({ error: 'Article not found' }, { status: 404 });
  }
  return NextResponse.json(await getLikeState(visitorId, id));
}

export async function DELETE(_request: Request, { params }: Context): Promise<Response> {
  const { id } = await params;
  const visitorId = await getVisitorId();

  if (visitorId) {
    await unlikeArticle(visitorId, id);
  }
  return NextResponse.json(await getLikeState(visitorId, id));
}

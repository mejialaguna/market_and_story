import { NextResponse } from 'next/server';

import { z } from 'zod';

import { addToReadingList, getReadingList, removeFromReadingList } from '@/lib/dal/saved-items';
import { isAllowed, tooManyRequests } from '@/lib/rate-limit';
import { getVisitorId, getOrCreateVisitorId } from '@/lib/visitor';

const bodySchema = z.object({ articleId: z.string().min(1).max(100) });

async function parseBody(request: Request): Promise<z.infer<typeof bodySchema> | null> {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  return parsed.success ? parsed.data : null;
}

export async function GET(): Promise<Response> {
  return NextResponse.json(await getReadingList(await getVisitorId()), {
    headers: [['Cache-Control', 'private, no-store']],
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!(await isAllowed(request, 'reading-list', { perClient: 60, total: 3000, windowMs: 60_000 }))) {
    return tooManyRequests('Too many changes. Please wait a minute.', 60);
  }

  const body = await parseBody(request);
  if (!body) {
    return NextResponse.json({ error: 'articleId is required' }, { status: 400 });
  }

  const result = await addToReadingList(await getOrCreateVisitorId(), body.articleId);

  if (result === 'exists') {
    return NextResponse.json({ error: 'Already in reading list' }, { status: 409 });
  }
  if (result === 'not_found') {
    return NextResponse.json({ error: 'Article not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true }, { status: 201 });
}

export async function DELETE(request: Request): Promise<Response> {
  const body = await parseBody(request);
  if (!body) {
    return NextResponse.json({ error: 'articleId is required' }, { status: 400 });
  }

  const visitorId = await getVisitorId();
  if (visitorId) {
    await removeFromReadingList(visitorId, body.articleId);
  }

  return NextResponse.json({ success: true });
}

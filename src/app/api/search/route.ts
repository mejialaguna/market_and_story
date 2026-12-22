import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

import { embedQuery, findArticles, findProducts } from '@/lib/ai/search';
import { isAllowed } from '@/lib/rate-limit';

const MAX_QUERY_LENGTH = 200;

export async function GET(request: NextRequest): Promise<Response> {
  const query = request.nextUrl.searchParams.get('q')?.trim().slice(0, MAX_QUERY_LENGTH);

  if (!query) {
    return NextResponse.json({ products: [], articles: [] });
  }

  // Over the limit, visitors still get text search, which makes no paid AI call.
  const canUseAi = await isAllowed(request, 'search', { perClient: 40, total: 600, windowMs: 60_000 });
  const vector = canUseAi ? await embedQuery(query) : null;

  const [products, articles] = await Promise.all([
    findProducts(query, vector, 12),
    findArticles(query, vector, 6),
  ]);

  return NextResponse.json({ products, articles });
}

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

import { isCrossSite } from '@/lib/cross-site';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/** Stops other websites from posting to our API with a visitor's browser. */
export function proxy(request: NextRequest): NextResponse {
  if (!SAFE_METHODS.includes(request.method) && isCrossSite(request)) {
    return NextResponse.json({ error: 'Cross-site request refused' }, { status: 403 });
  }
  return NextResponse.next();
}

export const config = { matcher: '/api/:path*' };

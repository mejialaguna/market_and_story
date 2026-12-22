import { NextResponse } from 'next/server';

import { auth } from '@/auth';
import { getWishlistProductIds } from '@/lib/dal/saved-items';
import { getOrCreateVisitorId } from '@/lib/visitor';

export async function GET(): Promise<Response> {
  // Sets the guest cookie before the first save. Otherwise two quick saves would each make a new guest.
  const visitorId = await getOrCreateVisitorId();
  const session = await auth();

  return NextResponse.json(
    { isSignedIn: Boolean(session?.user), wishlistIds: await getWishlistProductIds(visitorId) },
    { headers: [['Cache-Control', 'private, no-store']] },
  );
}

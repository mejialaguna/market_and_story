import { NextResponse } from 'next/server';

import { signOut } from '@/auth';
import { readJson } from '@/lib/account';

export async function POST(request: Request): Promise<Response> {
  if ((await readJson(request)) === null) {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
  await signOut({ redirect: false });
  return NextResponse.json({ success: true });
}

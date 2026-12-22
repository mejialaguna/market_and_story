import { NextResponse } from 'next/server';

import { AuthError } from 'next-auth';

import { signIn } from '@/auth';
import { loginSchema, readJson } from '@/lib/account';
import { prisma } from '@/lib/db';
import { isAllowed, isKeyAllowed, tooManyRequests } from '@/lib/rate-limit';
import { mergeGuestInto } from '@/lib/visitor';

const FIFTEEN_MINUTES = 15 * 60_000;

export async function POST(request: Request): Promise<Response> {
  const parsed = loginSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please check your email and password.' }, { status: 400 });
  }

  const { email, password } = parsed.data;
  const canTry =
    (await isAllowed(request, 'login', { perClient: 10, total: 1000, windowMs: FIFTEEN_MINUTES })) &&
    (await isKeyAllowed(`login:email:${email}`, 20, FIFTEEN_MINUTES));
  if (!canTry) {
    return tooManyRequests('Too many tries. Please wait 15 minutes.', 900);
  }

  try {
    await signIn('credentials', { email, password, redirect: false });
  } catch (error) {
    if (error instanceof AuthError && error.type === 'CredentialsSignin') {
      return NextResponse.json({ error: 'Wrong email or password.' }, { status: 401 });
    }
    throw error;
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
  await mergeGuestInto(user.id);

  return NextResponse.json({ success: true });
}

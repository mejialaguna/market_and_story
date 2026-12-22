import { NextResponse } from 'next/server';

import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';

import { signIn } from '@/auth';
import { readJson, signupSchema } from '@/lib/account';
import { prisma } from '@/lib/db';
import { isAllowed, tooManyRequests } from '@/lib/rate-limit';
import { mergeGuestInto } from '@/lib/visitor';

export async function POST(request: Request): Promise<Response> {
  if (!(await isAllowed(request, 'signup', { perClient: 10, total: 300, windowMs: 60 * 60_000 }))) {
    return tooManyRequests('Too many tries. Please wait an hour.', 3600);
  }

  const parsed = signupSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please check the form and try again.' }, { status: 400 });
  }

  const { name, email, password } = parsed.data;

  let userId: string;
  try {
    const user = await prisma.user.create({
      data: { name, email, password: await bcrypt.hash(password, 12) },
      select: { id: true },
    });
    userId = user.id;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'This email already has an account. Please sign in.' }, { status: 409 });
    }
    throw error;
  }

  await signIn('credentials', { email, password, redirect: false });
  await mergeGuestInto(userId);

  return NextResponse.json({ success: true }, { status: 201 });
}

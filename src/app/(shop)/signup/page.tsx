import type { JSX } from 'react';

import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import { AuthForm } from '@/components/auth-form';

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Make an account - market&story' };

export default async function SignupPage(): Promise<JSX.Element> {
  if ((await auth())?.user) {
    redirect('/account');
  }
  return <AuthForm mode='signup' />;
}

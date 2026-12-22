import type { JSX } from 'react';

import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import { AuthForm } from '@/components/auth-form';

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Sign in - market&story' };

export default async function LoginPage(): Promise<JSX.Element> {
  if ((await auth())?.user) {
    redirect('/account');
  }
  return <AuthForm mode='login' />;
}

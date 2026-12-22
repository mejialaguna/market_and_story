'use client';

import { useState, type FC, type JSX } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Resolver } from 'react-hook-form';

import { useVisitor } from '@/components/providers/visitor-provider';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { loginSchema, signupSchema } from '@/lib/account';

interface AuthFields {
  name: string;
  email: string;
  password: string;
}

const COPY = {
  login: {
    title: 'Sign in',
    submit: 'Sign in',
    question: 'New here?',
    otherHref: '/signup',
    otherLabel: 'Make an account',
  },
  signup: {
    title: 'Make an account',
    submit: 'Make account',
    question: 'Already have an account?',
    otherHref: '/login',
    otherLabel: 'Sign in',
  },
};

export const AuthForm: FC<{ mode: 'login' | 'signup' }> = ({ mode }): JSX.Element => {
  const copy = COPY[mode];
  const router = useRouter();
  const { refresh } = useVisitor();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AuthFields>({
    resolver: zodResolver(mode === 'login' ? loginSchema : signupSchema) as unknown as Resolver<AuthFields>,
  });

  const onSubmit = async (values: AuthFields): Promise<void> => {
    setServerError('');
    try {
      const response = await fetch(`/api/account/${mode}`, {
        method: 'POST',
        // eslint-disable-next-line @typescript-eslint/naming-convention
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (response.ok) {
        await refresh();
        router.push('/account');
        router.refresh();
        return;
      }
      const data = await response.json();
      setServerError(data.error);
    } catch {
      setServerError('Something went wrong. Please try again.');
    }
  };

  const field = (name: keyof AuthFields, label: string, type: string, autoComplete: string): JSX.Element => (
    <div className='space-y-2'>
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        {...register(name)}
      />
      {errors[name] && (
        <p id={`${name}-error`} className='text-xs text-red-600'>{errors[name]?.message}</p>
      )}
    </div>
  );

  return (
    <main className='flex-1'>
      <div className='container mx-auto max-w-md px-4 py-16'>
        <Card className='p-6'>
          <h1 className='font-serif text-3xl font-semibold'>{copy.title}</h1>
          {mode === 'signup' && (
            <p className='text-sm text-muted-foreground'>
              This is a demo. Please do not use a password that you use on other sites.
            </p>
          )}
          <form method='post' onSubmit={handleSubmit(onSubmit)} className='space-y-4' noValidate>
            {mode === 'signup' && field('name', 'Name', 'text', 'name')}
            {field('email', 'Email', 'email', 'email')}
            {field('password', 'Password', 'password', mode === 'login' ? 'current-password' : 'new-password')}
            {serverError && <p role='alert' className='text-sm text-red-600'>{serverError}</p>}
            <Button type='submit' className='w-full' disabled={isSubmitting}>
              {isSubmitting ? 'Please wait...' : copy.submit}
            </Button>
          </form>
          <p className='text-sm text-muted-foreground'>
            {copy.question}{' '}
            <Link href={copy.otherHref} className='text-accent underline'>{copy.otherLabel}</Link>
          </p>
        </Card>
      </div>
    </main>
  );
};

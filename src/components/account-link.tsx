'use client';

import type { FC, JSX } from 'react';

import Link from 'next/link';

import { User } from 'lucide-react';

import { useVisitor } from '@/components/providers/visitor-provider';
import { Button } from '@/components/ui/button';

export const AccountLink: FC = (): JSX.Element => {
  const { isSignedIn } = useVisitor();

  return (
    <Button variant='ghost' size='icon' asChild>
      <Link href={isSignedIn ? '/account' : '/login'}>
        <User className='h-5 w-5' />
        <span className='sr-only'>{isSignedIn ? 'Your account' : 'Sign in'}</span>
      </Link>
    </Button>
  );
};

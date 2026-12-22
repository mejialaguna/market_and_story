'use client';

import { useState, type FC, type JSX } from 'react';

import { useRouter } from 'next/navigation';

import { useVisitor } from '@/components/providers/visitor-provider';
import { Button } from '@/components/ui/button';

export const SignOutButton: FC = (): JSX.Element => {
  const router = useRouter();
  const { refresh } = useVisitor();
  const [isLeaving, setIsLeaving] = useState(false);

  const handleClick = async (): Promise<void> => {
    setIsLeaving(true);
    try {
      const response = await fetch('/api/account/logout', {
        method: 'POST',
        // eslint-disable-next-line @typescript-eslint/naming-convention
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (response.ok) {
        await refresh();
        router.push('/');
        router.refresh();
        return;
      }
    } catch {
      // Fall through, so the button works again.
    }
    setIsLeaving(false);
  };

  return (
    <Button variant='outline' onClick={handleClick} disabled={isLeaving}>
      {isLeaving ? 'Signing out...' : 'Sign out'}
    </Button>
  );
};

'use client';

import { useEffect, useRef, useState, type FC, type JSX } from 'react';

import { Check, Share2 } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface ShareButtonProps {
  title: string;
  showLabel?: boolean;
}

export const ShareButton: FC<ShareButtonProps> = ({ title, showLabel = false }): JSX.Element => {
  const [result, setResult] = useState<'copied' | 'failed' | null>(null);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const handleClick = async (): Promise<void> => {
    const url = window.location.href;
    if (typeof navigator.share === 'function') {
      // Rejects when the person closes the share menu, which is fine.
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setResult('copied');
    } catch {
      setResult('failed');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setResult(null), 3000);
  };

  const message = result && (result === 'copied' ? 'Link copied' : 'Could not copy the link');

  return (
    <>
      <Button
        variant='ghost'
        size={showLabel ? 'sm' : 'icon'}
        className='gap-2'
        onClick={handleClick}
        aria-label='Share'
      >
        {result === 'copied' ? <Check className='h-5 w-5' /> : <Share2 className='h-5 w-5' />}
        {showLabel && (message ?? 'Share')}
      </Button>
      <span role='status' className='sr-only'>{message}</span>
    </>
  );
};

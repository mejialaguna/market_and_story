'use client';

import { useState, type FC, type JSX } from 'react';

import { useRouter } from 'next/navigation';

import { Heart } from 'lucide-react';

import { useVisitor } from '@/components/providers/visitor-provider';
import { Button } from '@/components/ui/button';

interface LikeButtonProps {
  articleId: string;
  initialState: { count: number; isLiked: boolean };
}

export const LikeButton: FC<LikeButtonProps> = ({ articleId, initialState }): JSX.Element => {
  const router = useRouter();
  const { whenReady } = useVisitor();
  const [state, setState] = useState(initialState);
  const [isSaving, setIsSaving] = useState(false);

  const handleClick = async (): Promise<void> => {
    if (isSaving) {return;}
    setIsSaving(true);
    await whenReady();
    try {
      const response = await fetch(`/api/articles/${encodeURIComponent(articleId)}/like`, {
        method: state.isLiked ? 'DELETE' : 'POST',
      });
      if (response.ok) {
        setState(await response.json());
        // Replaces the page copy that the Back button would show.
        router.refresh();
      }
    } catch {
      // The heart stays as it was, which shows that nothing changed.
    }
    setIsSaving(false);
  };

  return (
    <Button
      variant='ghost'
      size='sm'
      className='group gap-2'
      onClick={handleClick}
      aria-disabled={isSaving}
      aria-pressed={state.isLiked}
      aria-label={`Like this story. ${state.count} likes`}
    >
      <Heart className={`h-5 w-5 ${state.isLiked ? 'fill-accent text-accent group-hover:fill-current group-hover:text-accent-foreground' : ''}`} />
      <span>{state.count}</span>
    </Button>
  );
};

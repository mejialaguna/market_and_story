'use client';

import { useState, type FC, type JSX, type MouseEvent } from 'react';

import { Heart } from 'lucide-react';

import { useVisitor } from '@/components/providers/visitor-provider';
import { cn } from '@/lib/utils';

interface WishlistHeartProps {
  productId: number;
  title: string;
}

/** Small heart for product cards. The card is a link, so the click must not open it. */
export const WishlistHeart: FC<WishlistHeartProps> = ({ productId, title }): JSX.Element => {
  const { isInWishlist, setInWishlist } = useVisitor();
  const [isSaving, setIsSaving] = useState(false);
  const isSaved = isInWishlist(productId);

  const handleClick = async (event: MouseEvent): Promise<void> => {
    event.preventDefault();
    event.stopPropagation();
    if (isSaving) {return;}
    setIsSaving(true);
    await setInWishlist(productId, !isSaved);
    setIsSaving(false);
  };

  return (
    <button
      type='button'
      onClick={handleClick}
      // Not `disabled`: that would drop keyboard focus, and let the click reach the card link.
      aria-disabled={isSaving}
      aria-label={isSaved ? `Remove ${title} from wishlist` : `Add ${title} to wishlist`}
      className={cn(
        'absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-black flex items-center justify-center transition-all group-hover:opacity-100 focus-visible:opacity-100',
        // Touch screens have no hover, so there the heart always shows.
        !isSaved && '[@media(hover:hover)]:opacity-0',
      )}
    >
      <Heart className={cn('h-4 w-4', isSaved && 'fill-accent text-accent')} />
    </button>
  );
};

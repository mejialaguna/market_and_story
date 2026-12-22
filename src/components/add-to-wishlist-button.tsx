'use client';

import { useState, type FC, type JSX } from 'react';

import { Heart } from 'lucide-react';

import { useVisitor } from '@/components/providers/visitor-provider';
import { Button } from '@/components/ui/button';

interface AddToWishlistButtonProps {
  productId: number;
}

export const AddToWishlistButton: FC<AddToWishlistButtonProps> = ({ productId }): JSX.Element => {
  const { isInWishlist, setInWishlist } = useVisitor();
  const [isSaving, setIsSaving] = useState(false);
  const isSaved = isInWishlist(productId);

  const handleToggle = async (): Promise<void> => {
    if (isSaving) {return;}
    setIsSaving(true);
    await setInWishlist(productId, !isSaved);
    setIsSaving(false);
  };

  return (
    <Button
      size='lg'
      variant='outline'
      className='group'
      onClick={handleToggle}
      aria-disabled={isSaving}
      aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      <Heart className={`h-5 w-5 ${isSaved ? 'fill-accent text-accent group-hover:fill-current group-hover:text-accent-foreground' : ''}`} />
    </Button>
  );
};

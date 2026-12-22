import type { FC, JSX } from 'react';

import type { Product } from '@/lib/content-types';

import { Badge } from './ui/badge';
import { Card } from './ui/card';
import ProductImage from './product-image';
import { WishlistHeart } from './wishlist-heart';

interface ProductCardProps {
  product: Product;
  showExtendedInfo?: boolean;
  categoryStyle?: string;
  priority?: boolean;
}

export const ProductCard: FC<ProductCardProps> = ({
  product,
  showExtendedInfo = true,
  categoryStyle = '',
  priority = false,
}): JSX.Element => {

  return (
    <Card className='group overflow-hidden border-border hover:shadow-lg transition-all duration-300'>
      <div className='relative aspect-square overflow-hidden bg-muted'>
        <ProductImage
          product={product}
          className='object-cover group-hover:scale-105 transition-transform duration-300'
          priority={priority}
        />
        {showExtendedInfo && product.badge && (
          <Badge className='absolute top-3 left-3 bg-accent text-accent-foreground'>
            {product.badge}
          </Badge>
        )}
        {showExtendedInfo && (
          <WishlistHeart productId={product.id} title={product.title} />
        )}
      </div>
      <div className='p-4 space-y-2'>
        <p
          className={
            categoryStyle ||
            'text-xs text-muted-foreground uppercase tracking-wide'
          }
        >
          {product.category}
        </p>
        {showExtendedInfo && (
          <>
            <h3 className='font-medium'>{product.title}</h3>
            <p className='text-sm font-semibold'>${product.price}</p>
          </>
        )}
      </div>
    </Card>
  );
};

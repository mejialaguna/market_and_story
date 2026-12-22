'use client';

import { useState, type FC, type JSX } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { CartLoading } from '@/components/cart-loading';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useCart } from '@/components/providers/cart-provider';
import { formatCents, sumCents, toCents } from '@/lib/checkout';
import type { TestOutcome } from '@/lib/payments';

export const CheckoutForm: FC = (): JSX.Element => {
  const router = useRouter();
  const { items, setPrices, clearCart, isLoaded } = useCart();
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState('');

  const lines = items.map((item) => ({ ...item, unitPriceCents: toCents(item.price) }));
  const totalCents = sumCents(lines);

  const pay = async (outcome: TestOutcome): Promise<void> => {
    if (isPaying) {return;}
    setIsPaying(true);
    setError('');
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        // eslint-disable-next-line @typescript-eslint/naming-convention
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map(({ productId, quantity }) => ({ productId, quantity })),
          expectedTotalCents: totalCents,
          outcome,
        }),
      });
      const data = await response.json();

      if (response.ok) {
        clearCart();
        // Stay in the paying state while the order page loads, so nobody pays twice.
        router.replace(`/orders/${data.orderId}`);
        return;
      }

      if (Array.isArray(data.prices)) {
        setPrices(data.prices);
      }
      setError(data.error);
    } catch {
      setError('Something went wrong. Please try again.');
    }
    setIsPaying(false);
  };

  if (!isLoaded) {
    return <CartLoading />;
  }

  if (items.length === 0) {
    return (
      <main className='flex-1'>
        <div className='container mx-auto px-4 py-20 text-center space-y-6'>
          <h1 className='font-serif text-3xl font-semibold'>
            {isPaying ? 'Placing your order...' : 'Your bag is empty'}
          </h1>
          {!isPaying && (
            <Button asChild>
              <Link href='/products'>Continue Shopping</Link>
            </Button>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className='flex-1'>
      <div className='container mx-auto max-w-xl px-4 sm:px-6 lg:px-8 py-12 space-y-6'>
        <h1 className='font-serif text-4xl font-semibold'>Checkout</h1>

        <p className='rounded-md border border-accent/30 bg-accent/5 p-4 text-sm'>
          This is a demo checkout. No money is taken and nothing is shipped.
        </p>

        <Card className='p-6 gap-4'>
          <h2 className='font-semibold text-lg'>Your order</h2>
          <ul className='space-y-2 text-sm'>
            {lines.map((line) => (
              <li key={line.productId} className='flex justify-between gap-4'>
                <span>{line.title} × {line.quantity}</span>
                <span>{formatCents(line.unitPriceCents * line.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className='flex justify-between border-t pt-4 font-semibold'>
            <span>Total</span>
            <span>{formatCents(totalCents)}</span>
          </div>
        </Card>

        {error && <p role='alert' className='text-sm text-red-600'>{error}</p>}

        <div className='space-y-3'>
          <Button className='w-full aria-disabled:opacity-50' size='lg' aria-disabled={isPaying} onClick={() => pay('approve')}>
            {isPaying ? 'Please wait...' : `Pay ${formatCents(totalCents)} (test)`}
          </Button>
          <Button className='w-full aria-disabled:opacity-50' variant='outline' aria-disabled={isPaying} onClick={() => pay('decline')}>
            Try a declined payment
          </Button>
          <Button className='w-full' variant='ghost' asChild>
            <Link href='/cart'>Back to bag</Link>
          </Button>
        </div>
      </div>
    </main>
  );
};

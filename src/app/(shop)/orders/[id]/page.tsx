import type { JSX } from 'react';

import Link from 'next/link';
import { notFound } from 'next/navigation';

import { CheckCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatCents } from '@/lib/checkout';
import { getOrder } from '@/lib/dal/orders';
import { getVisitorId } from '@/lib/visitor';

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Your order - market&story' };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function OrderPage({ params }: PageProps): Promise<JSX.Element> {
  const { id } = await params;
  const order = await getOrder(await getVisitorId(), id);

  if (!order) {
    notFound();
  }

  return (
    <main className='flex-1'>
      <div className='container mx-auto max-w-xl px-4 sm:px-6 lg:px-8 py-12 space-y-6'>
        <div className='text-center space-y-3'>
          <CheckCircle className='h-12 w-12 mx-auto text-accent' />
          <h1 className='font-serif text-3xl font-semibold'>Thank you!</h1>
          <p className='text-sm text-muted-foreground'>Order {order.id}</p>
          <p className='text-sm text-muted-foreground'>
            This is a demo order. No money was taken and nothing will be shipped.
          </p>
        </div>

        <Card className='p-6 gap-4'>
          <ul className='space-y-2 text-sm'>
            {order.items.map((item) => (
              <li key={item.id} className='flex justify-between gap-4'>
                <span>{item.title} × {item.quantity}</span>
                <span>{formatCents(item.unitPriceCents * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className='flex justify-between border-t pt-4 font-semibold'>
            <span>Total</span>
            <span>{formatCents(order.totalCents)}</span>
          </div>
        </Card>

        <Button className='w-full' asChild>
          <Link href='/products'>Continue Shopping</Link>
        </Button>
      </div>
    </main>
  );
}

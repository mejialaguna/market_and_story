import type { JSX } from 'react';

import Link from 'next/link';
import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import { SignOutButton } from '@/components/sign-out-button';
import { Card } from '@/components/ui/card';
import { formatCents } from '@/lib/checkout';
import { getOrders } from '@/lib/dal/orders';

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Your account - market&story' };

export default async function AccountPage(): Promise<JSX.Element> {
  const user = (await auth())?.user;
  if (!user?.id) {
    redirect('/login');
  }

  const orders = await getOrders(user.id);

  return (
    <main className='flex-1'>
      <div className='container mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-12 space-y-8'>
        <div className='flex items-start justify-between gap-4'>
          <div className='min-w-0 wrap-anywhere'>
            <h1 className='font-serif text-3xl font-semibold'>Hello, {user.name}</h1>
            <p className='text-sm text-muted-foreground'>{user.email}</p>
          </div>
          <SignOutButton />
        </div>

        <div className='flex gap-6 text-sm'>
          <Link href='/wishlist' className='text-accent underline'>Your wishlist</Link>
          <Link href='/reading-list' className='text-accent underline'>Your reading list</Link>
        </div>

        <section className='space-y-4'>
          <h2 className='font-serif text-2xl font-semibold'>Your orders</h2>
          {orders.length === 0 ? (
            <p className='text-sm text-muted-foreground'>You have no orders yet.</p>
          ) : (
            orders.map((order) => (
              <Link key={order.id} href={`/orders/${order.id}`} className='block'>
                <Card className='p-4 gap-1 hover:shadow-md transition-shadow'>
                  <div className='flex justify-between text-sm font-medium'>
                    <span>{order.createdAt.toLocaleDateString('en-US', { dateStyle: 'medium' })}</span>
                    <span>{formatCents(order.totalCents)}</span>
                  </div>
                  <p className='text-sm text-muted-foreground'>
                    {order.items.map((item) => `${item.title} × ${item.quantity}`).join(', ')}
                  </p>
                </Card>
              </Link>
            ))
          )}
        </section>
      </div>
    </main>
  );
}

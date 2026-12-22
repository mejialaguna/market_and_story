import type { FC, JSX } from 'react';

/** Shown until the bag has been read from the browser's storage. */
export const CartLoading: FC = (): JSX.Element => (
  <main className='flex-1'>
    <p role='status' className='py-20 text-center text-muted-foreground'>Loading your bag...</p>
  </main>
);

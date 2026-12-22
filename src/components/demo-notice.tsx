import type { FC, JSX } from 'react';

export const DemoNotice: FC = (): JSX.Element => (
  <aside aria-label='About this site' className='bg-foreground px-4 py-2 text-center text-xs text-background'>
    <strong className='font-semibold'>Demo project.</strong> Nothing here is really for sale.
    Try the chat: ask it to compare two headphones.
  </aside>
);

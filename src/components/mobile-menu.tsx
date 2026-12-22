'use client';

import type { FC, JSX } from 'react';

import Link from 'next/link';

import { Menu } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// Must be a Client Component. Radix's trigger cannot read an `asChild` button that a Server
// Component streams in as a lazy element: it renders nothing, which breaks hydration.
export const MobileMenu: FC = (): JSX.Element => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' size='icon' className='md:hidden'>
          <Menu className='h-5 w-5' />
          <span className='sr-only'>Menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-56'>
        <DropdownMenuItem asChild>
          <Link href='/products'>Shop</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href='/articles'>Stories</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href='/product-reels'>Product Reels</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className='sm:hidden'>
          <Link href='/search'>Search</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className='sm:hidden'>
          <Link href='/reading-list'>Reading List</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

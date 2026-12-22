import { Playfair_Display, Inter } from 'next/font/google';

import { CartProvider } from '@/components/providers/cart-provider';
import { VisitorProvider } from '@/components/providers/visitor-provider';

import type { Metadata } from 'next';
import './globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'market&story - Modern Retail & Media',
  description: 'Discover curated products and inspiring stories',
  icons: {
    icon: 'https://res.cloudinary.com/jlml/image/upload/v1765993699/market_and_story/logo.png',
    apple: 'https://res.cloudinary.com/jlml/image/upload/v1765993699/market_and_story/logo.png'
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.ReactElement {
  return (
    <html lang='en' className={`${inter.variable} ${playfair.variable}`}>
      <body className='antialiased'>
        <CartProvider>
          <VisitorProvider>{children}</VisitorProvider>
        </CartProvider>
      </body>
    </html>
  );
}

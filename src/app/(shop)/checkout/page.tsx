import type { JSX } from 'react';

import { CheckoutForm } from '@/components/checkout-form';

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Checkout - market&story' };

export default function CheckoutPage(): JSX.Element {
  return <CheckoutForm />;
}

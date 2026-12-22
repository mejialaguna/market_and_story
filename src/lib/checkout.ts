import { z } from 'zod';

import { MAX_QUANTITY } from '@/lib/cart-limits';

export const checkoutSchema = z.object({
  items: z.array(z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(MAX_QUANTITY),
  })).min(1).max(100),
  /** The total the shopper saw. The order stops if it differs from the real one. */
  expectedTotalCents: z.number().int().nonnegative(),
  outcome: z.enum(['approve', 'decline']),
});

export interface CheckoutProduct {
  id: number;
  title: string;
  price: number;
  stock: number;
}

export interface OrderLine {
  productId: number;
  title: string;
  unitPriceCents: number;
  quantity: number;
}

export type PricedOrder = { ok: true; lines: OrderLine[]; totalCents: number } | { ok: false; error: string };

export function toCents(price: number): number {
  return Math.round(price * 100);
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function sumCents(lines: Array<{ unitPriceCents: number; quantity: number }>): number {
  return lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
}

/** Builds the order from database products, never from prices the browser sent. */
export function priceOrder(
  items: Array<{ productId: number; quantity: number }>,
  products: CheckoutProduct[],
): PricedOrder {
  const quantities = new Map<number, number>();
  for (const { productId, quantity } of items) {
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }

  const lines: OrderLine[] = [];
  for (const [productId, quantity] of quantities) {
    const product = products.find((p) => p.id === productId);
    if (!product) {
      return { ok: false, error: 'An item in your bag is no longer sold. Please remove it.' };
    }
    if (product.stock < quantity) {
      return { ok: false, error: `Only ${product.stock} of "${product.title}" left. Please change the amount.` };
    }
    lines.push({ productId, title: product.title, unitPriceCents: toCents(product.price), quantity });
  }

  return { ok: true, lines, totalCents: sumCents(lines) };
}

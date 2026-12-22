import { describe, expect, it } from 'vitest';

import { checkoutSchema, priceOrder } from '@/lib/checkout';
import { takeTestPayment } from '@/lib/payments';

const products = [
  { id: 1, title: 'Vase', price: 49.99, stock: 5 },
  { id: 2, title: 'Lamp', price: 0.1, stock: 50 },
];

describe('priceOrder', () => {
  it('uses database prices and exact cents', () => {
    const order = priceOrder([{ productId: 1, quantity: 3 }, { productId: 2, quantity: 3 }], products);
    expect(order).toMatchObject({ ok: true, totalCents: 14997 + 30 });
  });

  it('adds repeated items together before the stock check', () => {
    const order = priceOrder([{ productId: 1, quantity: 3 }, { productId: 1, quantity: 3 }], products);
    expect(order.ok).toBe(false);
  });

  it('rejects unknown products', () => {
    expect(priceOrder([{ productId: 9, quantity: 1 }], products).ok).toBe(false);
  });
});

describe('checkoutSchema', () => {
  it('rejects empty bags and bad amounts', () => {
    const base = { expectedTotalCents: 1, outcome: 'approve' };
    expect(checkoutSchema.safeParse({ ...base, items: [] }).success).toBe(false);
    for (const quantity of [0, -1, 1.5, 100]) {
      expect(checkoutSchema.safeParse({ ...base, items: [{ productId: 1, quantity }] }).success).toBe(false);
    }
  });
});

describe('takeTestPayment', () => {
  it('can approve or decline', async () => {
    expect(await takeTestPayment(100, 'approve')).toMatchObject({ ok: true, paymentId: expect.stringMatching(/^test_/) });
    expect(await takeTestPayment(100, 'decline')).toEqual({ ok: false });
  });
});

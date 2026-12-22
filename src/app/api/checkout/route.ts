import { NextResponse } from 'next/server';

import { checkoutSchema, priceOrder } from '@/lib/checkout';
import { createOrder, getCheckoutProducts } from '@/lib/dal/orders';
import { getOrCreateVisitorId } from '@/lib/visitor';
import { takeTestPayment } from '@/lib/payments';
import { isAllowed, tooManyRequests } from '@/lib/rate-limit';

export async function POST(request: Request): Promise<Response> {
  if (!(await isAllowed(request, 'checkout', { perClient: 10, total: 200, windowMs: 60_000 }))) {
    return tooManyRequests('Too many tries. Please wait a minute.', 60);
  }

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Your bag has a problem. Please check it and try again.' }, { status: 400 });
  }

  const { items, expectedTotalCents, outcome } = parsed.data;

  try {
    const order = priceOrder(items, await getCheckoutProducts(items.map((item) => item.productId)));
    if (!order.ok) {
      return NextResponse.json({ error: order.error }, { status: 409 });
    }
    if (order.totalCents !== expectedTotalCents) {
      return NextResponse.json(
        {
          error: 'A price has changed. Please check the new total.',
          prices: order.lines.map((line) => ({ productId: line.productId, price: line.unitPriceCents / 100 })),
        },
        { status: 409 },
      );
    }

    const payment = await takeTestPayment(order.totalCents, outcome);
    if (!payment.ok) {
      return NextResponse.json({ error: 'The test payment was declined. No order was made.' }, { status: 402 });
    }

    const orderId = await createOrder(await getOrCreateVisitorId(), { ...order, paymentId: payment.paymentId });
    return NextResponse.json({ orderId }, { status: 201 });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Checkout error:', error);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}

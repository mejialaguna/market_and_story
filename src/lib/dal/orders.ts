import 'server-only';

import { prisma } from '@/lib/db';
import type { CheckoutProduct, OrderLine } from '@/lib/checkout';
import { ensureVisitorUser } from '@/lib/visitor';

import type { Prisma } from '@prisma/client';

type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

export async function getCheckoutProducts(ids: number[]): Promise<CheckoutProduct[]> {
  return prisma.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, title: true, price: true, stock: true },
  });
}

export async function createOrder(
  userId: string,
  order: { lines: OrderLine[]; totalCents: number; paymentId: string },
): Promise<string> {
  await ensureVisitorUser(userId);
  const { id } = await prisma.order.create({
    data: {
      userId,
      totalCents: order.totalCents,
      paymentId: order.paymentId,
      items: { create: order.lines },
    },
    select: { id: true },
  });
  return id;
}

/** Returns the order only if it belongs to this visitor. */
export async function getOrder(userId: string | null, id: string): Promise<OrderWithItems | null> {
  if (!userId) {return null;}
  return prisma.order.findFirst({ where: { id, userId }, include: { items: true } });
}

/** The newest 50 orders. */
export async function getOrders(userId: string): Promise<OrderWithItems[]> {
  return prisma.order.findMany({ where: { userId }, include: { items: true }, orderBy: { createdAt: 'desc' }, take: 50 });
}

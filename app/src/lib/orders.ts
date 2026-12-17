import 'server-only';
import { Prisma } from '@prisma/client';

/** Fields returned for an order everywhere in the API. */
export const ORDER_INCLUDE = {
  orderItems: { select: { id: true, productId: true, productName: true, quantity: true, priceAtPurchase: true } },
  user: { select: { id: true, email: true, name: true } },
  vendor: { select: { id: true, businessName: true, category: true } },
} satisfies Prisma.OrderInclude;


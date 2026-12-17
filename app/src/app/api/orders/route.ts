import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVendorForUser, requireAuth } from '@/lib/auth';
import { ORDER_INCLUDE } from '@/lib/orders';
import {
  badRequest,
  cleanString,
  isEmail,
  parseId,
  PAYMENT_METHODS,
  readJson,
} from '@/lib/validate';

const MAX_QUANTITY = 1000;

/**
 * Places the cart as one order per vendor.
 * Prices and totals are always taken from the database, never from the browser.
 * Body: { items: [{ productId, quantity }], paymentMethod, shipping: { name, email, address, city, state, pinCode } }
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['USER']);
  if (auth.error) return auth.error;

  try {
    const body = await readJson(request);
    if (!body) return badRequest('Invalid request body');

    // Items
    if (!Array.isArray(body.items) || body.items.length === 0) return badRequest('Your cart is empty');
    if (body.items.length > 100) return badRequest('Too many items in one order');

    const quantities = new Map<number, number>();
    for (const raw of body.items as Array<Record<string, unknown>>) {
      const productId = parseId(raw?.productId);
      const quantity = parseId(raw?.quantity);
      if (!productId || !quantity || quantity > MAX_QUANTITY) {
        return badRequest('Each item needs a valid product and a quantity from 1 to 1000');
      }
      quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
    }

    // Payment + shipping
    const paymentMethod = cleanString(body.paymentMethod, 10).toUpperCase() || 'CASH';
    if (!(PAYMENT_METHODS as readonly string[]).includes(paymentMethod)) {
      return badRequest('Invalid payment method');
    }
    const s = (body.shipping ?? {}) as Record<string, unknown>;
    const shipping = {
      shippingName: cleanString(s.name, 100),
      shippingEmail: cleanString(s.email, 254).toLowerCase(),
      shippingAddress: cleanString(s.address, 200),
      shippingCity: cleanString(s.city, 100),
      shippingState: cleanString(s.state, 100),
      shippingPinCode: cleanString(s.pinCode, 10),
    };
    if (Object.values(shipping).some((v) => !v)) return badRequest('Please fill in all delivery details');
    if (!isEmail(shipping.shippingEmail)) return badRequest('Please enter a valid email');
    if (!/^\d{6}$/.test(shipping.shippingPinCode)) return badRequest('Pin code must be 6 digits');

    // Real prices from the database
    const products = await prisma.product.findMany({
      where: { id: { in: [...quantities.keys()] } },
      select: { id: true, name: true, price: true, vendorId: true },
    });
    if (products.length !== quantities.size) {
      return badRequest('Some items in your cart are no longer available. Please review your cart.');
    }

    const byVendor = new Map<number, typeof products>();
    for (const p of products) {
      byVendor.set(p.vendorId, [...(byVendor.get(p.vendorId) ?? []), p]);
    }

    const orders = await prisma.$transaction(
      [...byVendor.entries()].map(([vendorId, vendorProducts]) => {
        const totalAmount =
          Math.round(
            vendorProducts.reduce((sum, p) => sum + p.price * (quantities.get(p.id) ?? 0), 0) * 100
          ) / 100;
        return prisma.order.create({
          data: {
            userId: auth.session.userId,
            vendorId,
            totalAmount,
            paymentMethod,
            status: 'PENDING',
            ...shipping,
            orderItems: {
              create: vendorProducts.map((p) => ({
                productId: p.id,
                productName: p.name,
                quantity: quantities.get(p.id) ?? 1,
                priceAtPurchase: p.price,
              })),
            },
          },
          include: ORDER_INCLUDE,
        });
      })
    );

    const totalAmount = Math.round(orders.reduce((sum, o) => sum + o.totalAmount, 0) * 100) / 100;

    return NextResponse.json(
      { message: 'Order placed successfully', orders, totalAmount },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json({ message: 'Failed to create order' }, { status: 500 });
  }
}

/**
 * Lists orders the caller may see:
 * users see their own, vendors see orders for their shop, admins see all.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const where: Prisma.OrderWhereInput = {};
    if (auth.session.role === 'USER') {
      where.userId = auth.session.userId;
    } else if (auth.session.role === 'VENDOR') {
      const vendor = await getVendorForUser(auth.session.userId);
      if (!vendor) return NextResponse.json([]);
      where.vendorId = vendor.id;
    }

    const orders = await prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error('Get orders error:', error);
    return NextResponse.json({ message: 'Failed to fetch orders' }, { status: 500 });
  }
}

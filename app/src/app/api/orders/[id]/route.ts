import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVendorForUser, requireAuth, Session } from '@/lib/auth';
import { ORDER_INCLUDE } from '@/lib/orders';
import { badRequest, ORDER_STATUSES, parseId, readJson } from '@/lib/validate';

type Params = { params: Promise<{ id: string }> };

const notFound = () => NextResponse.json({ message: 'Order not found' }, { status: 404 });

/** Returns how the caller relates to the order, or null if they may not see it. */
async function accessFor(session: Session, order: { userId: number; vendorId: number }) {
  if (session.role === 'ADMIN') return 'admin' as const;
  if (session.role === 'USER') return order.userId === session.userId ? ('buyer' as const) : null;
  const vendor = await getVendorForUser(session.userId);
  return vendor && vendor.id === order.vendorId ? ('vendor' as const) : null;
}

export async function GET(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const orderId = parseId((await params).id);
    if (!orderId) return badRequest('Invalid order ID');

    const order = await prisma.order.findUnique({ where: { id: orderId }, include: ORDER_INCLUDE });
    // Answer "not found" for other people's orders so ids cannot be probed.
    if (!order || !(await accessFor(auth.session, order))) return notFound();

    return NextResponse.json(order);
  } catch (error) {
    console.error('Get order error:', error);
    return NextResponse.json({ message: 'Failed to fetch order' }, { status: 500 });
  }
}

/**
 * Status changes:
 * - the vendor (or an admin) moves the order through the delivery steps or cancels it;
 * - the buyer can cancel only while it is still PENDING.
 */
export async function PUT(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const orderId = parseId((await params).id);
    if (!orderId) return badRequest('Invalid order ID');

    const body = await readJson(request);
    const status = typeof body?.status === 'string' ? body.status : '';
    if (!(ORDER_STATUSES as readonly string[]).includes(status)) return badRequest('Invalid status');

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return notFound();

    const access = await accessFor(auth.session, order);
    if (!access) return notFound();

    if (order.status === 'CANCELLED' || order.status === 'DELIVERED') {
      return badRequest(`This order is already ${order.status.toLowerCase()} and cannot be changed`);
    }
    if (access === 'buyer' && !(status === 'CANCELLED' && order.status === 'PENDING')) {
      return NextResponse.json(
        { message: 'You can only cancel an order before the vendor accepts it' },
        { status: 403 }
      );
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { status },
      include: ORDER_INCLUDE,
    });

    return NextResponse.json({ message: 'Order status updated successfully', order: updated });
  } catch (error) {
    console.error('Update order error:', error);
    return NextResponse.json({ message: 'Failed to update order' }, { status: 500 });
  }
}

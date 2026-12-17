import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { badRequest, parseId } from '@/lib/validate';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['ADMIN']);
  if (auth.error) return auth.error;

  try {
    const vendors = await prisma.vendor.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        _count: { select: { products: true, orders: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(vendors);
  } catch (error) {
    console.error('Get vendors error:', error);
    return NextResponse.json({ message: 'Failed to fetch vendors' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAuth(request, ['ADMIN']);
  if (auth.error) return auth.error;

  try {
    const vendorId = parseId(new URL(request.url).searchParams.get('id'));
    if (!vendorId) return badRequest('A valid vendor ID is required');

    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    if (!vendor) return NextResponse.json({ message: 'Vendor not found' }, { status: 404 });

    // Delete the vendor's login too; otherwise a VENDOR account is left with
    // no shop and a broken dashboard. Products and orders cascade.
    await prisma.user.delete({ where: { id: vendor.userId } });

    return NextResponse.json({ message: 'Vendor deleted successfully' });
  } catch (error) {
    console.error('Delete vendor error:', error);
    return NextResponse.json({ message: 'Failed to delete vendor' }, { status: 500 });
  }
}

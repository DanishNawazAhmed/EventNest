import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVendorForUser, requireAuth } from '@/lib/auth';

/** The logged-in vendor's shop details plus a small sales summary. */
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['VENDOR']);
  if (auth.error) return auth.error;

  try {
    const vendor = await getVendorForUser(auth.session.userId);
    if (!vendor) return NextResponse.json({ message: 'Vendor profile not found' }, { status: 404 });

    const [productCount, byStatus, revenue] = await Promise.all([
      prisma.product.count({ where: { vendorId: vendor.id } }),
      prisma.order.groupBy({
        by: ['status'],
        where: { vendorId: vendor.id },
        _count: { _all: true },
      }),
      prisma.order.aggregate({
        where: { vendorId: vendor.id, status: { not: 'CANCELLED' } },
        _sum: { totalAmount: true },
      }),
    ]);

    const ordersByStatus: Record<string, number> = {};
    for (const row of byStatus) ordersByStatus[row.status] = row._count._all;

    return NextResponse.json({
      vendor: {
        id: vendor.id,
        businessName: vendor.businessName,
        category: vendor.category,
        address: vendor.address,
      },
      stats: {
        productCount,
        totalOrders: Object.values(ordersByStatus).reduce((a, b) => a + b, 0),
        ordersByStatus,
        revenue: Math.round((revenue._sum.totalAmount ?? 0) * 100) / 100,
      },
    });
  } catch (error) {
    console.error('Get my vendor error:', error);
    return NextResponse.json({ message: 'Failed to load vendor details' }, { status: 500 });
  }
}

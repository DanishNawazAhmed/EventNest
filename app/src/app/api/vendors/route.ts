import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseId, VENDOR_CATEGORIES } from '@/lib/validate';

// Public list of vendors (no owner emails or user ids are exposed).
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = (searchParams.get('category') || '').toUpperCase();
    const id = parseId(searchParams.get('id'));

    const where: { category?: string; id?: number } = {};
    if (category && (VENDOR_CATEGORIES as readonly string[]).includes(category)) {
      where.category = category;
    }
    if (id) where.id = id;

    const vendors = await prisma.vendor.findMany({
      where,
      select: {
        id: true,
        businessName: true,
        category: true,
        address: true,
        _count: { select: { products: true } },
      },
      orderBy: { businessName: 'asc' },
    });

    return NextResponse.json(vendors);
  } catch (error) {
    console.error('Get vendors error:', error);
    return NextResponse.json({ message: 'Failed to fetch vendors' }, { status: 500 });
  }
}

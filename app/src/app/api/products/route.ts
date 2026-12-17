import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVendorForUser, requireAuth } from '@/lib/auth';
import {
  badRequest,
  cleanImageUrl,
  cleanString,
  parseId,
  parsePrice,
  readJson,
  VENDOR_CATEGORIES,
} from '@/lib/validate';

const SORTS: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  newest: { createdAt: 'desc' },
  'price-asc': { price: 'asc' },
  'price-desc': { price: 'desc' },
  name: { name: 'asc' },
};

// Public product list. Filters: vendorId, category, q (search), sort.
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const vendorId = parseId(searchParams.get('vendorId'));
    const category = (searchParams.get('category') || '').toUpperCase();
    const q = cleanString(searchParams.get('q'), 100);
    const sort = SORTS[searchParams.get('sort') || 'newest'] ?? SORTS.newest;

    const where: Prisma.ProductWhereInput = {};
    if (searchParams.get('vendorId') !== null) {
      if (!vendorId) return badRequest('Invalid vendor ID');
      where.vendorId = vendorId;
    }
    if (category && (VENDOR_CATEGORIES as readonly string[]).includes(category)) {
      where.vendor = { category };
    }
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: { vendor: { select: { id: true, businessName: true, category: true } } },
      orderBy: sort,
      take: 200,
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error('Get products error:', error);
    return NextResponse.json({ message: 'Failed to fetch products' }, { status: 500 });
  }
}

// Vendors add products to their own shop only.
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['VENDOR']);
  if (auth.error) return auth.error;

  try {
    const vendor = await getVendorForUser(auth.session.userId);
    if (!vendor) return NextResponse.json({ message: 'Vendor profile not found' }, { status: 404 });

    const body = await readJson(request);
    if (!body) return badRequest('Invalid request body');

    const name = cleanString(body.productName, 120);
    const price = parsePrice(body.price);
    if (!name) return badRequest('Product name is required');
    if (price === null) return badRequest('Price must be a number greater than 0');

    const imageInput = cleanString(body.imageUrl, 1000);
    const imageUrl = cleanImageUrl(imageInput);
    if (imageInput && !imageUrl) return badRequest('Image URL must start with http:// or https://');

    const product = await prisma.product.create({
      data: {
        name,
        price,
        imageUrl,
        description: cleanString(body.description, 1000) || null,
        vendorId: vendor.id,
      },
      include: { vendor: { select: { id: true, businessName: true, category: true } } },
    });

    return NextResponse.json({ message: 'Product created successfully', product }, { status: 201 });
  } catch (error) {
    console.error('Create product error:', error);
    return NextResponse.json({ message: 'Failed to create product' }, { status: 500 });
  }
}

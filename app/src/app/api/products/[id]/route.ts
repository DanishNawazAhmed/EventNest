import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVendorForUser, requireAuth, Session } from '@/lib/auth';
import {
  badRequest,
  cleanImageUrl,
  cleanString,
  parseId,
  parsePrice,
  readJson,
} from '@/lib/validate';

type Params = { params: Promise<{ id: string }> };

const notFound = () => NextResponse.json({ message: 'Product not found' }, { status: 404 });

/** Loads the product and checks the caller owns it (or is an admin). */
async function loadOwnedProduct(session: Session, productId: number) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return { error: notFound() };
  if (session.role === 'ADMIN') return { product };
  const vendor = await getVendorForUser(session.userId);
  if (!vendor || vendor.id !== product.vendorId) {
    return {
      error: NextResponse.json({ message: 'You can only change your own products' }, { status: 403 }),
    };
  }
  return { product };
}

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const productId = parseId((await params).id);
    if (!productId) return badRequest('Invalid product ID');

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { vendor: { select: { id: true, businessName: true, category: true } } },
    });
    return product ? NextResponse.json(product) : notFound();
  } catch (error) {
    console.error('Get product error:', error);
    return NextResponse.json({ message: 'Failed to fetch product' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request, ['VENDOR', 'ADMIN']);
  if (auth.error) return auth.error;

  try {
    const productId = parseId((await params).id);
    if (!productId) return badRequest('Invalid product ID');

    const owned = await loadOwnedProduct(auth.session, productId);
    if (owned.error) return owned.error;
    const existing = owned.product;

    const body = await readJson(request);
    if (!body) return badRequest('Invalid request body');

    const data: { name?: string; price?: number; imageUrl?: string | null; description?: string | null } = {};

    if (body.productName !== undefined) {
      const name = cleanString(body.productName, 120);
      if (!name) return badRequest('Product name cannot be empty');
      data.name = name;
    }
    if (body.price !== undefined) {
      const price = parsePrice(body.price);
      if (price === null) return badRequest('Price must be a number greater than 0');
      data.price = price;
    }
    if (body.imageUrl !== undefined) {
      const imageInput = cleanString(body.imageUrl, 1000);
      const imageUrl = cleanImageUrl(imageInput);
      if (imageInput && !imageUrl) return badRequest('Image URL must start with http:// or https://');
      data.imageUrl = imageUrl;
    }
    if (body.description !== undefined) {
      data.description = cleanString(body.description, 1000) || null;
    }

    const product = await prisma.product.update({
      where: { id: existing.id },
      data,
      include: { vendor: { select: { id: true, businessName: true, category: true } } },
    });

    return NextResponse.json({ message: 'Product updated successfully', product });
  } catch (error) {
    console.error('Update product error:', error);
    return NextResponse.json({ message: 'Failed to update product' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request, ['VENDOR', 'ADMIN']);
  if (auth.error) return auth.error;

  try {
    const productId = parseId((await params).id);
    if (!productId) return badRequest('Invalid product ID');

    const owned = await loadOwnedProduct(auth.session, productId);
    if (owned.error) return owned.error;

    await prisma.product.delete({ where: { id: productId } });
    return NextResponse.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    return NextResponse.json({ message: 'Failed to delete product' }, { status: 500 });
  }
}

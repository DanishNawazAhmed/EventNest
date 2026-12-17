import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { badRequest, cleanString, isEmail, readJson, VENDOR_CATEGORIES } from '@/lib/validate';

export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request);
    if (!body) return badRequest('Invalid request body');

    const name = cleanString(body.name, 100);
    const email = cleanString(body.email, 254).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const businessName = cleanString(body.businessName, 120);
    const category = cleanString(body.category, 30).toUpperCase();
    const address = cleanString(body.address, 200);

    if (!name || !email || !password || !businessName || !category || !address) {
      return badRequest('Missing required fields');
    }
    if (!isEmail(email)) return badRequest('Please enter a valid email');
    if (password.length < 6 || password.length > 100) {
      return badRequest('Password must be 6 to 100 characters');
    }
    if (!(VENDOR_CATEGORIES as readonly string[]).includes(category)) {
      return badRequest('Invalid category');
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ message: 'User with this email already exists' }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: await hashPassword(password),
        role: 'VENDOR',
        contactDetails: businessName,
        vendors: { create: { businessName, category, address } },
      },
    });

    return NextResponse.json(
      {
        message: 'Vendor account created successfully',
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Vendor sign-up error:', error);
    return NextResponse.json(
      { message: 'An error occurred during vendor sign-up' },
      { status: 500 }
    );
  }
}

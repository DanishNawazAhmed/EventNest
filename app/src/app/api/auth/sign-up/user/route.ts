import { timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { badRequest, cleanString, isEmail, readJson } from '@/lib/validate';

/** Admin accounts can only be created with the code stored in ADMIN_SIGNUP_CODE. */
function isValidAdminCode(code: string): boolean {
  const expected = process.env.ADMIN_SIGNUP_CODE;
  if (!expected || !code) return false;
  const a = Buffer.from(code);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request);
    if (!body) return badRequest('Invalid request body');

    const name = cleanString(body.name, 100);
    const email = cleanString(body.email, 254).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const address = cleanString(body.address, 200);
    const city = cleanString(body.city, 100);
    const secretCode = cleanString(body.secretCode, 200);

    if (!name || !email || !password) return badRequest('Missing required fields');
    if (!isEmail(email)) return badRequest('Please enter a valid email');
    if (password.length < 6 || password.length > 100) {
      return badRequest('Password must be 6 to 100 characters');
    }

    let role = 'USER';
    if (secretCode) {
      if (!isValidAdminCode(secretCode)) return badRequest('Invalid admin secret code');
      role = 'ADMIN';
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
        role,
        contactDetails: JSON.stringify({ address, city }),
      },
    });

    return NextResponse.json(
      {
        message: 'User created successfully',
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Sign-up error:', error);
    return NextResponse.json({ message: 'An error occurred during sign-up' }, { status: 500 });
  }
}

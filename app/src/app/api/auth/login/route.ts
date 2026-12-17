import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { comparePasswords, generateToken, Role } from '@/lib/auth';
import { badRequest, cleanString, readJson } from '@/lib/validate';

export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request);
    if (!body) return badRequest('Invalid request body');

    const email = cleanString(body.email, 254).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) return badRequest('Email and password are required');

    const user = await prisma.user.findUnique({ where: { email } });
    const valid = user ? await comparePasswords(password, user.passwordHash) : false;

    if (!user || !valid) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    const token = generateToken(user.id, user.role as Role);

    return NextResponse.json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ message: 'An error occurred during login' }, { status: 500 });
  }
}

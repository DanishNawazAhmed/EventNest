import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { badRequest, cleanString, isEmail, readJson } from '@/lib/validate';

const MAX_GUESTS = 500;

/** The logged-in user's guest list. */
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['USER']);
  if (auth.error) return auth.error;

  try {
    const guests = await prisma.guest.findMany({
      where: { userId: auth.session.userId },
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json(guests);
  } catch (error) {
    console.error('Get guests error:', error);
    return NextResponse.json({ message: 'Failed to load guests' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ['USER']);
  if (auth.error) return auth.error;

  try {
    const body = await readJson(request);
    if (!body) return badRequest('Invalid request body');

    const name = cleanString(body.name, 100);
    const email = cleanString(body.email, 254).toLowerCase();
    const phone = cleanString(body.phone, 20);
    if (!name) return badRequest('Guest name is required');
    if (email && !isEmail(email)) return badRequest('Please enter a valid email');
    if (phone && !/^[+\d][\d\s-]{5,19}$/.test(phone)) return badRequest('Please enter a valid phone number');

    const count = await prisma.guest.count({ where: { userId: auth.session.userId } });
    if (count >= MAX_GUESTS) return badRequest(`A guest list can have up to ${MAX_GUESTS} guests`);

    const guest = await prisma.guest.create({
      data: { userId: auth.session.userId, name, email: email || null, phone: phone || null },
    });
    return NextResponse.json(guest, { status: 201 });
  } catch (error) {
    console.error('Create guest error:', error);
    return NextResponse.json({ message: 'Failed to add guest' }, { status: 500 });
  }
}

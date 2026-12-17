import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { badRequest, parseId, readJson, RSVP_STATUSES } from '@/lib/validate';

type Params = { params: Promise<{ id: string }> };

const notFound = () => NextResponse.json({ message: 'Guest not found' }, { status: 404 });

/** Update a guest's RSVP status (only on your own list). */
export async function PATCH(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request, ['USER']);
  if (auth.error) return auth.error;

  try {
    const guestId = parseId((await params).id);
    if (!guestId) return badRequest('Invalid guest ID');

    const body = await readJson(request);
    const rsvp = typeof body?.rsvp === 'string' ? body.rsvp : '';
    if (!(RSVP_STATUSES as readonly string[]).includes(rsvp)) return badRequest('Invalid RSVP status');

    const result = await prisma.guest.updateMany({
      where: { id: guestId, userId: auth.session.userId },
      data: { rsvp },
    });
    if (result.count === 0) return notFound();

    return NextResponse.json(await prisma.guest.findUnique({ where: { id: guestId } }));
  } catch (error) {
    console.error('Update guest error:', error);
    return NextResponse.json({ message: 'Failed to update guest' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request, ['USER']);
  if (auth.error) return auth.error;

  try {
    const guestId = parseId((await params).id);
    if (!guestId) return badRequest('Invalid guest ID');

    const result = await prisma.guest.deleteMany({
      where: { id: guestId, userId: auth.session.userId },
    });
    if (result.count === 0) return notFound();

    return NextResponse.json({ message: 'Guest removed' });
  } catch (error) {
    console.error('Delete guest error:', error);
    return NextResponse.json({ message: 'Failed to remove guest' }, { status: 500 });
  }
}

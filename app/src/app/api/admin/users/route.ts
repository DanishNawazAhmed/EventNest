import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { badRequest, parseId } from '@/lib/validate';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ['ADMIN']);
  if (auth.error) return auth.error;

  try {
    // Never send password hashes to the browser.
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json({ message: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAuth(request, ['ADMIN']);
  if (auth.error) return auth.error;

  try {
    const userId = parseId(new URL(request.url).searchParams.get('id'));
    if (!userId) return badRequest('A valid user ID is required');
    if (userId === auth.session.userId) return badRequest('You cannot delete your own account');

    const deleted = await prisma.user.deleteMany({ where: { id: userId } });
    if (deleted.count === 0) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }
    return NextResponse.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json({ message: 'Failed to delete user' }, { status: 500 });
  }
}

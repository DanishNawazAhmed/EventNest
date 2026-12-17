import 'server-only';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const SALT_ROUNDS = 10;
const DEV_FALLBACK_SECRET = 'dev-only-secret-change-me';

export type Role = 'USER' | 'VENDOR' | 'ADMIN';

export interface Session {
  userId: number;
  role: Role;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set (16+ characters) in production');
  }
  return DEV_FALLBACK_SECRET;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePasswords(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(userId: number, role: Role): string {
  return jwt.sign({ userId, role }, getJwtSecret(), { expiresIn: '24h' });
}

export function verifyToken(token: string): Session | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as jwt.JwtPayload;
    if (typeof decoded.userId !== 'number' || typeof decoded.role !== 'string') return null;
    return { userId: decoded.userId, role: decoded.role as Role };
  } catch {
    return null;
  }
}

/** Reads the Bearer token from the request and returns the session, or null. */
export function getSession(request: NextRequest): Session | null {
  const header = request.headers.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  return verifyToken(match[1].trim());
}

type AuthResult =
  | { session: Session; error?: undefined }
  | { session?: undefined; error: NextResponse };

/**
 * Requires a logged-in user with one of the given roles.
 * The role is re-read from the database so deleted users or changed roles
 * cannot keep using an old token.
 */
export async function requireAuth(request: NextRequest, roles?: Role[]): Promise<AuthResult> {
  const session = getSession(request);
  if (!session) {
    return { error: NextResponse.json({ message: 'Please log in' }, { status: 401 }) };
  }
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true },
  });
  if (!user) {
    return { error: NextResponse.json({ message: 'Account not found' }, { status: 401 }) };
  }
  const current: Session = { userId: user.id, role: user.role as Role };
  if (roles && !roles.includes(current.role)) {
    return {
      error: NextResponse.json({ message: 'You do not have access to this' }, { status: 403 }),
    };
  }
  return { session: current };
}

/** Returns the vendor row that belongs to the logged-in vendor user. */
export async function getVendorForUser(userId: number) {
  return prisma.vendor.findUnique({ where: { userId } });
}

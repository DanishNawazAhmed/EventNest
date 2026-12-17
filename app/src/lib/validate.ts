import { NextResponse } from 'next/server';

export const VENDOR_CATEGORIES = ['CATERING', 'FLORIST', 'DECORATION', 'LIGHTING'] as const;

export const ORDER_STATUSES = [
  'PENDING',
  'RECEIVED',
  'READY_FOR_SHIPPING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;

export const PAYMENT_METHODS = ['CASH', 'UPI'] as const;

export const RSVP_STATUSES = ['INVITED', 'ATTENDING', 'DECLINED'] as const;

/** Parses a positive integer id; returns null when it is not a valid id. */
export function parseId(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(String(value ?? '').trim());
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** Parses a price: a finite number between 0.01 and 10,000,000, rounded to 2 decimals. */
export function parsePrice(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(String(value ?? '').trim());
  if (!Number.isFinite(n) || n <= 0 || n > 10_000_000) return null;
  return Math.round(n * 100) / 100;
}

export function cleanString(value: unknown, maxLength = 200): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}

/** Only allow http(s) image links, so no javascript: or data: URLs get stored. */
export function cleanImageUrl(value: unknown): string | null {
  const s = cleanString(value, 1000);
  if (!s) return null;
  try {
    const url = new URL(s);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export function badRequest(message: string) {
  return NextResponse.json({ message }, { status: 400 });
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

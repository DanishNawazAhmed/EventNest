'use client';

import { useAuthStore } from '@/store/authStore';

/**
 * fetch() wrapper for the app's own API.
 * Adds the login token and, if the server says the login expired (401),
 * signs the user out and sends them to the login page.
 */
export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = useAuthStore.getState().token;
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(url, { ...init, headers });

  if (response.status === 401 && token) {
    useAuthStore.getState().logout();
    if (typeof window !== 'undefined') window.location.href = '/login?expired=1';
  }
  return response;
}

/** Reads `{ message }` from an error response, with a fallback. */
export async function errorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    return typeof data?.message === 'string' ? data.message : fallback;
  } catch {
    return fallback;
  }
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

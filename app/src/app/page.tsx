'use client';

import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { homeFor } from '@/components/useRequireAuth';
import { CATEGORY_LABELS } from '@/lib/status';

export default function Home() {
  const { user, hasHydrated } = useAuthStore();
  const signedIn = hasHydrated && !!user;

  return (
    <div className="container-page flex items-center justify-center px-4 py-12">
      <div className="card w-full max-w-lg">
        <div className="text-center">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-4">Event Management System</h1>
          <p className="text-gray-600 mb-6">
            Plan your event in one place: book caterers, florists, decorators and lighting, track
            every order, and manage your guest list.
          </p>

          <div className="flex justify-center gap-4 text-3xl mb-8" aria-hidden>
            {Object.values(CATEGORY_LABELS).map((c) => (
              <span key={c.label} title={c.label}>
                {c.icon}
              </span>
            ))}
          </div>

          {signedIn ? (
            <Link href={homeFor(user!.role)} className="btn-primary block w-full">
              Continue as {user!.name}
            </Link>
          ) : (
            <div className="space-y-4">
              <Link href="/login" className="btn-primary block w-full">
                Login
              </Link>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">Don&apos;t have an account?</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Link href="/sign-up/user" className="btn-secondary block w-full">
                  User Sign Up
                </Link>
                <Link href="/sign-up/vendor" className="btn-secondary block w-full">
                  Vendor Sign Up
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

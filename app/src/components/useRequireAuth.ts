'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthUser, useAuthStore } from '@/store/authStore';

const HOME_BY_ROLE: Record<AuthUser['role'], string> = {
  ADMIN: '/admin/dashboard',
  VENDOR: '/vendor/dashboard',
  USER: '/user/home',
};

export function homeFor(role: AuthUser['role']): string {
  return HOME_BY_ROLE[role] ?? '/';
}

/**
 * Waits for the saved login to load, then sends visitors who are not signed in
 * (or have the wrong role) to the right page.
 * `ready` is true only when the page can safely render for this user.
 */
export function useRequireAuth(role?: AuthUser['role']) {
  const router = useRouter();
  const { user, token, hasHydrated, logout } = useAuthStore();

  const allowed = !!user && !!token && (!role || user.role === role);

  useEffect(() => {
    if (!hasHydrated) return;
    if (!user || !token) {
      router.replace('/login');
    } else if (role && user.role !== role) {
      router.replace(homeFor(user.role));
    }
  }, [hasHydrated, user, token, role, router]);

  const signOut = () => {
    logout();
    router.push('/');
  };

  return { ready: hasHydrated && allowed, user, signOut };
}

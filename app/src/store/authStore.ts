'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: 'ADMIN' | 'VENDOR' | 'USER';
}

interface AuthStore {
  user: AuthUser | null;
  token: string | null;
  /** True once the saved login has been read from localStorage. */
  hasHydrated: boolean;
  login: (user: AuthUser, token: string) => void;
  logout: () => void;
}

// The login is saved in localStorage so a page refresh keeps the user signed in.
export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      hasHydrated: false,
      login: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null }),
    }),
    {
      name: 'eventnest-auth',
      // Loaded after the first render by <StoreHydrator /> to avoid SSR mismatches.
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user, token: state.token }),
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ hasHydrated: true });
      },
    }
  )
);

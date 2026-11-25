import { create } from 'zustand';

import { tokenStorage } from '../services/tokenStorage';

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'TODA_PRESIDENT' | 'DRIVER' | 'PASSENGER';

export interface AuthUser {
  id: string;
  full_name: string | null;
  phone_number: string;
  role: UserRole;
  toda_id: string | null;
}

interface AuthState {
  user: AuthUser | null;
  isHydrated: boolean;
  setSession: (token: string, user: AuthUser) => Promise<void>;
  clearSession: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isHydrated: false,
  setSession: async (token, user) => {
    await tokenStorage.set(token);
    set({ user });
  },
  clearSession: async () => {
    await tokenStorage.clear();
    set({ user: null });
  },
  hydrate: async () => {
    // The /auth/me fetch lands in Phase 2; for now only mark storage as read.
    await tokenStorage.get();
    set({ isHydrated: true });
  },
}));

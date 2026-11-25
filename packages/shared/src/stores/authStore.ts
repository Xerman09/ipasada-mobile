import { create } from 'zustand';

import { getConfig } from '../config';
import { tokenStorage } from '../services/tokenStorage';
import type { AuthUser } from '../types';

export class WrongAppError extends Error {
  constructor(public readonly role: AuthUser['role']) {
    super(
      role === 'DRIVER'
        ? 'This is a driver account. Sign in with the iTrike Rider app.'
        : role === 'PASSENGER'
          ? 'This is a passenger account. Sign in with the iTrike app.'
          : 'Admin and TODA accounts sign in on the iTrike web portal.',
    );
  }
}

interface AuthState {
  user: AuthUser | null;
  isHydrated: boolean;
  /** Throws WrongAppError when the account's role does not belong in this app. */
  setSession: (token: string, user: AuthUser) => Promise<void>;
  clearSession: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isHydrated: false,
  setSession: async (token, user) => {
    if (user.role !== getConfig().allowedRole) {
      throw new WrongAppError(user.role);
    }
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

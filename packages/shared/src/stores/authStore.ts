import { isAxiosError } from 'axios';
import { create } from 'zustand';

import { getConfig } from '../config';
import { apiClient, setUnauthorizedHandler } from '../services/apiClient';
import { disconnectEcho } from '../services/echo';
import { queryClient } from '../services/queryClient';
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

/** Turns an API or network failure into one sentence for the sign-in screen. */
export function authErrorMessage(error: unknown): string {
  if (error instanceof WrongAppError) return error.message;
  if (isAxiosError(error)) {
    if (!error.response) {
      return `Cannot reach the iTrike server at ${getConfig().apiUrl}. Check that your phone and PC are on the same Wi-Fi.`;
    }
    const errors = (error.response.data as { errors?: Record<string, string[]> })?.errors;
    const first = errors && Object.values(errors)[0]?.[0];
    if (first) return first;
    if (error.response.status === 429) return 'Too many attempts. Wait a few minutes and try again.';
  }
  return 'Something went wrong. Try again.';
}

interface AuthState {
  user: AuthUser | null;
  isHydrated: boolean;
  /** Throws WrongAppError when the account's role does not belong in this app. */
  setSession: (token: string, user: AuthUser) => Promise<void>;
  clearSession: () => Promise<void>;
  /** Phone + password sign-in. Throws on failure; use authErrorMessage() to show it. */
  signIn: (phoneNumber: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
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
    disconnectEcho(); // private channels belong to the signed-out user
    queryClient.clear(); // so the next account never sees this one's cached data
    set({ user: null });
  },
  signIn: async (phoneNumber, password) => {
    const { app } = getConfig();
    const { data } = await apiClient.post<{ token: string; user: AuthUser }>('/auth/login', {
      phone_number: phoneNumber,
      password,
      app,
      device_name: `itrike-${app}`,
    });
    await get().setSession(data.token, data.user);
  },
  signOut: async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Sign out locally even if the server is unreachable.
    }
    await get().clearSession();
  },
  hydrate: async () => {
    setUnauthorizedHandler(() => {
      disconnectEcho();
      queryClient.clear();
      set({ user: null });
    });
    const token = await tokenStorage.get();
    if (token) {
      try {
        const { data } = await apiClient.get<AuthUser>('/auth/me');
        if (data.role === getConfig().allowedRole) {
          set({ user: data });
        } else {
          await tokenStorage.clear();
        }
      } catch (error) {
        // Offline: keep the token and ask for sign-in again; a 401 already cleared it.
        if (isAxiosError(error) && error.response?.status === 401) await tokenStorage.clear();
      }
    }
    set({ isHydrated: true });
  },
}));

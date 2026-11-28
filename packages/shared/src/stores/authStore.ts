import { isAxiosError } from 'axios';
import { create } from 'zustand';

import { getConfig } from '../config';
import { apiClient, setUnauthorizedHandler } from '../services/apiClient';
import { getDeviceFingerprint } from '../services/deviceFingerprint';
import { disconnectEcho } from '../services/echo';
import { queryClient } from '../services/queryClient';
import { tokenStorage } from '../services/tokenStorage';
import type { AuthUser } from '../types';

export class WrongAppError extends Error {
  constructor(public readonly role: AuthUser['role']) {
    super(
      role === 'DRIVER'
        ? 'This is a driver account. Sign in with the iPasada Rider app.'
        : role === 'PASSENGER'
          ? 'This is a passenger account. Sign in with the iPasada app.'
          : 'Admin and TODA accounts sign in on the iPasada web portal.',
    );
  }
}

/** Turns an API or network failure into one sentence to show the user (sign-in, booking, uploads). */
export function authErrorMessage(error: unknown): string {
  if (error instanceof WrongAppError) return error.message;
  if (isAxiosError(error)) {
    // The request may still have gone through; the next attempt then says so (e.g. "already has an account").
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'The iPasada server took too long to answer. Check your connection, then try again.';
    }
    if (!error.response) {
      return `Cannot reach the iPasada server at ${getConfig().apiUrl}. Check that your phone and PC are on the same Wi-Fi.`;
    }
    const errors = (error.response.data as { errors?: Record<string, string[]> })?.errors;
    const first = errors && Object.values(errors)[0]?.[0];
    if (first) return first;
    if (error.response.status === 429) {
      // The OTP limiter says how long to wait ("Try again in 42 minutes."); the generic throttle does not.
      const message = (error.response.data as { message?: string })?.message;
      return message && /try again/i.test(message) ? message : 'Too many attempts. Wait a few minutes and try again.';
    }
    // Other 4xx responses carry a sentence written for the user (e.g. "No tricycles are available near you").
    const message = (error.response.data as { message?: string })?.message;
    if (error.response.status < 500 && message) return message;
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
  /** Phone + one-time code sign-in (no password needed). */
  signInWithCode: (phoneNumber: string, otp: string) => Promise<void>;
  /** Creates the account for this app's role and signs in. The OTP is checked by the server. */
  register: (details: RegistrationDetails) => Promise<void>;
  signOut: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export interface RegistrationDetails {
  phone_number: string;
  otp: string;
  full_name: string;
  password?: string;
  /** Drivers only. */
  license_number?: string;
  /** Drivers only, YYYY-MM-DD. */
  license_expiration_date?: string;
}

/** POST /auth/otp/send. `mock_code` is only returned by a local development server. */
export async function sendOtp(phoneNumber: string): Promise<{ expires_in: number; mock_code?: string }> {
  const { data } = await apiClient.post('/auth/otp/send', { phone_number: phoneNumber });
  return data;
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
  signInWithCode: async (phoneNumber, otp) => {
    const { app } = getConfig();
    const { data } = await apiClient.post<{ token: string; user: AuthUser }>('/auth/login', {
      phone_number: phoneNumber,
      otp,
      app,
      device_name: `itrike-${app}`,
    });
    await get().setSession(data.token, data.user);
  },
  register: async (details) => {
    const { allowedRole } = getConfig();
    const endpoint = allowedRole === 'DRIVER' ? '/auth/register-driver' : '/auth/register-passenger';
    const { data } = await apiClient.post<{ token: string; user: AuthUser }>(endpoint, {
      ...details,
      // Consent is collected on the consent screen before this call.
      consent_given: true,
      device_fingerprint: await getDeviceFingerprint(),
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

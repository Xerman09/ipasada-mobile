import { isAxiosError } from 'axios';
import { create } from 'zustand';

import { getConfig } from '../config';
import { apiClient, setUnauthorizedHandler } from '../services/apiClient';
import { getDeviceFingerprint } from '../services/deviceFingerprint';
import { disconnectEcho } from '../services/echo';
import { forgetPush, pushToken } from '../push/push';
import { queryClient } from '../services/queryClient';
import { savedUser, tokenStorage } from '../services/tokenStorage';
import type { AuthUser } from '../types';
import { sharedT } from '../i18n';

export class WrongAppError extends Error {
  constructor(public readonly role: AuthUser['role']) {
    super(
      sharedT(role === 'DRIVER' ? 'err.driverAccount' : role === 'PASSENGER' ? 'err.passengerAccount' : 'err.portalAccount'),
    );
  }
}

/** Turns an API or network failure into one sentence to show the user (sign-in, booking, uploads). */
export function authErrorMessage(error: unknown): string {
  if (error instanceof WrongAppError) return error.message;
  if (isAxiosError(error)) {
    // The request may still have gone through; the next attempt then says so (e.g. "already has an account").
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return sharedT('err.timeout');
    }
    if (!error.response) {
      return sharedT('err.unreachable', { url: getConfig().apiUrl });
    }
    const errors = (error.response.data as { errors?: Record<string, string[]> })?.errors;
    const first = errors && Object.values(errors)[0]?.[0];
    if (first) return first;
    if (error.response.status === 429) {
      // The OTP limiter says how long to wait ("Try again in 42 minutes."); the generic throttle does not.
      const message = (error.response.data as { message?: string })?.message;
      return message && /try again/i.test(message) ? message : sharedT('err.tooMany');
    }
    // Other 4xx responses carry a sentence written for the user (e.g. "No tricycles are available near you").
    const message = (error.response.data as { message?: string })?.message;
    if (error.response.status < 500 && message) return message;
  }
  return sharedT('err.generic');
}

interface AuthState {
  user: AuthUser | null;
  isHydrated: boolean;
  /** Throws WrongAppError when the account's role does not belong in this app. */
  setSession: (token: string, user: AuthUser) => Promise<void>;
  clearSession: () => Promise<void>;
  /**
   * Phone + password sign-in. On a phone the account has not used, the server texts a code
   * first: this returns 'code-required', and the caller signs in again with deviceCode.
   * Throws on failure; use authErrorMessage() to show it.
   */
  signIn: (phoneNumber: string, password: string, deviceCode?: string) => Promise<SignInResult>;
  /** Phone + one-time code sign-in (no password needed). */
  signInWithCode: (phoneNumber: string, otp: string) => Promise<void>;
  /** Creates the account for this app's role and signs in. The OTP is checked by the server. */
  register: (details: RegistrationDetails) => Promise<void>;
  signOut: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export type SignInResult = { status: 'signed-in' } | { status: 'code-required'; message: string; mockCode?: string };

export interface RegistrationDetails {
  phone_number: string;
  otp: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  password: string;
  password_confirmation: string;
  /** Passengers only, YYYY-MM-DD. */
  birth_date?: string;
  /** Passengers only. */
  sex?: 'MALE' | 'FEMALE';
  /** Passengers only, optional. */
  email?: string;
  /** Passengers only: home address (street optional). */
  address_street?: string;
  address_barangay?: string;
  address_city?: string;
  /** Passengers only: one emergency contact, +639XXXXXXXXX. */
  emergency_contact_name?: string;
  emergency_contact_relationship?: string;
  emergency_contact_phone?: string;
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
    void forgetPush(); // and so do the notifications
    queryClient.clear(); // so the next account never sees this one's cached data
    set({ user: null });
  },
  signIn: async (phoneNumber, password, deviceCode) => {
    const { app } = getConfig();
    const { data } = await apiClient.post<
      { token: string; user: AuthUser; otp_required?: undefined } | { otp_required: true; message: string; mock_code?: string }
    >('/auth/login', {
      phone_number: phoneNumber,
      password,
      app,
      device_name: `itrike-${app}`,
      ...(deviceCode ? { device_code: deviceCode } : {}),
    });
    if (data.otp_required) return { status: 'code-required', message: data.message, mockCode: data.mock_code };
    await get().setSession(data.token, data.user);
    return { status: 'signed-in' };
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
      await apiClient.post('/auth/logout', { fcm_token: pushToken() });
    } catch {
      // Sign out locally even if the server is unreachable.
    }
    await get().clearSession();
  },
  hydrate: async () => {
    setUnauthorizedHandler(() => {
      disconnectEcho();
      void forgetPush();
      queryClient.clear();
      set({ user: null });
    });
    const token = await tokenStorage.get();
    if (token) {
      // Opens right away as whoever was signed in last, so no signal or a slow one is no obstacle.
      const saved = await savedUser.get();
      if (saved?.role === getConfig().allowedRole) set({ user: saved, isHydrated: true });
      try {
        const { data } = await apiClient.get<AuthUser & { driver_profile?: { verification_status?: string } | null }>('/auth/me');
        // Signed out, or in as someone else, while this was on its way: the answer is about the old session.
        if ((await tokenStorage.get()) !== token) return set({ isHydrated: true });
        if (data.role === getConfig().allowedRole) {
          set({ user: { ...data, driver_status: data.driver_profile?.verification_status } });
        } else {
          await get().clearSession();
        }
      } catch {
        // No signal: stay signed in. A 401 has already signed the person out (setUnauthorizedHandler).
      }
    }
    set({ isHydrated: true });
  },
}));

// Whatever sets the user (sign-in, the check at start, an edited name) also updates the saved copy.
useAuthStore.subscribe((state, before) => {
  if (state.user && state.user !== before.user) void savedUser.set(state.user);
});

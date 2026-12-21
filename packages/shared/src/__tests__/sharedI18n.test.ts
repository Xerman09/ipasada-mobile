/// <reference types="jest" />
// Phase 34: the shared screens' language, and the error messages that follow it.
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { sharedT, translateShared, useSharedLocaleStore } from '../i18n';
import { authErrorMessage } from '../stores/authStore';

jest.mock('../config', () => ({ getConfig: () => ({ apiUrl: 'http://10.0.0.2:8001/api/v1' }) }));
jest.mock('../push/push', () => ({ forgetPush: async () => {}, pushToken: () => null }));
jest.mock('../services/apiClient', () => ({ apiClient: {}, setUnauthorizedHandler: () => {} }));
jest.mock('../services/deviceFingerprint', () => ({ getDeviceFingerprint: async () => 'device' }));
jest.mock('../services/echo', () => ({ disconnectEcho: () => {} }));
jest.mock('../services/queryClient', () => ({ queryClient: { clear: () => {} } }));
jest.mock('../services/tokenStorage', () => ({ tokenStorage: {} }));

afterEach(() => useSharedLocaleStore.getState().setLocale('en'));

describe('shared i18n', () => {
  it('fills in {placeholders}, every time they appear', () => {
    expect(translateShared('en', 'otp.resendIn', { s: 42 })).toBe('Resend code in 42s');
  });

  it('falls back to English for Bisaya and Ilokano until the native review', () => {
    expect(translateShared('ceb', 'login.signIn')).toBe('Sign in');
    expect(translateShared('ilo', 'login.signIn')).toBe('Sign in');
  });

  it('follows the chosen language outside React too', () => {
    useSharedLocaleStore.getState().setLocale('fil');
    expect(sharedT('login.signIn')).toBe('Mag-sign in');
  });

  it('marks a language picked on the sign-in screen, so it is saved after signing in', () => {
    useSharedLocaleStore.getState().setLocale('fil', { pickedSignedOut: true });
    expect(useSharedLocaleStore.getState().pickedSignedOut).toBe(true);
    useSharedLocaleStore.getState().clearPicked();
    expect(useSharedLocaleStore.getState().pickedSignedOut).toBe(false);
  });

  it('writes network errors in Filipino', () => {
    useSharedLocaleStore.getState().setLocale('fil');
    const timeout = new AxiosError('timeout', 'ECONNABORTED', { headers: {} } as InternalAxiosRequestConfig);
    expect(authErrorMessage(timeout)).toBe(sharedT('err.timeout'));
    expect(authErrorMessage(timeout)).toContain('Masyadong natagalan');
  });

  it('ignores a language it does not know', () => {
    useSharedLocaleStore.getState().setLocale('xx' as never);
    expect(useSharedLocaleStore.getState().locale).toBe('en');
  });
});

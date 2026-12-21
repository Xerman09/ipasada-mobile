/// <reference types="jest" />
// What the user reads when a request fails (sign-in, booking, uploads).
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

import { authErrorMessage, WrongAppError } from '../stores/authStore';

jest.mock('../config', () => ({ getConfig: () => ({ apiUrl: 'http://192.168.1.5:8001/api/v1' }) }));
jest.mock('../push/push', () => ({ forgetPush: async () => {}, pushToken: () => null }));
jest.mock('../services/apiClient', () => ({ apiClient: {}, setUnauthorizedHandler: () => {} }));
jest.mock('../services/deviceFingerprint', () => ({ getDeviceFingerprint: async () => 'device' }));
jest.mock('../services/echo', () => ({ disconnectEcho: () => {} }));
jest.mock('../services/queryClient', () => ({ queryClient: { clear: () => {} } }));
jest.mock('../services/tokenStorage', () => ({ tokenStorage: {} }));

const config = { headers: {} } as InternalAxiosRequestConfig;

function failed(status: number, data: unknown): AxiosError {
  const response = { status, data, statusText: '', headers: {}, config } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, {}, response);
}

describe('authErrorMessage', () => {
  it('shows the first validation message', () => {
    const error = failed(422, { message: 'Invalid.', errors: { phone_number: ['This number already has an account.'] } });
    expect(authErrorMessage(error)).toBe('This number already has an account.');
  });

  it('shows the message the server wrote for other 4xx answers', () => {
    expect(authErrorMessage(failed(409, { message: 'No tricycles are available near you.' }))).toBe(
      'No tricycles are available near you.',
    );
  });

  it('hides server error details behind a plain sentence', () => {
    expect(authErrorMessage(failed(500, { message: 'SQLSTATE[HY000]' }))).toBe('Something went wrong. Try again.');
  });

  it('keeps the wait time from the code limiter, else a general "too many"', () => {
    expect(authErrorMessage(failed(429, { message: 'Try again in 42 minutes.' }))).toBe('Try again in 42 minutes.');
    expect(authErrorMessage(failed(429, { message: 'Too Many Attempts.' }))).toBe(
      'Too many attempts. Wait a few minutes and try again.',
    );
  });

  it('says the server is slow on a timeout', () => {
    expect(authErrorMessage(new AxiosError('timeout', 'ECONNABORTED', config, {}))).toMatch(/took too long/);
  });

  it('names the server address when it cannot be reached', () => {
    expect(authErrorMessage(new AxiosError('Network Error', 'ERR_NETWORK', config, {}))).toBe(
      'Cannot reach the iPasada server at http://192.168.1.5:8001/api/v1. Check that your phone and PC are on the same Wi-Fi.',
    );
  });

  it('tells a driver to use the Rider app', () => {
    expect(authErrorMessage(new WrongAppError('DRIVER'))).toBe('This is a driver account. Sign in with the iPasada Rider app.');
  });

  it('falls back for anything else', () => {
    expect(authErrorMessage(new Error('boom'))).toBe('Something went wrong. Try again.');
  });
});

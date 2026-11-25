import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

import { env } from '../config/env';
import { getDeviceFingerprint } from './deviceFingerprint';
import { tokenStorage } from './tokenStorage';

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler = () => {};

/** Register a callback (e.g. route to the auth flow) for 401 responses. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler) {
  onUnauthorized = handler;
}

/** Generates an Idempotency-Key for booking requests (backend stores it 24h). */
export function newIdempotencyKey(): string {
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;
}

export const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 15000,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await tokenStorage.get();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);

  config.headers.set('X-Device-Fingerprint', await getDeviceFingerprint());

  const isBooking = config.method === 'post' && config.url?.includes('/bookings');
  if (isBooking && !config.headers.has('Idempotency-Key')) {
    config.headers.set('Idempotency-Key', newIdempotencyKey());
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      await tokenStorage.clear();
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

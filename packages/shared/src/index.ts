export { configureITrike, getConfig, type ITrikeConfig } from './config';
export type { AuthUser, UserRole } from './types';

export { apiClient, newIdempotencyKey, setUnauthorizedHandler } from './services/apiClient';
export { getDeviceFingerprint } from './services/deviceFingerprint';
export { disconnectEcho, getEcho } from './services/echo';
export { queryClient } from './services/queryClient';
export { tokenStorage } from './services/tokenStorage';

export { useAuthStore, WrongAppError } from './stores/authStore';

export { configureITrike, getConfig, type ITrikeConfig } from './config';
export type { AuthUser, UserRole } from './types';

export { apiClient, newIdempotencyKey, setUnauthorizedHandler } from './services/apiClient';
export { devServerHost } from './services/devHost';
export { getDeviceFingerprint } from './services/deviceFingerprint';
export { disconnectEcho, getEcho } from './services/echo';
export { queryClient } from './services/queryClient';
export { tokenStorage } from './services/tokenStorage';

export { authErrorMessage, useAuthStore, WrongAppError } from './stores/authStore';

export { LoginScreen, normalizePhone } from './ui/LoginScreen';

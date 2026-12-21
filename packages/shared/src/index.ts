export { configureITrike, getConfig, isStaging, isStoreBuild, type ITrikeConfig } from './config';
export type { AuthUser, UserRole } from './types';

export { apiClient, newIdempotencyKey, setUnauthorizedHandler } from './services/apiClient';
export { devServerHost } from './services/devHost';
export { getDeviceFingerprint } from './services/deviceFingerprint';
export { initErrorReporting } from './services/errorReporting';
export { disconnectEcho, getEcho } from './services/echo';
export { type LiveState, useChannel, useLiveConnection } from './services/useChannel';
export * from './api';
export { queryClient } from './services/queryClient';
export { tokenStorage } from './services/tokenStorage';

export { authErrorMessage, type RegistrationDetails, sendOtp, useAuthStore, WrongAppError } from './stores/authStore';
export { useIntroStore } from './stores/introStore';
export { type ColorScheme, type ThemeChoice, useTheme, useThemeStore } from './theme/themeStore';
export { useAccent } from './theme/accent';
export * from './season';
export * from './push';
export { type RoleColors, type RoleName, roles } from './theme/roles';
// Side effect: icons accept className colors (text-ink, dark:text-amber-300, ...).
import './theme/icons';
// Side effect: the chosen language is remembered on the phone (i18n/persist).
import './i18n/persist';
export * from './auth';
export { sharedT, SHARED_LOCALES, type SharedKey, sharedEn, sharedFil, translateShared, useSharedLocaleStore, useSharedT } from './i18n';
export * from './legal';

export { ID_TYPE_LABELS, IdentityCheckScreen } from './kyc/IdentityCheckScreen';
export { type DeviceFix, type LocationState, useDeviceLocation } from './location/useDeviceLocation';
export { LiveBadge } from './ui/LiveBadge';
export { StagingLabel } from './ui/StagingLabel';
export { Text, TEXT_SCALE, useTextSizeStore } from './ui/Text';
export { useBrandFonts } from './ui/fonts';
export { LoginScreen } from './ui/LoginScreen';
export { normalizePhone } from './ui/phone';

export { AppUpdateModal } from './components/AppUpdateModal';
export { SosSlider } from './components/SosSlider';
export { AnnouncementBanner } from './components/AnnouncementBanner';
export { RideCheckBanner } from './components/RideCheckBanner';
export { TripChatSheet } from './components/TripChatSheet';
export { MaskedCallButton } from './components/MaskedCallButton';
export { installedVersionCode, updateChannel, useAppUpdateCheck } from './hooks/useAppUpdateCheck';
export { updateLink } from './hooks/updateLink';
export { callNumber, useMyTown } from './hooks/useMyTown';

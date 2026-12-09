import type { UserRole } from './types';

export interface ITrikeConfig {
  /** Which app is running. Each app only lets its own role sign in. */
  app: 'customer' | 'rider';
  allowedRole: Extract<UserRole, 'PASSENGER' | 'DRIVER'>;
  apiUrl: string;
  reverb: { key: string; host: string; port: number; scheme: string };
  /** "staging" builds talk to the staging server and show a Staging label (EXPO_PUBLIC_APP_VARIANT). */
  variant?: 'production' | 'staging';
}

let current: ITrikeConfig | null = null;

/** Call once in each app's entry file, before anything renders. */
export function configureITrike(config: ITrikeConfig) {
  current = config;
}

/** True in staging builds. False before configureITrike() runs. */
export function isStaging(): boolean {
  return current?.variant === 'staging';
}

export function getConfig(): ITrikeConfig {
  if (!current) {
    throw new Error('configureITrike() must be called in the app entry before using @itrike/shared.');
  }
  return current;
}

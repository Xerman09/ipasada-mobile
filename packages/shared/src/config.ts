import type { UserRole } from './types';

export interface ITrikeConfig {
  /** Which app is running. Each app only lets its own role sign in. */
  app: 'customer' | 'rider';
  allowedRole: Extract<UserRole, 'PASSENGER' | 'DRIVER'>;
  apiUrl: string;
  reverb: { key: string; host: string; port: number; scheme: string };
}

let current: ITrikeConfig | null = null;

/** Call once in each app's entry file, before anything renders. */
export function configureITrike(config: ITrikeConfig) {
  current = config;
}

export function getConfig(): ITrikeConfig {
  if (!current) {
    throw new Error('configureITrike() must be called in the app entry before using @itrike/shared.');
  }
  return current;
}

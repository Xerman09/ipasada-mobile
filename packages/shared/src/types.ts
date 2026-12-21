export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'TODA_PRESIDENT' | 'DRIVER' | 'PASSENGER';

export interface AuthUser {
  id: string;
  full_name: string | null;
  first_name?: string | null;
  middle_name?: string | null;
  last_name?: string | null;
  phone_number: string;
  role: UserRole;
  toda_id: string | null;
  /** The driver's TODA town; null for passengers. Tags error reports (no other use). */
  town?: string | null;
  /** Drivers only: the last known verification status, so the app can open without signal. */
  driver_status?: string;
}

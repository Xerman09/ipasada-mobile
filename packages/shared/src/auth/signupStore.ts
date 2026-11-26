import { create } from 'zustand';

/** What the code-based screens collect between steps. Cleared when the flow finishes. */
interface SignupState {
  /** "signup" creates an account; "signin" signs in with a one-time code. */
  mode: 'signup' | 'signin';
  phone: string;
  code: string;
  privacyAccepted: boolean;
  termsAccepted: boolean;
  /** Shown on the code screen when the server rejected the code at the last step. */
  codeError: string | null;
  start: (mode: 'signup' | 'signin') => void;
  set: (patch: Partial<Omit<SignupState, 'start' | 'set' | 'reset'>>) => void;
  reset: () => void;
}

const initial = { mode: 'signup' as const, phone: '', code: '', privacyAccepted: false, termsAccepted: false, codeError: null };

export const useSignupStore = create<SignupState>((set) => ({
  ...initial,
  start: (mode) => set({ ...initial, mode }),
  set: (patch) => set(patch),
  reset: () => set(initial),
}));

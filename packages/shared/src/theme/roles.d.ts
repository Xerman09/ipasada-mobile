export type RoleName =
  | 'canvas' | 'surface' | 'surface-2' | 'surface-3'
  | 'line' | 'line-soft' | 'line-strong'
  | 'ink' | 'ink-2' | 'ink-3' | 'muted' | 'faint'
  | 'primary' | 'on-primary' | 'primary-dot'
  | 'gold' | 'gold-tint' | 'gold-ink' | 'gold-icon'
  | 'accent' | 'accent-tint' | 'accent-ink' | 'accent-icon'
  | 'field' | 'outline' | 'ink-variant';

export type RoleColors = Record<RoleName, string>;

export declare const roles: { light: RoleColors; dark: RoleColors };

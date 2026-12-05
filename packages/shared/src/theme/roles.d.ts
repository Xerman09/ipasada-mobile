export type RoleName =
  | 'canvas' | 'surface' | 'surface-2' | 'surface-3'
  | 'line' | 'line-soft' | 'line-strong'
  | 'ink' | 'ink-2' | 'ink-3' | 'muted' | 'faint';

export type RoleColors = Record<RoleName, string>;

export declare const roles: { light: RoleColors; dark: RoleColors };

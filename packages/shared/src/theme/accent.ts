import { getConfig } from '../config';
import { useTheme } from './themeStore';

/**
 * Accent colors for screens both apps share (sign-in, sign-up, consent, legal, ID check).
 * The passenger app uses its emerald and gold redesign; the rider app keeps amber and navy.
 */
export function useAccent() {
  const { colors, isDark } = useTheme();
  if (getConfig().app === 'customer') {
    return {
      passenger: true,
      /** Big main button. */
      button: 'bg-primary',
      buttonText: 'text-on-primary',
      /** Small print on the main color, such as the time on your own chat message. */
      buttonTextSoft: 'text-on-primary/70',
      buttonSpinner: colors['on-primary'],
      /** Links and small action text. */
      link: 'text-primary',
      spinner: colors.primary,
      /** A selected choice: outline and tint, and its text. */
      picked: 'border-primary bg-primary/10',
      pickedText: 'text-primary',
      /** A ticked box and its checkmark. */
      tick: 'border-primary bg-primary',
      tickMark: colors['on-primary'],
      /** Highlight icon tile, its icon and bullet dots. */
      tile: 'bg-gold-tint',
      icon: 'text-gold-icon',
      iconColor: colors['gold-icon'],
      dot: 'bg-gold',
      /** Section headings over a group of fields. */
      heading: 'text-gold-icon',
      /** The focused field outline and text cursor. */
      focus: 'border-primary',
      cursor: colors.primary,
      /** The "iP" logo tile. */
      logo: 'bg-primary',
      logoText: 'text-on-primary',
      /** A side note (the local test code) and an info link such as "Read the full Terms". */
      note: 'border-primary/30 bg-primary/10',
      noteText: 'text-primary',
    };
  }
  return {
    passenger: false,
    button: 'bg-brand-amber',
    buttonText: 'text-brand-navy',
    buttonTextSoft: 'text-brand-navy/70',
    buttonSpinner: '#0F1E36',
    link: 'text-amber-700 dark:text-amber-300',
    spinner: '#F59E0B',
    picked: 'border-brand-amber bg-brand-amber/15',
    pickedText: 'text-amber-800 dark:text-amber-300',
    tick: 'border-brand-amber bg-brand-amber',
    tickMark: '#0F1E36',
    tile: 'bg-amber-50 dark:bg-amber-400/10',
    icon: 'text-amber-700 dark:text-amber-300',
    iconColor: isDark ? '#F59E0B' : '#B45309',
    dot: 'bg-brand-amber',
    heading: 'text-amber-700 dark:text-amber-300',
    focus: 'border-brand-amber',
    cursor: '#F59E0B',
    logo: 'bg-brand-amber',
    logoText: 'text-brand-navy',
    note: 'border-brand-sky/40 bg-brand-sky/10',
    noteText: 'text-brand-sky dark:text-sky-400',
  };
}

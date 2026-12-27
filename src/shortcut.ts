// Keyboard shortcuts, recorded on the settings page and matched in Jira tabs.
export interface Shortcut {
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
  key: string;
}

const IS_MAC = navigator.platform.startsWith('Mac');

export const DEFAULT_SHORTCUT: Shortcut = {
  ctrl: !IS_MAC,
  alt: false,
  shift: false,
  meta: IS_MAC,
  key: 'J'
};

const MODIFIER_KEYS = ['Control', 'Alt', 'AltGraph', 'Shift', 'Meta'];

// The shortcut a key press stands for, or null when it can't be one.
export function shortcutFromEvent(e: KeyboardEvent): Shortcut | null {
  // AltGr is reported as Ctrl+Alt on Windows and is used to type characters.
  if (MODIFIER_KEYS.includes(e.key) || e.getModifierState('AltGraph')) return null;

  // A letter follows the keyboard layout. Other keys, and letters that a modifier
  // turns into a symbol, are named after their position.
  const key = /^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : e.code.replace(/^(Key|Digit)/, '');
  // Without Ctrl, Alt or Cmd the shortcut would fire while typing.
  if (!e.ctrlKey && !e.altKey && !e.metaKey && !/^F\d+$/.test(key)) return null;

  return { ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey, key };
}

export function isSameShortcut(a: Shortcut | null, b: Shortcut | null): boolean {
  return (
    a !== null &&
    b !== null &&
    a.key === b.key &&
    a.ctrl === b.ctrl &&
    a.alt === b.alt &&
    a.shift === b.shift &&
    a.meta === b.meta
  );
}

export function formatShortcut(shortcut: Shortcut): string {
  return [
    shortcut.ctrl && 'Ctrl',
    shortcut.alt && (IS_MAC ? 'Option' : 'Alt'),
    shortcut.shift && 'Shift',
    shortcut.meta && (IS_MAC ? 'Cmd' : 'Meta'),
    shortcut.key
  ]
    .filter(Boolean)
    .join('+');
}

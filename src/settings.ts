// Settings shared by the content script and the settings page.
import { DEFAULT_SHORTCUT, Shortcut, isSameShortcut } from './shortcut';

export type CopyFormat = 'markdown' | 'html';

export const COPY_FORMATS: CopyFormat[] = ['markdown', 'html'];

export const FORMAT_LABELS: Record<CopyFormat, string> = {
  markdown: 'a Markdown link',
  html: 'a link with the ticket name'
};

export const MIN_NAME_LENGTH = 10;
export const MAX_NAME_LENGTH = 500;

export interface Settings {
  enabled: Record<CopyFormat, boolean>;
  mainFormat: CopyFormat;
  // Longest ticket name kept in the HTML link, in characters, ellipsis included.
  maxNameLength: number;
  // Null when no shortcut is assigned.
  mainShortcut: Shortcut | null;
  secondaryShortcut: Shortcut | null;
}

export const DEFAULT_SETTINGS: Settings = {
  enabled: { markdown: true, html: true },
  mainFormat: 'markdown',
  maxNameLength: 120,
  mainShortcut: DEFAULT_SHORTCUT,
  secondaryShortcut: null
};

// Makes any stored value usable: at least one format is enabled and the main
// format is an enabled one.
export function normalizeSettings(stored: Partial<Settings>): Settings {
  const enabled = { ...DEFAULT_SETTINGS.enabled, ...stored.enabled };
  if (!enabled.markdown && !enabled.html) enabled.markdown = true;

  let mainFormat = stored.mainFormat === 'html' ? 'html' : DEFAULT_SETTINGS.mainFormat;
  if (!enabled[mainFormat]) mainFormat = otherFormat(mainFormat);

  const length = Math.round(Number(stored.maxNameLength ?? DEFAULT_SETTINGS.maxNameLength));
  const maxNameLength = Number.isFinite(length)
    ? Math.min(MAX_NAME_LENGTH, Math.max(MIN_NAME_LENGTH, length))
    : DEFAULT_SETTINGS.maxNameLength;

  // A missing value means the default, null means that the user removed it.
  const mainShortcut =
    stored.mainShortcut === undefined ? DEFAULT_SETTINGS.mainShortcut : stored.mainShortcut;
  let secondaryShortcut = stored.secondaryShortcut ?? null;
  if (isSameShortcut(mainShortcut, secondaryShortcut)) secondaryShortcut = null;

  return { enabled, mainFormat, maxNameLength, mainShortcut, secondaryShortcut };
}

function otherFormat(format: CopyFormat): CopyFormat {
  return format === 'markdown' ? 'html' : 'markdown';
}

// The secondary format, or null when only the main one is enabled.
export function getSecondaryFormat(settings: Settings): CopyFormat | null {
  const format = otherFormat(settings.mainFormat);
  return settings.enabled[format] ? format : null;
}

export async function loadSettings(): Promise<Settings> {
  return normalizeSettings(await chrome.storage.sync.get());
}

export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.sync.set({ ...settings });
}

export function onSettingsChanged(listener: (settings: Settings) => void) {
  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area === 'sync') listener(await loadSettings());
  });
}

// Settings page, shown both as the toolbar popup and as the options page.
import {
  COPY_FORMATS,
  Settings,
  loadSettings,
  normalizeSettings,
  onSettingsChanged,
  saveSettings
} from './settings';
import { Shortcut, formatShortcut, isSameShortcut, shortcutFromEvent } from './shortcut';

const SHORTCUT_FIELDS = [
  { id: 'main-shortcut', setting: 'mainShortcut' },
  { id: 'secondary-shortcut', setting: 'secondaryShortcut' }
] as const;

type ShortcutSetting = (typeof SHORTCUT_FIELDS)[number]['setting'];

function getInput(id: string): HTMLInputElement {
  return document.getElementById(id) as HTMLInputElement;
}

const maxNameLength = getInput('max-name-length');
const status = document.getElementById('status') as HTMLElement;

let settings: Settings;
// The shortcut being recorded, if any.
let recording: ShortcutSetting | null = null;

function render() {
  const enabledCount = COPY_FORMATS.filter((format) => settings.enabled[format]).length;

  for (const format of COPY_FORMATS) {
    const enabled = getInput(`enabled-${format}`);
    enabled.checked = settings.enabled[format];
    // The last enabled format can't be turned off.
    enabled.disabled = enabled.checked && enabledCount === 1;

    const main = getInput(`main-${format}`);
    main.checked = settings.mainFormat === format;
    main.disabled = !settings.enabled[format];
  }

  maxNameLength.value = String(settings.maxNameLength);

  for (const { id, setting } of SHORTCUT_FIELDS) {
    const shortcut: Shortcut | null = settings[setting];
    const unused = setting === 'secondaryShortcut' && enabledCount === 1;
    const record = getInput(id);
    record.textContent =
      recording === setting ? 'Press keys…' : shortcut ? formatShortcut(shortcut) : 'None';
    record.disabled = unused;
    getInput(`${id}-clear`).disabled = unused || !shortcut;
  }
}

function record(e: KeyboardEvent) {
  if (!recording || e.key === 'Tab') return;
  e.preventDefault();

  if (e.key === 'Escape') {
    recording = null;
    render();
    return;
  }

  const shortcut = shortcutFromEvent(e);
  if (!shortcut) return;

  const other = recording === 'mainShortcut' ? settings.secondaryShortcut : settings.mainShortcut;
  if (isSameShortcut(shortcut, other)) {
    status.textContent = `${formatShortcut(shortcut)} is already used`;
    return;
  }

  const setting = recording;
  recording = null;
  update({ [setting]: shortcut });
}

async function update(changes: Partial<Settings>) {
  settings = normalizeSettings({ ...settings, ...changes });
  render();
  try {
    await saveSettings(settings);
    status.textContent = 'Saved';
  } catch (err) {
    console.error('Failed to save the settings:', err);
    status.textContent = 'Failed to save the settings';
  }
}

async function initialize() {
  settings = await loadSettings();
  render();

  for (const format of COPY_FORMATS) {
    const enabled = getInput(`enabled-${format}`);
    enabled.addEventListener('change', () => {
      update({ enabled: { ...settings.enabled, [format]: enabled.checked } });
    });
    getInput(`main-${format}`).addEventListener('change', () => {
      update({ mainFormat: format });
    });
  }

  maxNameLength.addEventListener('change', () => {
    // An emptied field keeps the previous value.
    update(maxNameLength.value ? { maxNameLength: Number(maxNameLength.value) } : {});
  });

  for (const { id, setting } of SHORTCUT_FIELDS) {
    const button = getInput(id);
    button.addEventListener('click', () => {
      recording = setting;
      status.textContent = '';
      render();
      // Some browsers don't focus a button on click.
      button.focus();
    });
    button.addEventListener('blur', () => {
      if (recording !== setting) return;
      recording = null;
      render();
    });
    getInput(`${id}-clear`).addEventListener('click', () => {
      update({ [setting]: null });
    });
  }
  document.addEventListener('keydown', record);

  // The popup and the options tab can be open at the same time.
  onSettingsChanged((changed) => {
    settings = changed;
    render();
  });
}

initialize();

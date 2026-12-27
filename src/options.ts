// Settings page, shown both as the toolbar popup and as the options page.
import {
  COPY_FORMATS,
  Settings,
  loadSettings,
  normalizeSettings,
  onSettingsChanged,
  saveSettings
} from './settings';

function getInput(id: string): HTMLInputElement {
  return document.getElementById(id) as HTMLInputElement;
}

const maxNameLength = getInput('max-name-length');
const status = document.getElementById('status') as HTMLElement;

let settings: Settings;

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

  // The popup and the options tab can be open at the same time.
  onSettingsChanged((changed) => {
    settings = changed;
    render();
  });
}

initialize();

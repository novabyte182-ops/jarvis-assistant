import type { AppSettings } from './types';

const SETTINGS_KEY = 'jarvis_settings';

const defaults: AppSettings = {
  city: 'Islamabad',
  country: 'PK',
  method: 2,
};

export function loadSettings(): AppSettings {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) return { ...defaults, ...JSON.parse(saved) };
  } catch {
    // ignore
  }
  return { ...defaults };
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

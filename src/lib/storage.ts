import { Preferences } from '@capacitor/preferences';
import type { FrameTemplate } from '../types/template';

export const SAVED_TEMPLATES_KEY = 'framestudio.savedTemplates.v1';
export const SETTINGS_KEY = 'framestudio.settings.v1';

export type ExportTarget = '2k' | '4k' | '4:5';
export type ExportFormat = 'jpeg' | 'png';

export interface AppSettings {
  /** Target used by the main Export button. */
  defaultTarget: ExportTarget;
  exportFormat: ExportFormat;
}

export const DEFAULT_SETTINGS: AppSettings = {
  defaultTarget: '2k',
  exportFormat: 'jpeg',
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function loadSavedTemplates(): Promise<FrameTemplate[]> {
  try {
    const { value } = await Preferences.get({ key: SAVED_TEMPLATES_KEY });
    const list = safeParse<FrameTemplate[]>(value, []);
    return Array.isArray(list) ? list.filter((t) => t && typeof t.id === 'string' && t.layout && t.backdrop) : [];
  } catch {
    return [];
  }
}

export async function persistSavedTemplates(templates: FrameTemplate[]): Promise<void> {
  try {
    await Preferences.set({ key: SAVED_TEMPLATES_KEY, value: JSON.stringify(templates) });
  } catch {
    // Storage quota or permission errors should not break the editor.
  }
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const { value } = await Preferences.get({ key: SETTINGS_KEY });
    const parsed = safeParse<Partial<AppSettings>>(value, {});
    return {
      defaultTarget:
        parsed.defaultTarget === '4k' || parsed.defaultTarget === '4:5' || parsed.defaultTarget === '2k'
          ? parsed.defaultTarget
          : DEFAULT_SETTINGS.defaultTarget,
      exportFormat: parsed.exportFormat === 'png' ? 'png' : 'jpeg',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function persistSettings(settings: AppSettings): Promise<void> {
  try {
    await Preferences.set({ key: SETTINGS_KEY, value: JSON.stringify(settings) });
  } catch {
    // Ignore persistence errors.
  }
}

export type ThemeMode = 'light' | 'dark';

export type BeijingSlotId = 'day' | 'night';

export const THEME_STORAGE_KEY = 'ds-exam-studio-theme-v2';

export const THEME_CYCLE: ThemeMode[] = ['light', 'dark'];

export const THEME_META: Record<
  ThemeMode,
  { short: string; label: string; themeColor: string }
> = {
  light: {
    short: '浅色',
    label: '浅色纸面模式',
    themeColor: '#ECE4D2',
  },
  dark: {
    short: '深色',
    label: '深色炭纸模式',
    themeColor: '#141311',
  },
};

export interface ScheduledThemeInfo {
  dateKey: string;
  timeLabel: string;
  slotId: BeijingSlotId;
  slotLabel: string;
  slotKey: string;
  theme: ThemeMode;
  amTheme: 'light';
  pmTheme: 'light';
}

export interface EffectiveThemeResult {
  theme: ThemeMode;
  isManual: boolean;
  scheduled: ScheduledThemeInfo;
}

function getSystemTheme(): ThemeMode {
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function resolveScheduledTheme(): ScheduledThemeInfo {
  const sys = getSystemTheme();
  return {
    dateKey: new Date().toISOString().slice(0, 10),
    timeLabel: '',
    slotId: sys === 'dark' ? 'night' : 'day',
    slotLabel: sys === 'dark' ? '深色' : '浅色',
    slotKey: sys,
    theme: sys,
    amTheme: 'light',
    pmTheme: 'light',
  };
}

export function loadEffectiveTheme(): EffectiveThemeResult {
  const scheduled = resolveScheduledTheme();
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return { theme: saved, isManual: true, scheduled };
    }
  } catch {
    // ignore
  }
  return { theme: scheduled.theme, isManual: false, scheduled };
}

export function cycleThemeManually(currentTheme: ThemeMode): EffectiveThemeResult {
  const scheduled = resolveScheduledTheme();
  const next: ThemeMode = currentTheme === 'dark' ? 'light' : 'dark';
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // ignore
  }
  return { theme: next, isManual: true, scheduled };
}

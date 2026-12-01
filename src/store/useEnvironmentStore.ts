import { create } from 'zustand';

export type ResolvedTimeOfDay = 'day' | 'sunset' | 'night';
export type ThemeOverrideMode = 'auto' | 'day' | 'night';
export type WeatherCondition = 'clear' | 'cloudy' | 'rain' | 'storm';

export interface LiveWeatherState {
  tempC: number;
  humidity: number;
  windKmh: number;
  weatherCode: number;
  condition: WeatherCondition;
  description: string;
  isRaining: boolean;
  updatedAt: number;
}

/**
 * Resolve real-world time of day from a Date instance (Vietnam / local browser time):
 * - 05:30 - 16:44 -> 'day' (Sáng nắng)
 * - 16:45 - 18:29 -> 'sunset' (Hoàng hôn)
 * - 18:30 - 05:29 -> 'night' (Ban đêm)
 */
export function resolveTimeOfDayFromDate(date: Date): ResolvedTimeOfDay {
  const totalMinutes = date.getHours() * 60 + date.getMinutes();
  if (totalMinutes >= 5 * 60 + 30 && totalMinutes < 16 * 60 + 45) {
    return 'day';
  }
  if (totalMinutes >= 16 * 60 + 45 && totalMinutes < 18 * 60 + 30) {
    return 'sunset';
  }
  return 'night';
}

function interpretWmoWeather(code: number): {
  condition: WeatherCondition;
  description: string;
  isRaining: boolean;
} {
  if (code === 0) return { condition: 'clear', description: 'Trời quang', isRaining: false };
  if (code === 1 || code === 2) return { condition: 'clear', description: 'Nắng nhẹ', isRaining: false };
  if (code === 3 || code === 45 || code === 48) {
    return { condition: 'cloudy', description: 'Nhiều mây', isRaining: false };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { condition: 'rain', description: code >= 63 || code >= 81 ? 'Mưa rào' : 'Mưa nhẹ', isRaining: true };
  }
  if (code >= 95) {
    return { condition: 'storm', description: 'Mưa dông', isRaining: true };
  }
  return { condition: 'cloudy', description: 'Mây rải rác', isRaining: false };
}

/** Helper returning the iPhone Liquid Glass CSS class for the current time of day */
export function getIosGlassClass(
  timeOfDay: ResolvedTimeOfDay,
  variant: 'pill' | 'sheet' = 'pill'
): string {
  const prefix = variant === 'sheet' ? 'ios-glass-sheet' : 'ios-glass';
  if (timeOfDay === 'night') return `${prefix}-night`;
  if (timeOfDay === 'sunset') return `${prefix}-sunset`;
  return `${prefix}-day`;
}

interface EnvironmentStoreState {
  /** 'auto' follows real-time clock; 'day' | 'night' respects manual user toggle */
  themeOverride: ThemeOverrideMode;
  /** Active lighting & UI theme */
  resolvedTimeOfDay: ResolvedTimeOfDay;
  /** Live Open-Meteo weather for UTH Bình Thạnh / Thủ Đức */
  weather: LiveWeatherState | null;
  setThemeOverride: (mode: ThemeOverrideMode) => void;
  toggleLightDark: () => void;
  syncRealTime: () => void;
  fetchLiveWeather: (campus?: 'cs1' | 'cs3') => Promise<void>;
}

const WEATHER_TTL_MS = 10 * 60 * 1000;

export const useEnvironmentStore = create<EnvironmentStoreState>((set, get) => ({
  themeOverride: 'auto',
  resolvedTimeOfDay: 'day',
  weather: null,

  setThemeOverride: (mode) => {
    set({
      themeOverride: mode,
      resolvedTimeOfDay: mode === 'auto' ? resolveTimeOfDayFromDate(new Date()) : mode,
    });
  },

  toggleLightDark: () => {
    const next: 'day' | 'night' = get().resolvedTimeOfDay === 'night' ? 'day' : 'night';
    set({
      themeOverride: next,
      resolvedTimeOfDay: next,
    });
  },

  syncRealTime: () => {
    if (get().themeOverride !== 'auto') return;
    set({
      resolvedTimeOfDay: resolveTimeOfDayFromDate(new Date()),
    });
  },

  fetchLiveWeather: async (campus = 'cs1') => {
    const existing = get().weather;
    if (existing && Date.now() - existing.updatedAt < WEATHER_TTL_MS) {
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return;
    }

    // Tọa độ thật: CS1 Bình Thạnh (2 Võ Oanh) & CS3 Thủ Đức
    const lat = campus === 'cs3' ? 10.8752 : 10.8045;
    const lon = campus === 'cs3' ? 106.7981 : 106.716;

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=Asia%2FHo_Chi_Minh`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return;

      const json = (await res.json()) as {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
      };

      const cur = json.current;
      if (!cur || typeof cur.temperature_2m !== 'number') return;

      const code = typeof cur.weather_code === 'number' ? cur.weather_code : 1;
      const meta = interpretWmoWeather(code);

      set({
        weather: {
          tempC: Math.round(cur.temperature_2m),
          humidity: Math.round(cur.relative_humidity_2m ?? 70),
          windKmh: Math.round(cur.wind_speed_10m ?? 8),
          weatherCode: code,
          condition: meta.condition,
          description: meta.description,
          isRaining: meta.isRaining,
          updatedAt: Date.now(),
        },
      });
    } catch {
      // Fail gracefully when offline or rate-limited
    }
  },
}));

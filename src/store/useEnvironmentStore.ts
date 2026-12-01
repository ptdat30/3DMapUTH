import { create } from 'zustand';

export type ResolvedTimeOfDay = 'day' | 'sunset' | 'night';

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

interface EnvironmentStoreState {
  /** Active real-time lighting & UI theme */
  resolvedTimeOfDay: ResolvedTimeOfDay;
  syncRealTime: () => void;
}

export const useEnvironmentStore = create<EnvironmentStoreState>((set) => ({
  resolvedTimeOfDay: 'day',

  syncRealTime: () => {
    set({
      resolvedTimeOfDay: resolveTimeOfDayFromDate(new Date()),
    });
  },
}));

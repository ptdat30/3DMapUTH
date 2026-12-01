import { create } from 'zustand';
import type { CampusAnnouncement, PublicCampusState, RoomOverrideRecord } from '@/types/admin';

interface CampusOpsState {
  announcements: CampusAnnouncement[];
  roomOverrides: RoomOverrideRecord[];
  dismissedAnnouncementIds: string[];
  loaded: boolean;
  fetchPublicState: () => Promise<void>;
  dismissAnnouncement: (id: string) => void;
  getRoomOverride: (campus: 'cs1' | 'cs3', roomCode: string) => RoomOverrideRecord | undefined;
}

export const useCampusOpsStore = create<CampusOpsState>((set, get) => ({
  announcements: [],
  roomOverrides: [],
  dismissedAnnouncementIds: [],
  loaded: false,

  fetchPublicState: async () => {
    try {
      const res = await fetch('/api/public/campus-state', { cache: 'no-store' });
      if (!res.ok) return;
      const payload = (await res.json()) as PublicCampusState;
      set({
        announcements: Array.isArray(payload.announcements) ? payload.announcements : [],
        roomOverrides: Array.isArray(payload.roomOverrides) ? payload.roomOverrides : [],
        loaded: true,
      });
    } catch {
      set({ loaded: true });
    }
  },

  dismissAnnouncement: (id) =>
    set((state) => ({
      dismissedAnnouncementIds: state.dismissedAnnouncementIds.includes(id)
        ? state.dismissedAnnouncementIds
        : [...state.dismissedAnnouncementIds, id],
    })),

  getRoomOverride: (campus, roomCode) => {
    const key = `${campus}:${roomCode.toUpperCase()}`;
    return get().roomOverrides.find((r) => r.roomKey === key);
  },
}));

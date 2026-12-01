'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Calendar, ChevronDown, Info, MapPin, Megaphone, X } from 'lucide-react';
import { useCampusOpsStore } from '@/store/useCampusOpsStore';
import { useNavigationStore } from '@/store/useNavigationStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';
import type { AnnouncementSeverity } from '@/types/admin';

const SEVERITY_META: Record<
  AnnouncementSeverity,
  {
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    badgeClass: string;
    label: string;
  }
> = {
  urgent: {
    Icon: AlertTriangle,
    badgeClass: 'bg-rose-500 text-white',
    label: 'Khẩn',
  },
  warning: {
    Icon: Megaphone,
    badgeClass: 'bg-amber-500 text-white',
    label: 'Lưu ý',
  },
  event: {
    Icon: Calendar,
    badgeClass: 'bg-indigo-500 text-white',
    label: 'Sự kiện',
  },
  info: {
    Icon: Info,
    badgeClass: 'bg-sky-500 text-white',
    label: 'Thông báo',
  },
};

export function CampusAnnouncementBanner() {
  const [expanded, setExpanded] = useState(false);
  const campus = useNavigationStore((s) => s.currentCampusCode);
  const setSelectedBuilding = useNavigationStore((s) => s.setSelectedBuilding);
  const announcements = useCampusOpsStore((s) => s.announcements);
  const dismissedIds = useCampusOpsStore((s) => s.dismissedAnnouncementIds);
  const dismissAnnouncement = useCampusOpsStore((s) => s.dismissAnnouncement);
  const timeOfDay = useEnvironmentStore((s) => s.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const glassPill = getIosGlassClass(timeOfDay, 'pill');

  const activeItem = useMemo(() => {
    return (
      announcements.find(
        (a) =>
          !dismissedIds.includes(a.id) &&
          (a.campus === 'all' || a.campus === campus)
      ) ?? null
    );
  }, [announcements, dismissedIds, campus]);

  if (!activeItem) return null;

  const meta = SEVERITY_META[activeItem.severity] ?? SEVERITY_META.info;
  const Icon = meta.Icon;

  return (
    <AnimatePresence>
      <motion.div
        key={activeItem.id}
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-25 w-[min(92vw,440px)] pointer-events-auto"
      >
        <div className={`${glassPill} rounded-2xl px-3 py-2 transition-all`}>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${meta.badgeClass}`}
            >
              <Icon className="w-3 h-3" strokeWidth={1.75} />
              <span>{meta.label}</span>
            </span>

            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className={`flex-1 min-w-0 text-left text-xs font-bold truncate cursor-pointer ${
                isNight ? 'text-white' : 'text-slate-900'
              }`}
            >
              {activeItem.title}
            </button>

            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-label="Mở rộng thông báo"
              className={`p-1 rounded-full transition cursor-pointer ${
                isNight ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-200/70'
              }`}
            >
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
                strokeWidth={1.75}
              />
            </button>

            <button
              type="button"
              onClick={() => dismissAnnouncement(activeItem.id)}
              aria-label="Đóng thông báo"
              className={`p-1 rounded-full transition cursor-pointer ${
                isNight ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-200/70'
              }`}
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="overflow-hidden"
              >
                <p
                  className={`text-[11.5px] leading-relaxed mt-2 pt-2 border-t ${
                    isNight
                      ? 'text-slate-200 border-slate-700/70'
                      : 'text-slate-700 border-slate-200/80'
                  }`}
                >
                  {activeItem.message}
                </p>
                {activeItem.buildingCode && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBuilding(activeItem.buildingCode!);
                      setExpanded(false);
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-600 text-white hover:bg-blue-700 transition cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" strokeWidth={1.75} />
                    <span>
                      Xem vị trí {activeItem.buildingCode.replace(/^toa_/i, 'Tòa ').toUpperCase()}
                    </span>
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

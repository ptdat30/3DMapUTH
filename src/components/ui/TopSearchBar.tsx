'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Search, X, ChevronRight, MapPin, ScanLine } from 'lucide-react';
import { AnimatedUthMascot, MascotMood } from '@/components/ui/AnimatedUthMascot';
import { useNavigationStore } from '@/store/useNavigationStore';
import { MOCK_ROOMS } from '@/data/mockNavigationData';
import { buildCs1OutdoorRoute } from '@/data/cs1OutdoorRouting';
import { RoomData } from '@/types/navigation';

function getRoomTypeBadge(type?: string) {
  switch (type) {
    case 'CLASSROOM':
      return <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">Lớp học</span>;
    case 'RESTROOM':
      return <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-rose-50 text-rose-700 border border-rose-200">WC</span>;
    case 'OFFICE':
      return <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">Văn phòng</span>;
    case 'HALL':
      return <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-50 text-purple-700 border border-purple-200">Hội trường</span>;
    case 'WORKSHOP':
      return <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">Xưởng TH</span>;
    case 'LIBRARY':
      return <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">Thư viện</span>;
    case 'MEDICAL':
      return <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-50 text-red-700 border border-red-200">Y tế</span>;
    case 'FACILITY':
      return <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-50 text-slate-600 border border-slate-200">Khu chức năng</span>;
    default:
      return null;
  }
}

export interface TopSearchBarProps {
  autoOpen?: boolean;
  onAutoOpenHandled?: () => void;
  onOpenAiCopilot?: () => void;
  onOpenScheduleScanner?: () => void;
}

export function TopSearchBar({
  autoOpen = false,
  onAutoOpenHandled,
  onOpenAiCopilot,
  onOpenScheduleScanner,
}: TopSearchBarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showAiGreeting, setShowAiGreeting] = useState(true);
  const [mascotEmotion, setMascotEmotion] = useState<MascotMood>('greeting');

  const greetingByEmotion: Partial<Record<MascotMood, string>> = {
    greeting: 'Chào bạn! Đi đâu mình chỉ cho!',
    curious: 'Bạn đang tìm phòng nào thế?',
    excited: 'Thử nhờ mình mở bản đồ 2D xem!',
    wink: 'Đói bụng? Hỏi đường ra Căn tin nha!',
    sleepy: 'Cần dẫn đường cứ gọi mình nha~',
  };

  useEffect(() => {
    const timer = setTimeout(() => setShowAiGreeting(false), 12000);
    return () => clearTimeout(timer);
  }, []);

  const currentQr = useNavigationStore((state) => state.currentQr);
  const targetRoom = useNavigationStore((state) => state.targetRoom);
  const activeRoute = useNavigationStore((state) => state.activeRoute);
  const selectedBuildingCode = useNavigationStore((state) => state.selectedBuildingCode);
  const setTargetRoom = useNavigationStore((state) => state.setTargetRoom);
  const setRouteSteps = useNavigationStore((state) => state.setRouteSteps);
  const setCampus = useNavigationStore((state) => state.setCampus);
  const setSelectedBuilding = useNavigationStore((state) => state.setSelectedBuilding);
  const startRouteBetweenBuildings = useNavigationStore((state) => state.startRouteBetweenBuildings);
  const resetNavigation = useNavigationStore((state) => state.resetNavigation);

  const currentCampusCode = useNavigationStore((state) => state.currentCampusCode);

  useEffect(() => {
    if (autoOpen) {
      queueMicrotask(() => {
        setIsSearchOpen(true);
        onAutoOpenHandled?.();
      });
    }
  }, [autoOpen, onAutoOpenHandled]);

  const filteredRooms = useMemo(() => {
    // Mỗi cơ sở chỉ tìm được phòng của chính nó
    const pool = MOCK_ROOMS.filter((r) => (r.campus ?? 'cs1') === currentCampusCode);
    const rawQuery = searchQuery.trim().toLowerCase();
    if (!rawQuery) return pool;

    const compactQuery = rawQuery.replace(/\./g, '');

    // Khi gõ đúng 1 chữ cái mã tòa (VD: "c", "b", "d", "e", "f", "a", "k"...),
    // lọc thẳng các phòng có mã bắt đầu bằng chữ cái đó (tránh khớp nhầm chữ "c" trong "Phòng học")
    if (/^[a-z]$/.test(compactQuery)) {
      const byBuildingLetter = pool.filter((room) =>
        room.code.toLowerCase().replace(/\./g, '').startsWith(compactQuery)
      );
      if (byBuildingLetter.length > 0) {
        return byBuildingLetter;
      }
    }

    const scoreRoom = (room: RoomData): number => {
      const codeNorm = room.code.toLowerCase().replace(/\./g, '');
      const nameLow = room.name.toLowerCase();
      const kwLow = room.searchKeywords.toLowerCase();

      if (codeNorm === compactQuery) return 100;
      if (codeNorm.startsWith(compactQuery)) return 80;
      if (codeNorm.includes(compactQuery)) return 60;
      if (nameLow.includes(rawQuery)) return 40;
      if (kwLow.includes(rawQuery)) return 20;
      return 0;
    };

    return pool
      .map((room) => ({ room, score: scoreRoom(room) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.room);
  }, [searchQuery, currentCampusCode]);

  const handleSelectRoom = (room: RoomData) => {
    setTargetRoom(room);
    setIsSearchOpen(false);
    setSearchQuery('');

    const isCs3Room = Boolean(
      room.buildingCode &&
        ['toa_h', 'toa_i_lon', 'toa_k', 'xuong_oto', 'toa_j', 'toa_l'].includes(room.buildingCode)
    );

    if (isCs3Room) {
      setCampus('cs3');
      const isIndoor = room.floorLevel !== undefined && room.floorLevel > 0;
      setRouteSteps([
        {
          id: `step_to_${room.code}`,
          stepOrder: 1,
          stage: isIndoor ? 'INDOOR' : 'OUTDOOR',
          instruction: `Di chuyển đến ${room.name} (${room.code})`,
          subText: `${room.buildingName ?? 'Tòa nhà'} • ${room.floorLevel === 0 ? 'Tầng Trệt' : `Tầng ${room.floorLevel}`}${room.notes ? ` • ${room.notes}` : ''}`,
          directionType: 'STRAIGHT',
          viewMode: isIndoor ? 'BUILDING_FLOOR' : 'OVERALL_CAMPUS',
          buildingCode: room.buildingCode,
          floorLevel: room.floorLevel,
          pathPoints: [
            [-4.5, 0.2, 7.0],
            room.doorCoordinates,
          ],
          cameraPos: [room.doorCoordinates[0] + 12, (room.floorLevel ?? 0) * 2.4 + 16, room.doorCoordinates[2] + 18],
          cameraTarget: room.doorCoordinates,
          distanceMeters: 35,
        },
      ]);
    } else {
      // CS1: Luồng QR -> Cửa vào tòa nhà 3D ngoài trời -> Bấm xác nhận mở Bản đồ 2D
      setCampus('cs1');
      const outdoorSteps = buildCs1OutdoorRoute(currentQr, room);
      setRouteSteps(outdoorSteps);
    }

    // Focus camera vào tòa nhà sau khi thiết lập lộ trình
    if (room.buildingCode) {
      setSelectedBuilding(room.buildingCode);
    }
  };

  return (
    <>
      {/* Floating White Top Search Bar + AI Spatial Co-Pilot & Schedule Scanner Triggers */}
      <div className="w-full max-w-md pointer-events-auto flex items-center gap-1.5">
        <div
          onClick={() => setIsSearchOpen(true)}
          className="flex-1 min-w-0 bg-white/95 backdrop-blur-md rounded-2xl px-3.5 py-2.5 shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-slate-100 flex items-center gap-2 cursor-pointer hover:bg-white transition-all active:scale-[0.99]"
        >
          {/* Back Arrow */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              resetNavigation();
            }}
            className="text-slate-700 hover:text-black p-0.5 rounded-lg -ml-1 transition-colors"
            title="Quay lại"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.5} />
          </button>

          {/* Search Glass Icon */}
          <Search className="w-4 h-4 text-slate-500 shrink-0" strokeWidth={1.5} />

          {/* Search Text */}
          <div className="flex-1 text-[13px] leading-tight truncate">
            {activeRoute ? (
              <>
                <span className="text-sky-600 font-semibold">Lộ trình: </span>
                <span className="text-slate-900 font-bold">Tòa H → Tòa J (Cơ sở 3)</span>
              </>
            ) : selectedBuildingCode ? (
              <>
                <span className="text-slate-500 font-normal">Đang chọn: </span>
                <span className="text-slate-900 font-semibold uppercase">{selectedBuildingCode.replace(/_/g, ' ')}</span>
              </>
            ) : (
              <>
                <span className="text-slate-400 font-normal">Đến: </span>
                <span className="text-slate-900 font-bold">
                  {targetRoom ? `${targetRoom.code} - ${targetRoom.name}` : 'Tìm phòng (B302, C101, K001...)'}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Floating AI Spatial Co-Pilot Trigger with Enthusiastic Animated UTH Mascot */}
        {onOpenAiCopilot && (
          <div className="relative shrink-0">
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                setShowAiGreeting(false);
                onOpenAiCopilot();
              }}
              className="relative h-11 px-2 sm:px-2.5 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-500 hover:from-blue-700 hover:to-indigo-700 text-white shadow-[0_6px_18px_rgba(37,99,235,0.4)] border border-sky-300/60 flex items-center gap-1 text-xs font-extrabold transition cursor-pointer"
              title="Mở Trợ lý Hướng dẫn viên AI (UTH AI Co-Pilot)"
            >
              <AnimatedUthMascot
                variant="head"
                mood="idle"
                autonomous
                size="sm"
                showEmote
                showSparkles
                onEmotionChange={setMascotEmotion}
              />
              <span className="hidden sm:inline pr-0.5">AI</span>
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white animate-pulse" />
            </motion.button>

            {/* Bong bóng lời thoại biến hóa theo cảm xúc hiện tại của linh vật */}
            <AnimatePresence mode="wait">
              {showAiGreeting && greetingByEmotion[mascotEmotion] && (
                <motion.button
                  key={`greet-${mascotEmotion}`}
                  type="button"
                  initial={{ opacity: 0, y: -6, scale: 0.88 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  onClick={() => {
                    setShowAiGreeting(false);
                    onOpenAiCopilot();
                  }}
                  className="absolute right-0 top-12.5 z-40 whitespace-nowrap px-3 py-1.5 rounded-2xl rounded-tr-sm bg-white/98 text-blue-700 text-[11px] font-extrabold shadow-lg border border-blue-200/90 cursor-pointer flex items-center gap-1"
                >
                  <span>{greetingByEmotion[mascotEmotion]}</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Floating Schedule Scanner Trigger */}
        {onOpenScheduleScanner && (
          <button
            type="button"
            onClick={onOpenScheduleScanner}
            className="shrink-0 h-11 px-2.5 rounded-2xl bg-white/95 hover:bg-indigo-50 text-indigo-600 shadow-[0_4px_16px_rgba(0,0,0,0.06)] border border-indigo-100 flex items-center gap-1 text-xs font-bold transition active:scale-95 cursor-pointer"
            title="Quét ảnh Thời khóa biểu UTH bằng Vision AI"
          >
            <ScanLine className="w-4 h-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">TKB</span>
          </button>
        )}
      </div>

      {/* Search Modal Overlay (iPhone Spotlight Spring Transition) */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            key="search-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
            onClick={() => setIsSearchOpen(false)}
            className="fixed inset-0 z-50 pointer-events-auto bg-slate-900/45 backdrop-blur-md flex items-start justify-center p-4 pt-16"
          >
            <motion.div
              key="search-card"
              initial={{ y: -20, scale: 0.95, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: -14, scale: 0.96, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.85 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white/98 backdrop-blur-xl rounded-3xl w-full max-w-md p-4 shadow-2xl border border-white/90"
            >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>Tra cứu phòng & khu chức năng UTH</span>
              </div>
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Quick Actions (CS3 Route) */}
            <div className="mt-3 p-2.5 rounded-xl bg-gradient-to-r from-sky-50 to-blue-50 border border-sky-100 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-sky-900">Lộ trình mẫu Cơ sở 3</div>
                <div className="text-[11px] text-sky-700">Tòa H → Tòa J (75m, ~1 phút)</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  startRouteBetweenBuildings('toa_h', 'toa_j');
                  setIsSearchOpen(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
              >
                Dẫn đường
              </button>
            </div>

            <div className="relative mt-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" strokeWidth={1.5} />
              <input
                type="text"
                autoFocus
                placeholder="Nhập mã phòng, tên phòng hoặc viện (I001, K001, H101, Viện CNTT, WC...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="mt-3 max-h-72 overflow-y-auto space-y-1 pr-1">
              {filteredRooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => handleSelectRoom(room)}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs shrink-0">
                      {room.code.slice(0, 1)}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors flex items-center gap-1.5 flex-wrap">
                        <span>{room.code}</span>
                        <span>-</span>
                        <span>{room.name}</span>
                        {getRoomTypeBadge(room.roomType)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {room.buildingName ?? 'Tòa nhà'} • {room.floorLevel === 0 ? 'Tầng Trệt' : `Tầng ${room.floorLevel}`}
                        {room.notes && <span className="text-slate-400 ml-1">({room.notes})</span>}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors shrink-0" strokeWidth={1.5} />
                </button>
              ))}

              {filteredRooms.length === 0 && (
                <div className="py-6 text-center text-xs text-slate-400">
                  Không tìm thấy phòng phù hợp.
                </div>
              )}
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Search,
  X,
  ChevronRight,
  ScanLine,
  Building2,
  Utensils,
  BookOpen,
  Dumbbell,
  Headphones,
  Sparkles,
} from 'lucide-react';
import { AnimatedUthMascot, MascotMood } from '@/components/ui/AnimatedUthMascot';
import { UthBrandLogo } from '@/components/brand/UthBrandLogo';
import { useNavigationStore } from '@/store/useNavigationStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';
import { useCampusOpsStore } from '@/store/useCampusOpsStore';
import { trackTelemetry } from '@/lib/telemetry/client';
import { MOCK_ROOMS } from '@/data/mockNavigationData';
import { buildCs1OutdoorRoute } from '@/data/cs1OutdoorRouting';
import { RoomData } from '@/types/navigation';

function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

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
  const [selectedBuildingFilter, setSelectedBuildingFilter] = useState<string>('ALL');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);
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
  const resetNavigation = useNavigationStore((state) => state.resetNavigation);

  const currentCampusCode = useNavigationStore((state) => state.currentCampusCode);
  const roomOverrides = useCampusOpsStore((state) => state.roomOverrides);
  const timeOfDay = useEnvironmentStore((state) => state.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const isSunset = timeOfDay === 'sunset';
  const glassPill = getIosGlassClass(timeOfDay, 'pill');
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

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
    const campusPool = MOCK_ROOMS.filter((r) => (r.campus ?? 'cs1') === currentCampusCode);
    const pool =
      selectedBuildingFilter === 'ALL'
        ? campusPool
        : campusPool.filter((r) => r.buildingCode === selectedBuildingFilter);

    const rawQuery = searchQuery.trim().toLowerCase();
    if (!rawQuery) return pool;

    const asciiQuery = stripVietnameseDiacritics(rawQuery);
    const compactQuery = asciiQuery.replace(/\./g, '');

    // Khi gõ đúng 1 chữ cái mã tòa (VD: "c", "b", "d", "e", "f", "a", "k"...),
    // lọc thẳng các phòng có mã bắt đầu bằng chữ cái đó (tránh khớp nhầm chữ "c" trong "Phòng học")
    if (/^[a-z]$/.test(compactQuery)) {
      const byBuildingLetter = pool.filter((room) =>
        stripVietnameseDiacritics(room.code).replace(/\./g, '').startsWith(compactQuery)
      );
      if (byBuildingLetter.length > 0) {
        return byBuildingLetter;
      }
    }

    const overrideMap = new Map(
      roomOverrides
        .filter((o) => o.campus === currentCampusCode)
        .map((o) => [o.roomCode.toLowerCase().replace(/\./g, ''), o])
    );

    const scoreRoom = (room: RoomData): number => {
      const codeNorm = stripVietnameseDiacritics(room.code).replace(/\./g, '');
      const nameLow = room.name.toLowerCase();
      const nameAscii = stripVietnameseDiacritics(room.name);
      const extraKw = overrideMap.get(codeNorm)?.extraKeywords?.toLowerCase() ?? '';
      const kwLow = `${room.searchKeywords.toLowerCase()} ${extraKw}`;
      const kwAscii = stripVietnameseDiacritics(kwLow);

      if (codeNorm === compactQuery) return 100;
      if (codeNorm.startsWith(compactQuery)) return 80;
      if (codeNorm.includes(compactQuery)) return 60;
      if (nameLow.includes(rawQuery)) return 45;
      if (nameAscii.includes(asciiQuery)) return 40;
      if (kwLow.includes(rawQuery)) return 25;
      if (kwAscii.includes(asciiQuery)) return 20;
      return 0;
    };

    return pool
      .map((room) => ({ room, score: scoreRoom(room) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.room);
  }, [searchQuery, currentCampusCode, selectedBuildingFilter, roomOverrides]);

  // Track debounced search & zero-result queries for Admin analytics
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!isSearchOpen || trimmed.length < 2) return;
    const timer = window.setTimeout(() => {
      trackTelemetry({
        eventType: filteredRooms.length === 0 ? 'search_zero_result' : 'search',
        campus: currentCampusCode === 'cs3' ? 'cs3' : 'cs1',
        query: trimmed,
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [searchQuery, isSearchOpen, filteredRooms.length, currentCampusCode]);

  const buildingFilterChips = useMemo(() => {
    if (currentCampusCode === 'cs3') {
      return [
        { code: 'ALL', label: 'Tất cả' },
        { code: 'toa_h', label: 'Tòa H' },
        { code: 'toa_i_lon', label: 'Tòa I' },
        { code: 'toa_j', label: 'Tòa J' },
        { code: 'toa_k', label: 'Tòa K' },
        { code: 'toa_l', label: 'Tòa L' },
      ];
    }
    return [
      { code: 'ALL', label: 'Tất cả' },
      { code: 'toa_a', label: 'Tòa A' },
      { code: 'toa_b', label: 'Tòa B' },
      { code: 'toa_c', label: 'Tòa C' },
      { code: 'toa_d', label: 'Tòa D' },
      { code: 'toa_e', label: 'Tòa E' },
      { code: 'toa_f', label: 'Tòa F' },
    ];
  }, [currentCampusCode]);

  const getBuildingBadgeColor = (buildingCode?: string): string => {
    switch (buildingCode) {
      case 'toa_a':
        return 'bg-slate-800 text-white';
      case 'toa_b':
        return 'bg-blue-600 text-white';
      case 'toa_c':
        return 'bg-amber-500 text-white';
      case 'toa_d':
        return 'bg-violet-600 text-white';
      case 'toa_e':
        return 'bg-emerald-600 text-white';
      case 'toa_f':
        return 'bg-sky-500 text-white';
      default:
        return 'bg-indigo-600 text-white';
    }
  };

  const handleQuickSpotlightPick = (keyword: string, buildingCode?: string) => {
    const pool = MOCK_ROOMS.filter(
      (r) => (r.campus ?? 'cs1') === 'cs1' && (!buildingCode || r.buildingCode === buildingCode)
    );
    const normalizedKeyword = keyword.toLowerCase().replace(/\./g, '');
    const exactMatch = pool.find(
      (r) => r.code.toLowerCase().replace(/\./g, '') === normalizedKeyword
    );
    const found =
      exactMatch ??
      pool.find((r) => r.name.toLowerCase().includes(keyword.toLowerCase()));
    if (found) {
      handleSelectRoom(found);
    } else {
      setSearchQuery(keyword);
    }
  };

  const handleSelectRoom = (room: RoomData) => {
    trackTelemetry({
      eventType: 'room_select',
      campus: (room.campus ?? (currentCampusCode === 'cs3' ? 'cs3' : 'cs1')) as 'cs1' | 'cs3',
      buildingCode: room.buildingCode,
      roomCode: room.code,
    });
    setTargetRoom(room);
    setIsSearchOpen(false);
    setShowLibraryPicker(false);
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
      {/* Floating Top Search Bar + AI Spatial Co-Pilot & Schedule Scanner Triggers (Real-Time Adaptive Theme) */}
      <div className="w-full max-w-md pointer-events-auto flex items-center gap-1.5">
        <div
          data-swarm-target="search-bar"
          onClick={() => setIsSearchOpen(true)}
          className={`flex-1 min-w-0 rounded-2xl px-3.5 py-2.5 flex items-center gap-2 cursor-pointer transition-all duration-200 active:scale-[0.99] ${glassPill}`}
        >
          {/* Brand Logo (idle) or Back Arrow (when actively navigating/selecting) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              resetNavigation();
            }}
            className={`p-0.5 rounded-lg -ml-1 transition-colors flex items-center justify-center shrink-0 ${
              isNight ? 'text-slate-200 hover:text-white' : 'text-slate-700 hover:text-black'
            }`}
            title={activeRoute || selectedBuildingCode || targetRoom ? 'Quay lại toàn cảnh' : '3DMapUTH'}
          >
            {activeRoute || selectedBuildingCode || targetRoom ? (
              <ArrowLeft className="w-5 h-5" strokeWidth={1.5} />
            ) : (
              <UthBrandLogo size={26} variant="badge" animated />
            )}
          </button>

          {/* Search Glass Icon */}
          <Search
            className={`w-4 h-4 shrink-0 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}
            strokeWidth={1.5}
          />

          {/* Search Text */}
          <div className="flex-1 text-[13px] leading-tight truncate">
            {activeRoute ? (
              <>
                <span className="text-sky-500 font-semibold">Lộ trình: </span>
                <span className={isNight ? 'text-white font-bold' : 'text-slate-900 font-bold'}>
                  Tòa H → Tòa J (Cơ sở 3)
                </span>
              </>
            ) : selectedBuildingCode ? (
              <>
                <span className={isNight ? 'text-slate-400 font-normal' : 'text-slate-500 font-normal'}>
                  Đang chọn:{' '}
                </span>
                <span className={isNight ? 'text-white font-semibold uppercase' : 'text-slate-900 font-semibold uppercase'}>
                  {selectedBuildingCode.replace(/_/g, ' ')}
                </span>
              </>
            ) : (
              <>
                <span className={isNight ? 'text-slate-400 font-normal' : 'text-slate-400 font-normal'}>
                  Đến:{' '}
                </span>
                <span className={isNight ? 'text-slate-100 font-bold' : 'text-slate-900 font-bold'}>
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
              data-swarm-target="ai-copilot-trigger"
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
            data-swarm-target="schedule-scanner-trigger"
            onClick={onOpenScheduleScanner}
            className={`shrink-0 h-11 px-2.5 rounded-2xl flex items-center gap-1 text-xs font-bold transition-all duration-200 active:scale-95 cursor-pointer ${glassPill} ${
              isNight ? 'text-sky-300' : isSunset ? 'text-amber-700' : 'text-indigo-600'
            }`}
            title="Quét ảnh Thời khóa biểu UTH bằng Vision AI"
          >
            <ScanLine className="w-4 h-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">TKB</span>
          </button>
        )}
      </div>

      {/* Search Modal Overlay (iPhone Liquid Glass Spotlight) */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            key="search-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
            onClick={() => {
              setIsSearchOpen(false);
              setShowLibraryPicker(false);
            }}
            className="fixed inset-0 z-50 pointer-events-auto bg-slate-950/50 sm:backdrop-blur-md flex items-start justify-center p-3 sm:p-4 pt-12 sm:pt-16"
          >
            <motion.div
              key="search-card"
              initial={{ y: -24, scale: 0.96, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: -14, scale: 0.96, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.85 }}
              onClick={(e) => e.stopPropagation()}
              className={`${glassSheet} rounded-[30px] w-full max-w-md overflow-hidden`}
            >
              {/* Spotlight Search Input Header */}
              <div
                className={`px-4 pt-4 pb-3 border-b ${
                  isNight ? 'border-slate-700/70' : isSunset ? 'border-amber-200/70' : 'border-white/70'
                }`}
              >
                <div className="relative flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search
                      className={`w-4.5 h-4.5 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                        isNight ? 'text-sky-400' : 'text-blue-600'
                      }`}
                      strokeWidth={2}
                    />
                    <input
                      type="text"
                      autoFocus
                      placeholder={
                        currentCampusCode === 'cs1'
                          ? 'Tìm phòng (B302, C101, A001A, Căn tin...)'
                          : 'Tìm phòng Cơ sở 3 (K001, H101, I001...)'
                      }
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className={`w-full pl-10 pr-9 py-3 rounded-2xl border text-sm font-medium focus:outline-none focus:ring-4 transition-all ${
                        isNight
                          ? 'bg-slate-800/85 border-slate-700 text-white placeholder-slate-400 focus:border-sky-400 focus:ring-sky-400/15'
                          : 'bg-white/75 focus:bg-white border-white/80 focus:border-blue-500/70 focus:ring-blue-500/10 text-slate-900 placeholder-slate-400'
                      }`}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full cursor-pointer ${
                          isNight
                            ? 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                            : 'bg-slate-200/80 hover:bg-slate-300 text-slate-600'
                        }`}
                        aria-label="Xóa từ khóa"
                      >
                        <X className="w-3 h-3" strokeWidth={2} />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsSearchOpen(false);
                      setShowLibraryPicker(false);
                    }}
                    className={`p-2.5 rounded-2xl transition cursor-pointer shrink-0 ${
                      isNight
                        ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-300'
                        : 'bg-white/70 hover:bg-white text-slate-600'
                    }`}
                    aria-label="Đóng tìm kiếm"
                  >
                    <X className="w-4 h-4" strokeWidth={1.8} />
                  </button>
                </div>

                {/* 1-Tap Building Filter Chips với hiệu ứng trượt pill vật lý iOS */}
                <div className="mt-3 flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
                  {buildingFilterChips.map((chip) => {
                    const active = selectedBuildingFilter === chip.code;
                    return (
                      <motion.button
                        key={chip.code}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => setSelectedBuildingFilter(chip.code)}
                        className={`relative shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                          active
                            ? isNight
                              ? 'text-slate-950'
                              : 'text-white'
                            : isNight
                              ? 'text-slate-300 hover:text-white'
                              : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="searchBuildingFilterPill"
                            transition={{ type: 'spring', stiffness: 500, damping: 34 }}
                            className={`absolute inset-0 rounded-full shadow-xs ${
                              isNight ? 'bg-sky-400' : 'bg-slate-900'
                            }`}
                          />
                        )}
                        <span className="relative z-10">{chip.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Campus Landmarks Strip (CS1 only when search empty) */}
              {currentCampusCode === 'cs1' && !searchQuery && selectedBuildingFilter === 'ALL' && (
                <div
                  className={`px-4 py-2.5 border-b ${
                    isNight ? 'border-slate-700/70 bg-slate-900/35' : 'border-white/70 bg-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      {showLibraryPicker ? 'Chọn khu thư viện CS 1' : 'Điểm đến phổ biến'}
                    </div>
                    {showLibraryPicker && (
                      <button
                        type="button"
                        onClick={() => setShowLibraryPicker(false)}
                        className={`inline-flex items-center gap-1 text-[10.5px] font-bold transition cursor-pointer ${
                          isNight
                            ? 'text-sky-300 hover:text-sky-200'
                            : 'text-blue-600 hover:text-blue-700'
                        }`}
                      >
                        <ArrowLeft className="w-3 h-3" strokeWidth={2} />
                        <span>Quay lại</span>
                      </button>
                    )}
                  </div>

                  {showLibraryPicker ? (
                    <div className="grid grid-cols-1 gap-1.5">
                      {(
                        [
                          {
                            q: 'B.301A',
                            buildingCode: 'toa_b',
                            title: 'Thư viện Tòa B • B.301A',
                            sub: 'Tầng 3 • Trung tâm Thông tin – Thư viện',
                            badge: 'Tòa B',
                          },
                          {
                            q: 'THƯ VIỆN',
                            buildingCode: 'toa_d',
                            title: 'Thư viện Tòa D • Tầng 4',
                            sub: 'Trung tâm Thư viện • Có thang máy lên thẳng',
                            badge: 'Tòa D',
                          },
                        ] as const
                      ).map((lib) => (
                        <button
                          key={lib.q}
                          type="button"
                          onClick={() => handleQuickSpotlightPick(lib.q, lib.buildingCode)}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                            isNight
                              ? 'bg-slate-800/80 hover:bg-slate-800 border-violet-500/40'
                              : 'bg-white/85 hover:bg-white border-violet-200/80'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <BookOpen className="w-3.5 h-3.5 text-violet-500 shrink-0" strokeWidth={1.75} />
                            <div className="min-w-0">
                              <div className={`text-[11.5px] font-bold truncate ${isNight ? 'text-slate-100' : 'text-slate-800'}`}>
                                {lib.title}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">{lib.sub}</div>
                            </div>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.75} />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { q: 'F001', title: 'Căn tin', sub: 'Trệt Tòa F', Icon: Utensils, color: 'text-sky-500' },
                          { q: 'LIBRARY_PICKER', title: 'Thư viện', sub: 'Tòa B & Tòa D', Icon: BookOpen, color: 'text-violet-500' },
                          { q: 'A001A', title: 'Đào tạo / CTSV', sub: 'A001A • Tòa A', Icon: Headphones, color: 'text-blue-500' },
                          { q: 'E001', title: 'Phòng Gym', sub: 'Trệt Tòa E', Icon: Dumbbell, color: 'text-emerald-500' },
                        ] as const
                      ).map(({ q, title, sub, Icon, color }) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => {
                            if (q === 'LIBRARY_PICKER') {
                              setShowLibraryPicker(true);
                            } else {
                              handleQuickSpotlightPick(q);
                            }
                          }}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                            isNight
                              ? 'bg-slate-800/75 hover:bg-slate-800 border-slate-700/80'
                              : 'bg-white/75 hover:bg-white border-white/90'
                          }`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${color} shrink-0`} strokeWidth={1.5} />
                          <div className="min-w-0">
                            <div className={`text-[11px] font-bold truncate ${isNight ? 'text-slate-100' : 'text-slate-800'}`}>
                              {title}
                            </div>
                            <div className="text-[10px] text-slate-400">{sub}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Results List */}
              <div className="px-3 py-2.5">
                <div className="px-1.5 pb-1.5 flex items-center justify-between text-[10.5px] font-bold text-slate-400">
                  <span className="flex items-center gap-1">
                    <Building2 className="w-3 h-3" strokeWidth={1.5} />
                    <span>{currentCampusCode === 'cs1' ? 'Cơ sở 1' : 'Cơ sở 3'}</span>
                  </span>
                  <span>{filteredRooms.length} kết quả</span>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-1 pr-0.5">
                  {filteredRooms.map((room) => {
                    const roomOverride = roomOverrides.find(
                      (o) =>
                        o.campus === (room.campus ?? (currentCampusCode === 'cs3' ? 'cs3' : 'cs1')) &&
                        o.roomCode.toUpperCase() === room.code.toUpperCase()
                    );
                    return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => handleSelectRoom(room)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-2xl active:scale-[0.99] transition-all text-left group cursor-pointer ${
                        isNight ? 'hover:bg-slate-800/80' : 'hover:bg-white/75'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 shadow-xs ${getBuildingBadgeColor(
                            room.buildingCode
                          )}`}
                        >
                          {room.code.slice(0, 1)}
                        </div>
                        <div className="min-w-0">
                          <div
                            className={`text-[13px] font-bold transition-colors flex items-center gap-1.5 flex-wrap ${
                              isNight
                                ? 'text-slate-100 group-hover:text-sky-300'
                                : 'text-slate-900 group-hover:text-blue-700'
                            }`}
                          >
                            <span>{room.code}</span>
                            <span className="text-slate-400">•</span>
                            <span className={`truncate font-semibold ${isNight ? 'text-slate-300' : 'text-slate-700'}`}>
                              {room.name}
                            </span>
                            {getRoomTypeBadge(room.roomType)}
                            {roomOverride?.status === 'maintenance' && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                Bảo trì
                              </span>
                            )}
                            {roomOverride?.status === 'closed' && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-300">
                                Tạm đóng
                              </span>
                            )}
                          </div>
                          <div className={`text-[11px] mt-0.5 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                            {room.buildingName ?? 'Tòa nhà'} •{' '}
                            {room.floorLevel === 0 ? 'Tầng Trệt' : `Tầng ${room.floorLevel}`}
                            {roomOverride?.note ? ` • ${roomOverride.note}` : ''}
                          </div>
                        </div>
                      </div>
                      <ChevronRight
                        className={`w-4 h-4 group-hover:translate-x-0.5 transition-all shrink-0 ${
                          isNight
                            ? 'text-slate-500 group-hover:text-sky-400'
                            : 'text-slate-300 group-hover:text-blue-600'
                        }`}
                        strokeWidth={1.8}
                      />
                    </button>
                    );
                  })}

                  {filteredRooms.length === 0 && (
                    <div className="py-8 text-center space-y-2.5">
                      <p className="text-xs text-slate-400">
                        Không tìm thấy phòng phù hợp với &quot;{searchQuery}&quot;.
                      </p>
                      {onOpenAiCopilot && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsSearchOpen(false);
                            onOpenAiCopilot();
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Hỏi Trợ lý AI tìm giúp</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

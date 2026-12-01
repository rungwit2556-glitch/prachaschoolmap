import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Home,
  MapPin,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Search,
  Sun,
  Sunrise,
  Sunset,
  Trees,
  Trophy,
  X,
} from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  CampusLocation,
  LocationCategory,
  OVERVIEW_VIEW,
} from './data/campusLocations';
import { CameraTargetCommand, SchoolMapCanvas } from './components/SchoolMapCanvas';

type FilterTab = 'all' | LocationCategory;

const TIME_PRESETS = [
  { label: 'เช้า', hour: 7.25, icon: Sunrise },
  { label: 'กลางวัน', hour: 12.5, icon: Sun },
  { label: 'เย็น', hour: 17.85, icon: Sunset },
  { label: 'กลางคืน', hour: 21.0, icon: Moon },
] as const;

function formatThaiTime(hourFloat: number): string {
  const totalMinutes = Math.round(hourFloat * 60);
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} น.`;
}

function getPeriodLabel(hour: number): string {
  if (hour < 6.8) return 'เช้ามืด · เปิดไฟ';
  if (hour < 11.0) return 'ช่วงเช้า';
  if (hour < 16.0) return 'กลางวัน';
  if (hour < 18.2) return 'ยามเย็น';
  return 'กลางคืน · เปิดไฟอาคาร';
}

export default function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<number>(12.5);
  const [autoTime, setAutoTime] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [hudHidden, setHudHidden] = useState<boolean>(false);
  const [leftOpen, setLeftOpen] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<FilterTab>('all');
  const [cameraCommand, setCameraCommand] = useState<CameraTargetCommand>({
    position: OVERVIEW_VIEW.position,
    target: OVERVIEW_VIEW.target,
    nonce: 0,
  });

  const isNightUi = timeOfDay >= 18.3 || timeOfDay <= 6.5;

  // Optional auto time-of-day progression
  useEffect(() => {
    if (!autoTime) return;
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTimeOfDay((prev) => {
        const next = prev + dt * 0.75;
        return next > 23.5 ? 5.5 : next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoTime]);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CAMPUS_LOCATIONS.filter((loc) => {
      if (categoryFilter !== 'all' && loc.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.shortName.toLowerCase().includes(q) ||
        loc.subtitle.toLowerCase().includes(q) ||
        (loc.mapNumber && loc.mapNumber.includes(q))
      );
    });
  }, [searchQuery, categoryFilter]);

  const selectedLocation: CampusLocation | null = useMemo(
    () => CAMPUS_LOCATIONS.find((l) => l.id === selectedId) ?? null,
    [selectedId]
  );

  const handleSelectLocation = (id: string | null) => {
    if (!id) {
      setSelectedId(null);
      setCameraCommand((prev) => ({
        position: OVERVIEW_VIEW.position,
        target: OVERVIEW_VIEW.target,
        nonce: prev.nonce + 1,
      }));
      return;
    }
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === id);
    if (!loc) return;
    setSelectedId(loc.id);
    setCameraCommand((prev) => ({
      position: loc.cameraPosition,
      target: loc.cameraTarget,
      nonce: prev.nonce + 1,
    }));
  };

  const handleStepLocation = (dir: -1 | 1) => {
    if (!selectedLocation) {
      handleSelectLocation(CAMPUS_LOCATIONS[0].id);
      return;
    }
    const idx = CAMPUS_LOCATIONS.findIndex((l) => l.id === selectedLocation.id);
    const nextIdx = (idx + dir + CAMPUS_LOCATIONS.length) % CAMPUS_LOCATIONS.length;
    handleSelectLocation(CAMPUS_LOCATIONS[nextIdx].id);
  };

  const panelSurface = isNightUi
    ? 'bg-slate-900/92 text-slate-100 border-slate-700/80 shadow-xl'
    : 'bg-white/94 text-slate-800 border-slate-200/90 shadow-lg';

  const mutedText = isNightUi ? 'text-slate-400' : 'text-slate-500';
  const subtleBorder = isNightUi ? 'border-slate-800' : 'border-slate-100';

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      {/* Fullscreen Interactive 3D Campus */}
      <SchoolMapCanvas
        locations={CAMPUS_LOCATIONS}
        selectedLocationId={selectedId}
        timeOfDay={timeOfDay}
        showLabels={showLabels}
        cameraCommand={cameraCommand}
        onSelectLocation={handleSelectLocation}
      />

      {/* Top Header Bar */}
      <header className="pointer-events-none fixed top-3 left-3 right-3 z-30 flex items-center justify-between gap-3">
        {/* School Crest & Name */}
        <div
          className={`pointer-events-auto flex items-center gap-3 px-3.5 py-2 rounded-2xl border transition-colors duration-200 ${panelSurface}`}
        >
          {/* Custom Thai School Crest Emblem SVG */}
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 text-amber-300 shadow-sm shrink-0">
            <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none" aria-hidden="true">
              <circle cx="20" cy="20" r="17" stroke="currentColor" strokeWidth="2.2" />
              <path
                d="M11 26c3 2 15 2 18 0l-2-5H13l-2 5Z"
                fill="currentColor"
                opacity="0.95"
              />
              <path
                d="M20 7l4 6-4 3-4-3 4-6Z"
                fill="#fef08a"
              />
              <path
                d="M14 19h12v2H14z"
                fill="#ffffff"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-bold leading-tight truncate">
              โรงเรียนเทศบาลท่าเรือประชานุกูล
            </h1>
            <p className={`text-[11px] sm:text-xs truncate ${mutedText}`}>
              เทศบาลตำบลท่าเรือ · จังหวัดพระนครศรีอยุธยา
            </p>
          </div>
        </div>

        {/* Top-Right Action Controls */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSelectLocation(null)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${panelSurface} hover:border-amber-400`}
            title="กลับสู่มุมมองภาพรวม"
          >
            <Home className="w-4 h-4 text-sky-500" />
            <span className="hidden sm:inline font-display">ภาพรวมโรงเรียน</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${panelSurface} hover:border-amber-400`}
            title="เปิด/ปิดป้ายชื่ออาคารลอย 3 มิติ"
          >
            {showLabels ? (
              <Eye className="w-4 h-4 text-emerald-500" />
            ) : (
              <EyeOff className="w-4 h-4 text-slate-400" />
            )}
            <span className="hidden md:inline font-display">
              {showLabels ? 'ซ่อนป้ายชื่อ' : 'แสดงป้ายชื่อ'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setHudHidden((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${panelSurface} hover:border-amber-400`}
            title={hudHidden ? 'แสดงเมนูควบคุม' : 'ซ่อนเมนูควบคุม'}
          >
            <Compass className="w-4 h-4 text-amber-500" />
            <span className="hidden sm:inline font-display">
              {hudHidden ? 'แสดงเมนู' : 'โหมดชมวิว'}
            </span>
          </button>
        </div>
      </header>

      {/* Left Menu: Building Directory */}
      {!hudHidden && (
        <aside className="pointer-events-none fixed top-[74px] left-3 bottom-4 z-30 flex items-start">
          {leftOpen ? (
            <div
              className={`pointer-events-auto flex flex-col w-64 sm:w-72 max-h-full rounded-2xl border overflow-hidden transition-colors duration-200 ${panelSurface}`}
            >
              {/* Directory Header */}
              <div className={`flex items-center justify-between px-3.5 py-2.5 border-b ${subtleBorder}`}>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-sky-500 shrink-0" />
                  <span className="font-display text-sm font-semibold">
                    อาคารและสถานที่ ({filteredLocations.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLeftOpen(false)}
                  className={`p-1 rounded-lg transition-colors cursor-pointer ${
                    isNightUi ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                  }`}
                  title="พับเมนูด้านซ้าย"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              </div>

              {/* Search & Category Tabs */}
              <div className={`px-3 py-2.5 space-y-2 border-b ${subtleBorder}`}>
                <div className="relative">
                  <Search
                    className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ค้นหาอาคารหรือเลขที่..."
                    className={`w-full pl-8 pr-7 py-1.5 rounded-lg text-xs border outline-none transition-colors ${
                      isNightUi
                        ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-sky-400'
                        : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-sky-500'
                    }`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className={`absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer ${mutedText}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div
                  className={`grid grid-cols-4 gap-1 p-0.5 rounded-lg text-[11px] ${
                    isNightUi ? 'bg-slate-800' : 'bg-slate-100'
                  }`}
                >
                  {(
                    [
                      { key: 'all', label: 'ทั้งหมด' },
                      { key: 'classroom', label: 'อาคาร' },
                      { key: 'activity', label: 'กีฬา' },
                      { key: 'facility', label: 'ทั่วไป' },
                    ] as const
                  ).map((tab) => {
                    const active = categoryFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setCategoryFilter(tab.key)}
                        className={`py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? isNightUi
                              ? 'bg-sky-600 text-white shadow-sm'
                              : 'bg-white text-slate-900 shadow-sm'
                            : isNightUi
                              ? 'text-slate-400 hover:text-slate-200'
                              : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable Location List */}
              <div className="flex-1 overflow-y-auto hud-scroll p-2 space-y-1">
                {filteredLocations.length === 0 ? (
                  <p className={`text-xs text-center py-6 ${mutedText}`}>
                    ไม่พบสถานที่ที่ค้นหา
                  </p>
                ) : (
                  filteredLocations.map((loc) => {
                    const active = selectedId === loc.id;
                    const CategoryIcon =
                      loc.category === 'classroom'
                        ? Building2
                        : loc.category === 'activity'
                          ? Trophy
                          : Trees;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => handleSelectLocation(loc.id)}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                          active
                            ? isNightUi
                              ? 'bg-amber-400/20 border border-amber-400/60 text-amber-200'
                              : 'bg-amber-50 border border-amber-300 text-slate-900'
                            : isNightUi
                              ? 'border border-transparent hover:bg-slate-800/80 text-slate-200'
                              : 'border border-transparent hover:bg-slate-100/80 text-slate-700'
                        }`}
                      >
                        {loc.mapNumber ? (
                          <span
                            className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold text-white shrink-0 shadow-sm"
                            style={{ backgroundColor: loc.badgeColor }}
                          >
                            {loc.mapNumber}
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center justify-center w-6 h-6 rounded-full text-white shrink-0 shadow-sm"
                            style={{ backgroundColor: loc.badgeColor }}
                          >
                            <CategoryIcon className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-xs font-semibold truncate">
                            {loc.name}
                          </div>
                          <div className={`text-[11px] truncate ${mutedText}`}>
                            {loc.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setLeftOpen(true)}
              className={`pointer-events-auto flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${panelSurface} hover:border-amber-400`}
              title="เปิดเมนูอาคารและสถานที่"
            >
              <PanelLeftOpen className="w-4 h-4 text-sky-500" />
              <span className="font-display">รายชื่ออาคาร</span>
            </button>
          )}
        </aside>
      )}

      {/* Right Control Bar: Day / Night Time Slider & Presets */}
      {!hudHidden && (
        <aside className="pointer-events-none fixed top-[74px] right-3 z-30">
          <div
            className={`pointer-events-auto w-52 sm:w-56 rounded-2xl border p-3.5 space-y-3 transition-colors duration-200 ${panelSurface}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isNightUi ? (
                  <Moon className="w-4 h-4 text-amber-300 shrink-0" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <span className="font-display text-xs font-semibold">กลางวัน / กลางคืน</span>
              </div>
              <button
                type="button"
                onClick={() => setAutoTime((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                  autoTime
                    ? 'bg-amber-500 text-white'
                    : isNightUi
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
                title={autoTime ? 'หยุดเวลาอัตโนมัติ' : 'เล่นเวลาอัตโนมัติ'}
              >
                {autoTime ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{autoTime ? 'หยุด' : 'เล่น'}</span>
              </button>
            </div>

            {/* Digital Time Readout */}
            <div
              className={`rounded-xl px-3 py-2 border ${
                isNightUi ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200/80'
              }`}
            >
              <div className="font-display text-lg font-bold tabular-nums leading-tight">
                {formatThaiTime(timeOfDay)}
              </div>
              <div className={`text-[11px] mt-0.5 ${mutedText}`}>
                {getPeriodLabel(timeOfDay)}
              </div>
            </div>

            {/* Time Slider */}
            <div className="space-y-1.5">
              <div className="relative flex items-center h-5">
                <div
                  className="w-full h-2 rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, #1e1b4b 0%, #fb923c 16%, #38bdf8 42%, #f97316 70%, #0f172a 100%)',
                  }}
                />
                <input
                  type="range"
                  min={5.5}
                  max={23.5}
                  step={0.05}
                  value={timeOfDay}
                  onChange={(e) => {
                    setAutoTime(false);
                    setTimeOfDay(parseFloat(e.target.value));
                  }}
                  aria-label="ปรับช่วงเวลากลางวันและกลางคืน"
                  className="time-slider absolute inset-0 w-full"
                />
              </div>
              <div className={`flex justify-between text-[10px] tabular-nums ${mutedText}`}>
                <span>05:30</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>23:30</span>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="grid grid-cols-2 gap-1.5">
              {TIME_PRESETS.map((preset) => {
                const Icon = preset.icon;
                const isClose = Math.abs(timeOfDay - preset.hour) < 0.8;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setAutoTime(false);
                      setTimeOfDay(preset.hour);
                    }}
                    className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      isClose
                        ? isNightUi
                          ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                          : 'bg-amber-50 border-amber-400 text-amber-900'
                        : isNightUi
                          ? 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-800'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-display">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      )}

      {/* Bottom Selected Building Info Card or Compact Navigation Hint */}
      {!hudHidden && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,520px)]">
          {selectedLocation ? (
            <div
              className={`pointer-events-auto rounded-2xl border p-4 transition-colors duration-200 ${panelSurface}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-sm font-bold text-white shrink-0 mt-0.5 shadow-sm"
                    style={{ backgroundColor: selectedLocation.badgeColor }}
                  >
                    {selectedLocation.mapNumber ?? '★'}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-bold leading-snug">
                      {selectedLocation.name}
                    </h2>
                    <p className={`text-xs ${mutedText}`}>{selectedLocation.subtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectLocation(null)}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    isNightUi ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                  }`}
                  title="ปิดและกลับสู่มุมมองภาพรวม"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className={`text-xs sm:text-sm leading-relaxed mt-2.5 ${isNightUi ? 'text-slate-300' : 'text-slate-600'}`}>
                {selectedLocation.description}
              </p>

              <div className={`flex items-center justify-between gap-2 mt-3 pt-2.5 border-t ${subtleBorder}`}>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStepLocation(-1)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      isNightUi
                        ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>ก่อนหน้า</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepLocation(1)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      isNightUi
                        ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span>ถัดไป</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectLocation(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>ดูภาพรวม</span>
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`pointer-events-auto mx-auto w-fit max-w-full px-3.5 py-1.5 rounded-full border text-[11px] sm:text-xs text-center truncate transition-colors duration-200 ${panelSurface}`}
            >
              <span>ลากเพื่อหมุน 360°</span>
              <span className="mx-1.5 opacity-50">·</span>
              <span>เลื่อนเพื่อซูมเข้า-ออก</span>
              <span className="mx-1.5 opacity-50">·</span>
              <span>คลิกขวาเพื่อเลื่อน</span>
              <span className="mx-1.5 opacity-50">·</span>
              <span>คลิกป้ายชื่อหรืออาคารเพื่อเข้าชม</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

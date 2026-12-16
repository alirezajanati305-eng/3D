import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  MapPin,
  Menu,
  Moon,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  Sun,
  Truck,
  X,
} from 'lucide-react';
import { SceneCanvas } from './components/SceneCanvas';
import { BusinessDrawer } from './components/BusinessDrawer';
import type { HotspotId } from './scene/DamavandScene';
import {
  BUSINESS,
  HOTSPOTS,
  MARQUEE_ITEMS,
  ROTATING_TAGLINES,
  type CameraPresetId,
  type DrawerTabId,
} from './data/businessData';

const CAMERA_CYCLE: { id: CameraPresetId; label: string }[] = [
  { id: 'overview', label: 'نمای کلی' },
  { id: 'truck', label: 'تعقیب یدک‌کش' },
  { id: 'billboard', label: 'بیلبورد ۳D' },
  { id: 'crane', label: 'جرثقیل و کشاورزی' },
  { id: 'battery', label: 'باطری و امداد' },
  { id: 'coverage', label: 'مسیرها' },
];

export function App() {
  const [isNight, setIsNight] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [pinsVisible, setPinsVisible] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [taglineIdx, setTaglineIdx] = useState(0);

  const [cameraRequest, setCameraRequest] = useState<{ preset: CameraPresetId; seq: number }>({
    preset: 'overview',
    seq: 0,
  });
  const [activeHotspot, setActiveHotspot] = useState<HotspotId | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTabId>('services');
  const [highlightGalleryId, setHighlightGalleryId] = useState<string | null>(null);

  const isTouchDevice = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
    []
  );

  // Smooth rotating Persian tagline inside the compact top-right header chip
  useEffect(() => {
    const id = window.setInterval(() => {
      setTaglineIdx((prev) => (prev + 1) % ROTATING_TAGLINES.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  const requestCamera = useCallback((preset: CameraPresetId) => {
    setCameraRequest((prev) => ({ preset, seq: prev.seq + 1 }));
  }, []);

  const handleSelectHotspot = useCallback(
    (id: HotspotId) => {
      setActiveHotspot(id);
      requestCamera(id);
      setHasInteracted(true);
    },
    [requestCamera]
  );

  const handleResetView = useCallback(() => {
    setActiveHotspot(null);
    requestCamera('overview');
  }, [requestCamera]);

  const handleCycleCamera = useCallback(() => {
    const idx = CAMERA_CYCLE.findIndex((c) => c.id === cameraRequest.preset);
    const next = CAMERA_CYCLE[(idx + 1) % CAMERA_CYCLE.length];
    if (next.id === 'overview') {
      setActiveHotspot(null);
    } else {
      setActiveHotspot(next.id);
    }
    requestCamera(next.id);
    setHasInteracted(true);
  }, [cameraRequest.preset, requestCamera]);

  const openDrawer = useCallback((tab: DrawerTabId, galleryId?: string) => {
    setDrawerTab(tab);
    setHighlightGalleryId(galleryId ?? null);
    setActiveHotspot(null);
    setDrawerOpen(true);
  }, []);

  // Keyboard shortcuts for desktop exploration (Esc closes overlays, R resets view)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (drawerOpen) setDrawerOpen(false);
        else if (activeHotspot) setActiveHotspot(null);
      } else if ((e.key === 'r' || e.key === 'R') && !drawerOpen) {
        handleResetView();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen, activeHotspot, handleResetView]);

  const activeHotspotInfo = useMemo(
    () => (activeHotspot ? HOTSPOTS.find((h) => h.id === activeHotspot) ?? null : null),
    [activeHotspot]
  );

  const activeCamLabel =
    CAMERA_CYCLE.find((c) => c.id === cameraRequest.preset)?.label ?? 'نمای کلی';

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-slate-950 select-none">
      {/* Full-viewport Interactive 3D Three.js World */}
      <SceneCanvas
        isNight={isNight}
        isPlaying={isPlaying}
        cameraRequest={cameraRequest}
        activeHotspot={activeHotspot}
        showPins={pinsVisible && !drawerOpen}
        onSelectHotspot={handleSelectHotspot}
        onUserInteract={() => setHasInteracted(true)}
      />

      {/* TOP BAR — Minimal, sleek, leaves center 3D scene completely unobstructed */}
      <header className="pt-safe pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-3 sm:px-5">
        {/* Top-right (RTL start): Brand badge with live status & smooth rotating SEO tagline */}
        <div className="pointer-events-auto flex max-w-[66vw] items-center gap-2.5 rounded-2xl border border-amber-400/30 bg-slate-950/65 px-3 py-2 shadow-xl backdrop-blur-md sm:max-w-sm sm:px-3.5">
          <a
            href={`tel:${BUSINESS.phoneRaw}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-md shadow-amber-500/30 transition hover:scale-105"
            aria-label={`تماس فوری با ${BUSINESS.name}`}
            title={`تماس مستقیم ${BUSINESS.phoneDisplay}`}
          >
            <Truck className="h-5 w-5" />
          </a>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate text-sm font-black tracking-tight text-white sm:text-base">
                {BUSINESS.name}
              </h1>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300 sm:text-[10px]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                ۲۴/۷
              </span>
            </div>
            <div className="h-4 overflow-hidden">
              <p
                key={taglineIdx}
                className="animate-tagline-in truncate text-[10px] font-semibold text-amber-200/95 sm:text-[11px]"
              >
                {ROTATING_TAGLINES[taglineIdx]}
              </p>
            </div>
          </div>
        </div>

        {/* Top-left (RTL end): Compact 3D controls & menu trigger */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsNight((v) => !v)}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-950/65 px-2.5 text-xs font-bold text-slate-100 shadow-lg backdrop-blur-md transition hover:border-amber-400/70 sm:px-3"
            aria-label={isNight ? 'تغییر به نمای روز' : 'تغییر به نمای شب'}
            title={isNight ? 'نمای روز کوهستانی' : 'نمای شب امداد شبانه‌روزی'}
          >
            {isNight ? (
              <Sun className="h-4 w-4 text-amber-300" />
            ) : (
              <Moon className="h-4 w-4 text-sky-300" />
            )}
            <span className="hidden sm:inline">{isNight ? 'روز' : 'شب'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-950/65 text-slate-100 shadow-lg backdrop-blur-md transition hover:border-amber-400/70"
            aria-label={isPlaying ? 'توقف حرکت یدک‌کش' : 'ادامه حرکت یدک‌کش'}
            title={isPlaying ? 'توقف حرکت در جاده' : 'شروع حرکت در جاده'}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 text-amber-400" />
            ) : (
              <Play className="h-4 w-4 text-emerald-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setPinsVisible((v) => !v)}
            className="hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-950/65 text-slate-100 shadow-lg backdrop-blur-md transition hover:border-amber-400/70 sm:flex"
            aria-label={pinsVisible ? 'مخفی کردن برچسب‌های سه‌بعدی' : 'نمایش برچسب‌های سه‌بعدی'}
            title={pinsVisible ? 'مخفی کردن نقاط راهنما' : 'نمایش نقاط راهنما'}
          >
            {pinsVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={() => openDrawer('services')}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-amber-400/45 bg-slate-950/75 px-2.5 text-xs font-extrabold text-amber-300 shadow-lg backdrop-blur-md transition hover:bg-amber-400 hover:text-slate-950 sm:px-3.5"
            aria-label="باز کردن منوی خدمات و گالری"
          >
            <Menu className="h-4 w-4" />
            <span className="hidden sm:inline">منو و اطلاعات</span>
          </button>
        </div>
      </header>

      {/* ACTIVE 3D HOTSPOT COMPACT INFO CARD (only when user taps a 3D landmark/vehicle) */}
      {activeHotspotInfo && !drawerOpen && (
        <section
          aria-live="polite"
          className="animate-card-pop fixed inset-x-3 bottom-[106px] z-20 mx-auto max-w-md rounded-2xl border border-amber-400/40 bg-slate-950/82 p-3.5 text-slate-100 shadow-2xl backdrop-blur-xl sm:bottom-[112px] sm:p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                {activeHotspotInfo.badge}
              </span>
              <h2 className="mt-1 text-sm font-black text-white sm:text-[15px]">
                {activeHotspotInfo.title}
              </h2>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleResetView}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800/90 text-slate-300 hover:text-white"
                title="بازگشت به نمای کلی"
                aria-label="بازگشت به نمای کلی"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveHotspot(null)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800/90 text-slate-300 hover:text-white"
                aria-label="بستن کارت"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <p className="mt-1.5 text-[11px] leading-5 text-slate-300 sm:text-xs">
            {activeHotspotInfo.description}
          </p>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {activeHotspotInfo.highlights.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900/90 px-2 py-0.5 text-[10px] font-semibold text-slate-200 ring-1 ring-slate-700/70"
              >
                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                {item}
              </span>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <a
              href={`tel:${BUSINESS.phoneRaw}`}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-3 py-2 text-xs font-black text-slate-950 shadow-md shadow-amber-500/25 transition hover:bg-amber-300"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>تماس مستقیم</span>
              <span className="tabular-nums" dir="ltr">
                {BUSINESS.phoneDisplay}
              </span>
            </a>
            <button
              type="button"
              onClick={() =>
                openDrawer(activeHotspotInfo.targetTab, activeHotspotInfo.targetGalleryId)
              }
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-100 transition hover:border-amber-400/70"
            >
              {activeHotspotInfo.targetGalleryId ? 'عکس‌های واقعی' : 'مشاهده کامل'}
            </button>
          </div>
        </section>
      )}

      {/* BOTTOM FLOATING DOCK: Control Hint + Smooth Animated Marquee + Quick Call & Navigation */}
      <div className="pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-1.5 px-2.5 sm:px-4">
        {/* Small unobtrusive on-screen hint for orbit controls */}
        {!activeHotspotInfo && !drawerOpen && (
          <div
            className={`pointer-events-none rounded-full border border-white/10 bg-slate-950/48 px-3 py-0.5 text-[10px] font-medium text-slate-200/90 backdrop-blur-sm transition-opacity duration-700 ${
              hasInteracted ? 'opacity-35' : 'opacity-90'
            }`}
          >
            {isTouchDevice
              ? 'کشیدن: چرخش ۳۶۰° • دو انگشت: زوم • لمس نقاط یا خودروها برای جزئیات'
              : 'درگ: چرخش ۳۶۰° • اسکرول: زوم • کلیک روی نقاط برای کاوش • R: نمای کلی'}
          </div>
        )}

        {/* Smooth flowing RTL animated marquee ribbon with SEO keywords & areas */}
        <div
          className="pointer-events-auto w-full max-w-2xl overflow-hidden rounded-full border border-amber-400/20 bg-slate-950/60 py-1 backdrop-blur-md"
          dir="rtl"
          aria-hidden="true"
        >
          <div className="animate-marquee-rtl items-center gap-5 text-[10px] font-bold text-slate-200 sm:text-[11px]">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((txt, i) => (
              <span key={`${txt}-${i}`} className="inline-flex shrink-0 items-center gap-5 whitespace-nowrap">
                <span className={i % 3 === 2 ? 'text-amber-300' : 'text-slate-100'}>{txt}</span>
                <span className="h-1 w-1 rounded-full bg-amber-400/75" />
              </span>
            ))}
          </div>
        </div>

        {/* Ergonomic bottom action pill (thumb-zone on mobile, compact floating bar on desktop) */}
        <div className="pointer-events-auto flex w-full max-w-2xl items-center justify-between gap-1.5 rounded-2xl border border-amber-400/35 bg-slate-950/82 p-1.5 shadow-2xl backdrop-blur-xl sm:gap-2 sm:p-2">
          {/* Primary Click-to-Call CTA Box */}
          <a
            href={`tel:${BUSINESS.phoneRaw}`}
            className="animate-call-pulse flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 via-amber-500 to-orange-500 px-3 py-2.5 text-slate-950 shadow-lg transition hover:brightness-105 active:scale-[0.98] sm:flex-initial sm:px-5"
          >
            <PhoneCall className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
            <div className="flex flex-col leading-tight sm:flex-row sm:items-center sm:gap-2">
              <span className="text-[11px] font-black sm:text-xs">تماس فوری</span>
              <span className="text-xs font-black tracking-tight tabular-nums sm:text-sm" dir="ltr">
                {BUSINESS.phoneDisplay}
              </span>
            </div>
          </a>

          {/* Compact navigation triggers */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => openDrawer('services')}
              className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/85 px-2.5 py-1.5 text-[10px] font-bold text-slate-200 transition hover:border-amber-400/60 hover:text-amber-300 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2.5 sm:text-xs"
            >
              <Truck className="h-3.5 w-3.5 text-amber-400" />
              <span>خدمات</span>
            </button>

            <button
              type="button"
              onClick={() => openDrawer('gallery')}
              className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/85 px-2.5 py-1.5 text-[10px] font-bold text-slate-200 transition hover:border-amber-400/60 hover:text-amber-300 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2.5 sm:text-xs"
            >
              <ImageIcon className="h-3.5 w-3.5 text-amber-400" />
              <span>گالری</span>
            </button>

            <button
              type="button"
              onClick={() => openDrawer('areas')}
              className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/85 px-2.5 py-1.5 text-[10px] font-bold text-slate-200 transition hover:border-amber-400/60 hover:text-amber-300 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2.5 sm:text-xs"
            >
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              <span>محدوده</span>
            </button>

            <button
              type="button"
              onClick={handleCycleCamera}
              className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/85 px-2 py-1.5 text-[10px] font-bold text-slate-200 transition hover:border-sky-400/70 hover:text-sky-300 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2.5 sm:text-xs"
              title={`تغییر زاویه دوربین (فعلی: ${activeCamLabel})`}
            >
              <Camera className="h-3.5 w-3.5 text-sky-400" />
              <span className="max-w-[54px] truncate sm:max-w-none">{activeCamLabel}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Rich SEO-indexed Slide-Up / Slide-Over Drawer (Services, Real Photo Gallery, 16 Areas, Contact & FAQ) */}
      <BusinessDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        highlightGalleryId={highlightGalleryId}
        onChangeTab={(tab, galleryId) => {
          setDrawerTab(tab);
          setHighlightGalleryId(galleryId ?? null);
        }}
        onClose={() => setDrawerOpen(false)}
        onFocusScene={requestCamera}
      />
    </main>
  );
}

export default App;

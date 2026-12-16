import { useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
  Tractor,
  Truck,
  Upload,
  Wrench,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  BUSINESS,
  COVERAGE_AREAS,
  FAQS,
  GALLERY_SLOTS,
  SERVICES,
  type CameraPresetId,
  type DrawerTabId,
  type ServiceItem,
} from '../data/businessData';

const STORAGE_KEY = 'yadak_damavand_custom_gallery_v1';

const SERVICE_ICONS: Record<ServiceItem['icon'], typeof Truck> = {
  truck: Truck,
  wrench: Wrench,
  battery: BatteryCharging,
  crane: Wrench,
  tractor: Tractor,
  shield: ShieldCheck,
};

interface BusinessDrawerProps {
  open: boolean;
  activeTab: DrawerTabId;
  highlightGalleryId: string | null;
  onChangeTab: (tab: DrawerTabId, galleryId?: string) => void;
  onClose: () => void;
  onFocusScene: (preset: CameraPresetId) => void;
}

/** Resize an uploaded photo in-browser so it saves cleanly and swiftly in localStorage */
function compressImageFile(file: File, maxDim = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_error'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('img_error'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ctx_error'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function CallBox({
  title = 'تماس مستقیم و اعزام فوری',
  subtitle = 'کلیک کنید تا مستقیم به شماره‌گیری تلفن برود',
  variant = 'amber',
}: {
  title?: string;
  subtitle?: string;
  variant?: 'amber' | 'dark' | 'emerald';
}) {
  const styles =
    variant === 'amber'
      ? 'bg-gradient-to-l from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/20'
      : variant === 'emerald'
      ? 'bg-gradient-to-l from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/20'
      : 'border border-amber-400/40 bg-slate-900/90 text-slate-50 hover:border-amber-400';

  const pillStyles =
    variant === 'dark'
      ? 'bg-amber-400 text-slate-950'
      : 'bg-slate-950 text-amber-300';

  return (
    <a
      href={`tel:${BUSINESS.phoneRaw}`}
      className={`group flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-transform duration-150 active:scale-[0.985] ${styles}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${pillStyles}`}
        >
          <PhoneCall className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <div className="truncate text-sm font-black">{title}</div>
          <div
            className={`truncate text-[11px] font-medium ${
              variant === 'dark' ? 'text-slate-300' : 'text-slate-900/80'
            }`}
          >
            {subtitle}
          </div>
        </div>
      </div>
      <div className="shrink-0 text-left" dir="ltr">
        <div className="text-base font-black tracking-tight tabular-nums sm:text-lg">
          {BUSINESS.phoneDisplay}
        </div>
        <div
          className={`text-[10px] font-bold ${
            variant === 'dark' ? 'text-amber-400' : 'text-slate-900/75'
          }`}
        >
          شبانه‌روزی 24/7
        </div>
      </div>
    </a>
  );
}

export function BusinessDrawer({
  open,
  activeTab,
  highlightGalleryId,
  onChangeTab,
  onClose,
  onFocusScene,
}: BusinessDrawerProps) {
  const [selectedArea, setSelectedArea] = useState(COVERAGE_AREAS[0]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [manageMode, setManageMode] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; title: string; caption: string } | null>(null);
  const [customPhotos, setCustomPhotos] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const galleryRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (open && activeTab === 'gallery' && highlightGalleryId) {
      const timer = window.setTimeout(() => {
        galleryRefs.current[highlightGalleryId]?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 220);
      return () => window.clearTimeout(timer);
    }
    if (open && scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [open, activeTab, highlightGalleryId]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const savePhotos = (next: Record<string, string>) => {
    setCustomPhotos(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setUploadError(null);
    } catch {
      setUploadError('حافظه مرورگر پر است؛ عکس‌ها در این نشست نمایش داده می‌شوند.');
    }
  };

  const handlePhotoUpload = async (slotId: string, file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      savePhotos({ ...customPhotos, [slotId]: dataUrl });
    } catch {
      setUploadError('بارگذاری این فایل انجام نشد. لطفاً یک تصویر JPG یا PNG انتخاب کنید.');
    }
  };

  const handleResetPhoto = (slotId: string) => {
    const next = { ...customPhotos };
    delete next[slotId];
    savePhotos(next);
  };

  const tabs: { id: DrawerTabId; label: string; icon: typeof Truck }[] = [
    { id: 'services', label: 'خدمات', icon: Truck },
    { id: 'gallery', label: 'گالری واقعی', icon: ImageIcon },
    { id: 'areas', label: 'محدوده', icon: MapPin },
    { id: 'contact', label: 'تماس و سؤالات', icon: PhoneCall },
  ];

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-30 bg-slate-950/55 backdrop-blur-[2px] transition-opacity duration-300 ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Responsive bottom-sheet on mobile, right-anchored slide-over panel on desktop (kept in DOM for SEO indexing) */}
      <aside
        aria-hidden={!open}
        aria-label="اطلاعات خدمات، گالری عکس‌ها، محدوده فعالیت و تماس یدک کش دماوند"
        className={`fixed inset-x-0 bottom-0 z-40 flex max-h-[88dvh] select-text flex-col rounded-t-3xl border-t border-amber-400/30 bg-slate-950/94 text-slate-100 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-out md:inset-y-0 md:right-0 md:left-auto md:max-h-dvh md:w-[480px] md:rounded-none md:rounded-l-3xl md:border-t-0 md:border-l ${
          open ? 'translate-y-0 md:translate-x-0' : 'pointer-events-none translate-y-full md:translate-y-0 md:translate-x-full'
        }`}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-2.5 md:hidden">
          <span className="h-1.5 w-12 rounded-full bg-slate-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2.5 sm:px-5">
          <div>
            <h2 className="text-lg font-black text-white">
              {BUSINESS.name}{' '}
              <span className="text-sm font-bold text-amber-400">• شبانه‌روزی</span>
            </h2>
            <p className="text-[11px] font-medium text-slate-400">
              {BUSINESS.etaSummary} در دماوند، حومه و شرق تهران
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900 text-slate-300 transition hover:border-amber-400 hover:text-white"
            aria-label="بستن پنجره"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <nav className="grid grid-cols-4 gap-1.5 px-4 pb-3 sm:px-5" aria-label="بخش‌های سایت">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-2 text-[11px] font-bold transition sm:flex-row sm:gap-1.5 sm:text-xs ${
                  active
                    ? 'border-amber-400 bg-amber-400/18 text-amber-300'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Scrollable body — all sections remain in DOM using sr-only/hidden vs display for smooth UX */}
        <div ref={scrollRef} className="nice-scroll flex-1 overflow-y-auto px-4 pb-6 sm:px-5">
          {/* TAB 1: SERVICES */}
          <section className={activeTab === 'services' ? 'space-y-4' : 'sr-only'}>
            <CallBox
              title="نیاز به یدک کش فوری دارید؟"
              subtitle="کلیک روی کادر برای تماس مستقیم با یدک کش دماوند"
            />

            <div className="space-y-3">
              {SERVICES.map((svc) => {
                const Icon = SERVICE_ICONS[svc.icon];
                return (
                  <article
                    key={svc.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 transition hover:border-amber-400/40"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="inline-block rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                          {svc.keywordTag}
                        </span>
                        <h3 className="mt-1 text-sm font-black text-white sm:text-[15px]">
                          {svc.title}
                        </h3>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs leading-6 text-slate-300">{svc.description}</p>
                    <ul className="mt-2.5 space-y-1">
                      {svc.features.map((f) => (
                        <li key={f} className="flex items-center gap-1.5 text-[11px] text-slate-300">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      <a
                        href={`tel:${BUSINESS.phoneRaw}`}
                        className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300"
                      >
                        <PhoneCall className="h-3.5 w-3.5" />
                        <span>درخواست فوری</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onChangeTab('gallery', svc.galleryId)}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:border-amber-400/60"
                      >
                        <ImageIcon className="h-3.5 w-3.5 text-amber-400" />
                        <span>عکس‌های بخش</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onFocusScene(svc.cameraPreset);
                        }}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/60 px-3 py-1.5 text-xs font-bold text-slate-300 transition hover:border-amber-400/60 hover:text-white"
                      >
                        <Compass className="h-3.5 w-3.5 text-sky-400" />
                        <span>نمای سه‌بعدی</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <CallBox
              variant="dark"
              title="اعلام دقیق تعرفه پیش از اعزام"
              subtitle={`تماس رایگان و مشاوره فوری — ${BUSINESS.phoneFa}`}
            />
          </section>

          {/* TAB 2: REAL PHOTOS GALLERY */}
          <section className={activeTab === 'gallery' ? 'space-y-4' : 'sr-only'}>
            <div className="rounded-2xl border border-amber-400/25 bg-amber-400/8 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-amber-300">
                    گالری تصاویر واقعی و نمونه کارها
                  </h3>
                  <p className="mt-1 text-[11px] leading-5 text-slate-300">
                    هر بخش با عنوان اختصاصی برای نمایش عکس‌های واقعی ماموریت‌های یدک کش دماوند
                    آماده شده است تا مشتریان با اطمینان کامل تماس بگیرند.
                  </p>
                </div>
                <Camera className="h-5 w-5 shrink-0 text-amber-400" />
              </div>

              <button
                type="button"
                onClick={() => setManageMode((v) => !v)}
                className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  manageMode
                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                    : 'border-amber-400/40 bg-slate-950/70 text-amber-300 hover:bg-slate-900'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {manageMode
                    ? 'پایان حالت جایگزینی عکس‌ها'
                    : 'افزودن / تست عکس‌های واقعی از گالری گوشی'}
                </span>
              </button>
              {uploadError && (
                <p className="mt-2 text-[11px] font-medium text-rose-300">{uploadError}</p>
              )}
            </div>

            <div className="space-y-3.5">
              {GALLERY_SLOTS.map((slot) => {
                const isCustom = Boolean(customPhotos[slot.id]);
                const imgSrc = customPhotos[slot.id] ?? slot.defaultImage;
                const isHighlighted = highlightGalleryId === slot.id;
                return (
                  <article
                    key={slot.id}
                    ref={(el) => {
                      galleryRefs.current[slot.id] = el;
                    }}
                    className={`overflow-hidden rounded-2xl border bg-slate-900/80 transition ${
                      isHighlighted
                        ? 'border-amber-400 ring-2 ring-amber-400/35'
                        : 'border-slate-800'
                    }`}
                  >
                    <div className="group relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
                      <img
                        src={imgSrc}
                        alt={slot.alt}
                        loading="lazy"
                        onClick={() =>
                          setLightbox({ src: imgSrc, title: slot.title, caption: slot.caption })
                        }
                        className="h-full w-full cursor-zoom-in object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-slate-950/80 to-transparent p-2.5">
                        <span className="rounded-lg bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                          بخش {slot.slotNumber} • {slot.shortCategory}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-bold backdrop-blur-md ${
                            isCustom
                              ? 'bg-emerald-500/85 text-slate-950'
                              : 'bg-slate-950/75 text-slate-200'
                          }`}
                        >
                          {isCustom ? 'عکس واقعی شما' : 'نمونه نمایشی'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setLightbox({ src: imgSrc, title: slot.title, caption: slot.caption })
                        }
                        className="absolute bottom-2.5 left-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/75 text-white backdrop-blur-md transition hover:bg-amber-400 hover:text-slate-950"
                        aria-label={`بزرگ‌نمایی ${slot.title}`}
                      >
                        <ZoomIn className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="p-3.5">
                      <h3 className="text-sm font-black text-white">{slot.title}</h3>
                      <p className="mt-1 text-xs leading-5 text-slate-300">{slot.caption}</p>

                      {manageMode && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-amber-400/45 bg-slate-950/70 p-2.5">
                          <p className="w-full text-[11px] text-amber-200">
                            پیشنهاد این کادر: {slot.requestedPhotoHint}
                          </p>
                          <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300">
                            <Upload className="h-3.5 w-3.5" />
                            <span>انتخاب عکس از گالری</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handlePhotoUpload(slot.id, e.target.files?.[0])}
                            />
                          </label>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => handleResetPhoto(slot.id)}
                              className="flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>بازگردانی</span>
                            </button>
                          )}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                        <a
                          href={`tel:${BUSINESS.phoneRaw}`}
                          className="flex items-center gap-1.5 text-xs font-extrabold text-amber-400 hover:text-amber-300"
                        >
                          <PhoneCall className="h-3.5 w-3.5" />
                          <span>تماس برای همین خدمت</span>
                        </a>
                        <span className="text-[11px] font-bold text-slate-400" dir="ltr">
                          {BUSINESS.phoneDisplay}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <CallBox
              title="هماهنگی حمل خودرو یا تجهیزات"
              subtitle="پاسخگویی مستقیم بدون واسطه"
            />
          </section>

          {/* TAB 3: COVERAGE AREAS */}
          <section className={activeTab === 'areas' ? 'space-y-4' : 'sr-only'}>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
              <div className="flex items-center gap-2 text-amber-400">
                <MapPin className="h-4 w-4" />
                <h3 className="text-sm font-black">محدوده فعالیت یدک کش دماوند</h3>
              </div>
              <p className="mt-1.5 text-xs leading-5 text-slate-300">
                روی نام هر منطقه بزنید تا زمان تقریبی رسیدن نزدیک‌ترین امدادخودرو و دکمه تماس سریع
                آن مسیر نمایش داده شود:
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {COVERAGE_AREAS.map((area) => {
                  const isSel = selectedArea.name === area.name;
                  return (
                    <button
                      key={area.name}
                      type="button"
                      onClick={() => setSelectedArea(area)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        isSel
                          ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-md shadow-amber-500/25'
                          : area.featured
                          ? 'border-amber-400/35 bg-slate-800/90 text-slate-100 hover:border-amber-400'
                          : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {area.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Area Dispatch Box */}
            <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-b from-slate-900 to-slate-950 p-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-base font-black text-white">یدک کش {selectedArea.name}</h4>
                <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{selectedArea.eta}</span>
                </span>
              </div>
              <div className="mt-1 text-[11px] font-bold text-amber-400">{selectedArea.corridor}</div>
              <p className="mt-2 text-xs leading-6 text-slate-300">{selectedArea.note}</p>

              <div className="mt-3.5">
                <CallBox
                  title={`اعزام فوری به ${selectedArea.name}`}
                  subtitle={`کلیک کنید تا مستقیم با ${BUSINESS.phoneRaw} تماس گرفته شود`}
                />
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <a
                  href={`https://wa.me/989192052778?text=${encodeURIComponent(
                    `سلام، برای اعزام یدک کش دماوند به محدوده ${selectedArea.name} پیام می‌دهم.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>ارسال لوکیشن واتساپ</span>
                </a>
                <a
                  href={`sms:${BUSINESS.phoneRaw}?body=${encodeURIComponent(
                    `سلام، درخواست یدک کش در محدوده ${selectedArea.name} دارم.`
                  )}`}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/12 px-3 py-2 text-xs font-bold text-sky-300 transition hover:bg-sky-500/20"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>ارسال پیامک فوری</span>
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs leading-6 text-slate-300">
              <strong className="text-amber-300">پوشش کامل حومه:</strong> علاوه بر شهرها و مناطق
              بالا (دماوند، گیلاوند، شرق تهران، آبسرد، جابان، سربندان، آیینه‌ورزان، گدوک، مهرآباد،
              رودهن، بومهن، پردیس، دلیچایی، مشا، آبعلی و فیروزان)، تمامی روستاها، ویلاها، شهرک‌های
              صنعتی، محور فیروزکوه، جاده هراز و مناطق اطراف تحت پوشش شبانه‌روزی{' '}
              <strong>یدک کش دماوند</strong> قرار دارند.
            </div>
          </section>

          {/* TAB 4: CONTACT, SEO ABOUT & FAQ */}
          <section className={activeTab === 'contact' ? 'space-y-4' : 'sr-only'}>
            <CallBox
              title="خط مستقیم امدادخودرو دماوند"
              subtitle="پاسخگویی سریع شبانه‌روزی بدون تعطیلی"
            />
            <CallBox
              variant="emerald"
              title="رزرو حمل تجهیزات کشاورزی و کارخانه‌ای"
              subtitle="هماهنگی تراکتور، لیفتراک، ژنراتور و دستگاه صنعتی"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={BUSINESS.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/12 p-3 text-xs font-extrabold text-emerald-300 transition hover:bg-emerald-500/20"
              >
                <MessageCircle className="h-4 w-4" />
                <span>پیام در واتساپ</span>
              </a>
              <a
                href={BUSINESS.smsUrl}
                className="flex items-center justify-center gap-2 rounded-2xl border border-sky-500/35 bg-sky-500/12 p-3 text-xs font-extrabold text-sky-300 transition hover:bg-sky-500/20"
              >
                <MessageSquare className="h-4 w-4" />
                <span>ارسال پیامک</span>
              </a>
            </div>

            {/* FAQ Accordion */}
            <div className="space-y-2">
              <h3 className="text-sm font-black text-amber-300">سؤالات متداول مشتریان</h3>
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-2 p-3.5 text-right text-xs font-extrabold text-white"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-amber-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-800/80 px-3.5 pt-2.5 pb-3.5 text-xs leading-6 text-slate-300">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Natural SEO About Block */}
            <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-xs leading-6 text-slate-300">
              <h3 className="mb-1.5 text-sm font-black text-white">درباره یدک کش دماوند</h3>
              <p>
                مجموعه <strong>یدک کش دماوند</strong> با سال‌ها تجربه در ارائه خدمات{' '}
                <strong>امدادخودرو دماوند</strong>، <strong>جرثقیل دماوند</strong>،{' '}
                <strong>باطری دماوند</strong>، <strong>امداد سیار</strong> و{' '}
                <strong>حمل تجهیزات کشاورزی و کارخانه‌ای در دماوند</strong>، به صورت ۲۴ ساعته آماده
                کمک به رانندگان، باغداران و واحدهای صنعتی است. ناوگان ما شامل خودروبر کفی هیدرولیک،
                نیسان جرثقیل و چرخگیر بدون آسیب بوده و در تمام مسیرهای دماوند، گیلاوند، آبسرد،
                جابان، سربندان، آیینه‌ورزان، گدوک، مهرآباد، رودهن، بومهن، پردیس، دلیچایی، مشا،
                آبعلی، فیروزان و شرق تهران با شماره{' '}
                <a
                  href={`tel:${BUSINESS.phoneRaw}`}
                  className="font-black text-amber-400 underline underline-offset-2"
                  dir="ltr"
                >
                  {BUSINESS.phoneRaw}
                </a>{' '}
                در دسترس شماست.
              </p>
            </article>
          </section>
        </div>
      </aside>

      {/* Fullscreen Lightbox for Gallery Photos */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-card-pop relative w-full max-w-2xl overflow-hidden rounded-3xl border border-amber-400/35 bg-slate-900 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute top-3 left-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/80 text-white hover:bg-amber-400 hover:text-slate-950"
              aria-label="بستن تصویر"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightbox.src}
              alt={lightbox.title}
              className="max-h-[70dvh] w-full bg-slate-950 object-contain"
            />
            <div className="p-4">
              <h4 className="text-sm font-black text-white">{lightbox.title}</h4>
              <p className="mt-1 text-xs leading-5 text-slate-300">{lightbox.caption}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

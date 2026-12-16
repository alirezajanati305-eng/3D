import { useEffect, useRef } from 'react';
import { DamavandScene, type HotspotId } from '../scene/DamavandScene';
import { HOTSPOTS, type CameraPresetId } from '../data/businessData';
import { BatteryCharging, MapPin, Megaphone, Truck, Wrench } from 'lucide-react';

interface SceneCanvasProps {
  isNight: boolean;
  isPlaying: boolean;
  cameraRequest: { preset: CameraPresetId; seq: number };
  activeHotspot: HotspotId | null;
  showPins: boolean;
  onSelectHotspot: (id: HotspotId) => void;
  onUserInteract: () => void;
}

const PIN_ICONS: Record<HotspotId, typeof Truck> = {
  truck: Truck,
  billboard: Megaphone,
  crane: Wrench,
  battery: BatteryCharging,
  coverage: MapPin,
};

export function SceneCanvas({
  isNight,
  isPlaying,
  cameraRequest,
  activeHotspot,
  showPins,
  onSelectHotspot,
  onUserInteract,
}: SceneCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<DamavandScene | null>(null);
  const pinRefs = useRef<Partial<Record<HotspotId, HTMLButtonElement | null>>>({});

  const selectCbRef = useRef(onSelectHotspot);
  const interactCbRef = useRef(onUserInteract);
  selectCbRef.current = onSelectHotspot;
  interactCbRef.current = onUserInteract;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const controller = new DamavandScene(host, {
      onSelectHotspot: (id) => selectCbRef.current(id),
      onUserInteract: () => interactCbRef.current(),
    });
    sceneRef.current = controller;

    for (const h of HOTSPOTS) {
      controller.registerHotspotElement(h.id, pinRefs.current[h.id] ?? null);
    }

    return () => {
      controller.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setNightMode(isNight);
  }, [isNight]);

  useEffect(() => {
    sceneRef.current?.setPlaying(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    if (cameraRequest.seq === 0) return;
    sceneRef.current?.focusPreset(cameraRequest.preset);
  }, [cameraRequest]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        ref={hostRef}
        className="scene-canvas-host h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="صحنه سه‌بعدی تعاملی جاده دماوند، یدک کش کفی، جرثقیل، باطری و بیلبورد زنده"
      />

      {/* Lightweight projected 3D interactive hotspot pins */}
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-300 ${
          showPins ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
      >
        {HOTSPOTS.map((h) => {
          const Icon = PIN_ICONS[h.id];
          const isActive = activeHotspot === h.id;
          return (
            <button
              key={h.id}
              ref={(el) => {
                pinRefs.current[h.id] = el;
                sceneRef.current?.registerHotspotElement(h.id, el);
              }}
              type="button"
              onClick={() => onSelectHotspot(h.id)}
              style={{ opacity: 0, willChange: 'transform, opacity' }}
              className={`group pointer-events-auto absolute top-0 left-0 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-lg backdrop-blur-md transition-[background-color,border-color,color,box-shadow] duration-200 sm:text-xs ${
                isActive
                  ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-amber-500/40'
                  : 'border-amber-400/45 bg-slate-950/68 text-slate-50 hover:border-amber-300 hover:bg-slate-900/90'
              }`}
              aria-label={h.label}
            >
              <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
                {!isActive && (
                  <span className="animate-pin-ring absolute inset-0 rounded-full bg-amber-400/60" />
                )}
                <Icon className={`relative h-3.5 w-3.5 ${isActive ? 'text-slate-950' : 'text-amber-400'}`} />
              </span>
              <span className="whitespace-nowrap">{h.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

import { Compass, Globe2, Moon, Mountain, Navigation, Plane, Sun, TrainFront } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { MapLayerKey } from '../types/game';

const LAYER_BUTTONS: {
  key: MapLayerKey;
  label: string;
  icon: typeof Navigation;
  activeClass: string;
}[] = [
  {
    key: 'highways',
    label: 'الطرق',
    icon: Navigation,
    activeClass: 'bg-[#059669] text-white ring-1 ring-[#34D399]/60',
  },
  {
    key: 'railways',
    label: 'القطارات',
    icon: TrainFront,
    activeClass: 'bg-[#0284C7] text-white ring-1 ring-[#38BDF8]/60',
  },
  {
    key: 'airports',
    label: 'المطارات',
    icon: Plane,
    activeClass: 'bg-[#D4AF37] text-[#0B1014] ring-1 ring-[#FDE68A]/70',
  },
  {
    key: 'neighbors',
    label: 'الجوار',
    icon: Globe2,
    activeClass: 'bg-amber-600 text-white ring-1 ring-amber-300/60',
  },
  {
    key: 'terrain3d',
    label: '3D جبال',
    icon: Mountain,
    activeClass: 'bg-emerald-700 text-white ring-1 ring-emerald-300/60',
  },
];

export function ThumbLayerDock() {
  const layers = useGameStore((s) => s.layers);
  const mapTheme = useGameStore((s) => s.mapTheme);
  const sheetDetent = useGameStore((s) => s.sheetDetent);
  const toggleLayer = useGameStore((s) => s.toggleLayer);
  const toggleMapTheme = useGameStore((s) => s.toggleMapTheme);
  const flyToLocation = useGameStore((s) => s.flyToLocation);
  const selectEntity = useGameStore((s) => s.selectEntity);

  // Hide dock only when full-screen sheet is open; shift gracefully above top-right when half sheet is open
  if (sheetDetent === 'full') return null;

  const positionClass =
    sheetDetent === 'half'
      ? 'top-[104px] right-2.5 flex-col'
      : 'bottom-24 right-2.5 flex-col';

  return (
    <aside
      id="thumb-layer-dock"
      aria-label="منصة طبقات ومظهر الخريطة"
      className={`pointer-events-auto absolute z-20 flex gap-1.5 transition-all duration-300 ${positionClass}`}
    >
      {/* Instant Day Sand / Night Slate Map Theme Switcher */}
      <button
        id="btn-toggle-map-theme"
        type="button"
        onClick={toggleMapTheme}
        className="flex h-11 w-11 flex-col items-center justify-center rounded-2xl border border-white/20 bg-[#0B1014]/90 text-[#FDE68A] shadow-lg backdrop-blur-lg transition active:scale-95"
        title={mapTheme === 'day_sand' ? 'التبديل للوضع الليلي' : 'التبديل للوضع النهاري الواضح'}
      >
        {mapTheme === 'day_sand' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        <span className="mt-0.5 text-[8px] font-bold leading-none text-white">
          {mapTheme === 'day_sand' ? 'ليلي' : 'نهاري'}
        </span>
      </button>

      {LAYER_BUTTONS.map((btn) => {
        const Icon = btn.icon;
        const isActive = layers[btn.key];
        return (
          <button
            key={btn.key}
            id={`layer-toggle-${btn.key}`}
            type="button"
            onClick={() => toggleLayer(btn.key)}
            className={`flex h-11 w-11 flex-col items-center justify-center rounded-2xl border transition active:scale-95 ${
              isActive
                ? `${btn.activeClass} border-transparent shadow-[0_6px_18px_rgba(0,0,0,0.35)]`
                : 'border-white/15 bg-[#0B1014]/88 text-slate-300 backdrop-blur-lg hover:text-white'
            }`}
            title={btn.label}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="mt-0.5 text-[8.5px] font-bold leading-none">{btn.label}</span>
          </button>
        );
      })}

      {/* Reset Kingdom Overview Camera */}
      <button
        id="btn-reset-camera"
        type="button"
        onClick={() => {
          selectEntity(null);
          flyToLocation(44.2, 24.2, 4.65, layers.terrain3d ? 50 : 12);
        }}
        className="flex h-11 w-11 flex-col items-center justify-center rounded-2xl border border-white/15 bg-[#0B1014]/88 text-slate-200 backdrop-blur-lg transition hover:text-white active:scale-95"
        title="عرض المملكة الكامل"
      >
        <Compass className="h-3.5 w-3.5 text-[#D4AF37]" />
        <span className="mt-0.5 text-[8.5px] font-semibold leading-none">المملكة</span>
      </button>
    </aside>
  );
}

import { Compass, Globe2, Mountain, Navigation, Plane, TrainFront } from 'lucide-react';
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
    activeClass: 'bg-[#00875A] text-white ring-1 ring-[#10B981]/50',
  },
  {
    key: 'railways',
    label: 'القطارات',
    icon: TrainFront,
    activeClass: 'bg-[#00C2D1] text-[#051318] ring-1 ring-[#00C2D1]/60',
  },
  {
    key: 'airports',
    label: 'المطارات',
    icon: Plane,
    activeClass: 'bg-[#D4AF37] text-[#0B1014] ring-1 ring-[#D4AF37]/60',
  },
  {
    key: 'neighbors',
    label: 'الجوار',
    icon: Globe2,
    activeClass: 'bg-amber-600 text-white ring-1 ring-amber-400/50',
  },
  {
    key: 'terrain3d',
    label: '3D جبال',
    icon: Mountain,
    activeClass: 'bg-emerald-700 text-white ring-1 ring-emerald-400/50',
  },
];

export function ThumbLayerDock() {
  const layers = useGameStore((s) => s.layers);
  const toggleLayer = useGameStore((s) => s.toggleLayer);
  const flyToLocation = useGameStore((s) => s.flyToLocation);
  const selectEntity = useGameStore((s) => s.selectEntity);

  return (
    <aside
      id="thumb-layer-dock"
      aria-label="منصة طبقات الخريطة"
      className="pointer-events-auto absolute right-2.5 bottom-24 z-20 flex flex-col gap-2"
    >
      {LAYER_BUTTONS.map((btn) => {
        const Icon = btn.icon;
        const isActive = layers[btn.key];
        return (
          <button
            key={btn.key}
            id={`layer-toggle-${btn.key}`}
            type="button"
            onClick={() => toggleLayer(btn.key)}
            className={`flex h-12 w-12 flex-col items-center justify-center rounded-2xl border transition active:scale-95 ${
              isActive
                ? `${btn.activeClass} border-transparent shadow-[0_6px_18px_rgba(0,0,0,0.45)]`
                : 'border-white/10 bg-[#0B1014]/85 text-slate-400 backdrop-blur-lg hover:text-white'
            }`}
            title={btn.label}
          >
            <Icon className="h-4 w-4" />
            <span className="mt-0.5 text-[9px] font-semibold leading-none">{btn.label}</span>
          </button>
        );
      })}

      {/* Reset Kingdom Overview Camera (48x48px target) */}
      <button
        id="btn-reset-camera"
        type="button"
        onClick={() => {
          selectEntity(null);
          flyToLocation(44.2, 24.1, 4.55, layers.terrain3d ? 52 : 18);
        }}
        className="flex h-12 w-12 flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0B1014]/85 text-slate-300 backdrop-blur-lg transition hover:text-white active:scale-95"
        title="عرض المملكة الكامل"
      >
        <Compass className="h-4 w-4 text-[#D4AF37]" />
        <span className="mt-0.5 text-[9px] font-medium leading-none">المملكة</span>
      </button>
    </aside>
  );
}

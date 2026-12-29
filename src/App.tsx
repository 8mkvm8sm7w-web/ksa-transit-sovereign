import { useCallback, useEffect, useRef, useState } from 'react';
import { SovereignMap } from './components/SovereignMap';
import { TopHud } from './components/TopHud';
import { ThumbLayerDock } from './components/ThumbLayerDock';
import { BottomCommandSheet } from './components/BottomCommandSheet';
import { OnboardingModal } from './components/OnboardingModal';
import { useGameStore } from './store/useGameStore';

export function App() {
  const simSpeed = useGameStore((s) => s.simSpeed);
  const onboardingCompleted = useGameStore((s) => s.onboardingCompleted);
  const tickMonth = useGameStore((s) => s.tickMonth);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const workerRef = useRef<Worker | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  // Dedicated Web Worker simulation clock decoupled from UI thread
  useEffect(() => {
    const worker = new Worker(new URL('./engine/simTicker.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    worker.onmessage = (e: MessageEvent<{ type: string }>) => {
      if (e.data?.type === 'TICK') {
        tickMonth();
      }
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, [tickMonth]);

  useEffect(() => {
    if (!workerRef.current) return;
    workerRef.current.postMessage({ speed: onboardingCompleted ? simSpeed : 0 });
  }, [simSpeed, onboardingCompleted]);

  return (
    <div className="flex h-[100dvh] w-full items-center justify-center bg-[#05080B] sm:py-3">
      {/* Strict Mobile-Only 9:16 Portrait Viewport (Full 100dvh on mobile, max-w-[430px] framed on desktop) */}
      <main
        id="mobile-portrait-shell"
        className="relative h-full w-full max-w-[430px] overflow-hidden bg-[#0B1014] sm:h-[min(96dvh,915px)] sm:rounded-[38px] sm:border-[5px] sm:border-[#1B2632] sm:shadow-[0_25px_90px_rgba(0,0,0,0.9)]"
      >
        {/* Top Glass HUD */}
        <TopHud onToast={showToast} />

        {/* Interactive 3D MapLibre GL JS Layer (+82% screen area) */}
        <SovereignMap />

        {/* Quick Hotspot Pills above Bottom Sheet for instant thumb jump */}
        <QuickHotspotStrip />

        {/* Right-Thumb Layer Dock (48x48px circular buttons) */}
        <ThumbLayerDock />

        {/* 3-Detent Draggable Bottom Sheet */}
        <BottomCommandSheet onToast={showToast} />

        {/* Interactive Onboarding First Strategic Choice */}
        <OnboardingModal onToast={showToast} />

        {/* Tactile Executive Toast Feedback */}
        {toastMessage && (
          <div
            role="status"
            className="pointer-events-none absolute inset-x-4 top-28 z-40 rounded-2xl border border-[#00875A]/50 bg-[#0B1014]/95 px-3.5 py-2.5 text-center text-xs font-semibold text-emerald-100 shadow-2xl backdrop-blur-xl"
          >
            {toastMessage}
          </div>
        )}
      </main>
    </div>
  );
}

function QuickHotspotStrip() {
  const selectEntity = useGameStore((s) => s.selectEntity);
  const sheetDetent = useGameStore((s) => s.sheetDetent);
  const medUtil = useGameStore((s) => s.airports['MED']?.utilizationPct ?? 137);
  const jedUtil = useGameStore((s) => s.airports['JED']?.utilizationPct ?? 107);
  const ruhVc = useGameStore((s) => s.highways['urb-ruh']?.vcRatio ?? 1.28);

  if (sheetDetent !== 'collapsed') return null;

  return (
    <div className="pointer-events-auto absolute bottom-[78px] left-2.5 right-16 z-20 flex gap-1.5 overflow-x-auto pb-1">
      <button
        id="hotspot-med"
        type="button"
        onClick={() =>
          selectEntity({ type: 'airport', id: 'MED' }, { lng: 39.7051, lat: 24.5534, zoom: 7.5 })
        }
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#E53935]/45 bg-[#0B1014]/90 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md"
      >
        <span className="h-2 w-2 rounded-full bg-[#E53935]" />
        مطار المدينة <span className="text-[#E53935] tabular-nums">{medUtil}%</span>
      </button>

      <button
        id="hotspot-ruh"
        type="button"
        onClick={() =>
          selectEntity({ type: 'highway', id: 'urb-ruh' }, { lng: 46.716, lat: 24.6877, zoom: 8.4 })
        }
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#0B1014]/90 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md"
      >
        <span className="h-2 w-2 rounded-full bg-[#D4AF37]" />
        دائريات الرياض <span className="text-[#D4AF37] tabular-nums">V/C {ruhVc.toFixed(2)}</span>
      </button>

      <button
        id="hotspot-jed"
        type="button"
        onClick={() =>
          selectEntity({ type: 'airport', id: 'JED' }, { lng: 39.1565, lat: 21.6796, zoom: 7.5 })
        }
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-[#0B1014]/90 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md"
      >
        مطار جدة <span className="text-[#D4AF37] tabular-nums">{jedUtil}%</span>
      </button>

      <button
        id="hotspot-shaar"
        type="button"
        onClick={() =>
          selectEntity(
            { type: 'highway', id: 'esc-dhila' },
            { lng: 42.385, lat: 17.945, zoom: 8.6, pitch: 52 }
          )
        }
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/35 bg-[#0B1014]/90 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md"
      >
        عقبة ضلع وعسير
      </button>
    </div>
  );
}

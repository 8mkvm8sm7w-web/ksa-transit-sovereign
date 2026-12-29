import { AlertTriangle, Pause, ShieldAlert, TrendingUp, Users, Wallet } from 'lucide-react';
import { formatArabicDate, getSeasonContext } from '../engine/simulationEngine';
import { useGameStore } from '../store/useGameStore';
import type { SimSpeed } from '../types/game';

interface TopHudProps {
  onToast: (msg: string) => void;
}

const SPEEDS: { value: SimSpeed; label: string }[] = [
  { value: 0, label: '⏸' },
  { value: 1, label: '1×' },
  { value: 2, label: '2×' },
  { value: 5, label: '5×' },
];

export function TopHud({ onToast }: TopHudProps) {
  const year = useGameStore((s) => s.year);
  const monthIndex = useGameStore((s) => s.monthIndex);
  const simSpeed = useGameStore((s) => s.simSpeed);
  const budget = useGameStore((s) => s.budgetBillionSAR);
  const monthlyNet = useGameStore((s) => s.lastMonthlyNetBillionSAR);
  const satisfaction = useGameStore((s) => s.satisfactionPct);
  const roadQualityRank = useGameStore((s) => s.kpis.roadQualityRank);
  const activeCrisis = useGameStore((s) => s.activeCrisis);
  const constructionsCount = useGameStore((s) => s.constructions.length);

  const setSimSpeed = useGameStore((s) => s.setSimSpeed);
  const mitigateActiveCrisis = useGameStore((s) => s.mitigateActiveCrisis);

  const season = getSeasonContext(year, monthIndex);

  const seasonColorClass =
    season.badgeColor === 'gold'
      ? 'text-[#D4AF37] bg-[#D4AF37]/12'
      : season.badgeColor === 'cyan'
        ? 'text-[#00C2D1] bg-[#00C2D1]/12'
        : 'text-[#10B981] bg-[#00875A]/15';

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-col gap-1.5 px-2.5 pt-[max(0.5rem,env(safe-area-inset-top))]">
      {/* Primary 56px Executive Glass Bar */}
      <div
        id="sovereign-top-hud"
        className="pointer-events-auto flex h-14 items-center justify-between rounded-2xl border border-white/10 bg-[#0B1014]/88 px-3 shadow-[0_10px_30px_rgba(0,0,0,0.55)] backdrop-blur-xl"
      >
        {/* Right side (RTL start): 3 Core Sovereign Metrics */}
        <div className="flex items-center gap-3">
          {/* Sovereign Balance */}
          <div className="flex flex-col">
            <span className="flex items-center gap-1 text-[10px] text-slate-400">
              <Wallet className="h-3 w-3 text-[#00875A]" />
              الرصيد السيادي
            </span>
            <div className="flex items-baseline gap-1 tabular-nums">
              <span className="text-[13px] font-bold text-white">{budget.toFixed(1)}</span>
              <span className="text-[10px] text-slate-400">مليار ﷼</span>
            </div>
          </div>

          <div className="h-7 w-px bg-white/10" />

          {/* Public & Pilgrim Satisfaction */}
          <div className="flex flex-col">
            <span className="flex items-center gap-1 text-[10px] text-slate-400">
              <Users className="h-3 w-3 text-[#D4AF37]" />
              الرضا
            </span>
            <span
              className={`text-[13px] font-bold tabular-nums ${
                satisfaction >= 75
                  ? 'text-[#10B981]'
                  : satisfaction >= 55
                    ? 'text-[#D4AF37]'
                    : 'text-[#E53935]'
              }`}
            >
              {satisfaction}%
            </span>
          </div>

          <div className="h-7 w-px bg-white/10" />

          {/* Global Road Quality Rank */}
          <div className="flex flex-col">
            <span className="flex items-center gap-1 text-[10px] text-slate-400">
              <TrendingUp className="h-3 w-3 text-[#00C2D1]" />
              جودة الطرق
            </span>
            <span className="text-[13px] font-bold text-white tabular-nums">
              #{roadQualityRank}
              <span className="mr-0.5 text-[9px] font-normal text-slate-400">عالمياً</span>
            </span>
          </div>
        </div>

        {/* Left side (RTL end): Speed Controls */}
        <div className="flex items-center gap-0.5 rounded-xl bg-white/[0.04] p-1">
          {SPEEDS.map((sp) => {
            const active = simSpeed === sp.value;
            return (
              <button
                key={sp.value}
                id={`sim-speed-${sp.value}`}
                type="button"
                onClick={() => setSimSpeed(sp.value)}
                className={`flex h-7 min-w-[27px] items-center justify-center rounded-lg px-1.5 text-[11px] font-semibold tabular-nums transition ${
                  active
                    ? sp.value === 0
                      ? 'bg-[#E53935] text-white'
                      : 'bg-[#00875A] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
                aria-label={`سرعة المحاكاة ${sp.label}`}
              >
                {sp.value === 0 ? <Pause className="h-3 w-3" /> : sp.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Sub-strip: Calendar, Hijri/Gregorian Season, Net Monthly Cashflow & Active Mega-Projects */}
      <div className="pointer-events-auto flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#0B1014]/80 px-2.5 py-1 text-[11px] backdrop-blur-md">
        <div className="flex items-center gap-2 overflow-hidden">
          <span className="font-semibold text-white tabular-nums">
            {formatArabicDate(year, monthIndex)}
          </span>
          <span className={`truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium ${seasonColorClass}`}>
            {season.name}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2 tabular-nums">
          <span className="text-[10px] text-slate-400">
            مشاريع: <strong className="text-[#D4AF37]">{constructionsCount}</strong>
          </span>
          <span
            className={`text-[10px] font-semibold ${
              monthlyNet >= 0 ? 'text-[#10B981]' : 'text-[#E53935]'
            }`}
          >
            {monthlyNet >= 0 ? `+${monthlyNet.toFixed(2)}` : monthlyNet.toFixed(2)} مليار/شهر
          </span>
        </div>
      </div>

      {/* Dynamic Crisis or Maritime Boom Alert Banner */}
      {activeCrisis && (
        <div
          role="alert"
          className={`pointer-events-auto flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs backdrop-blur-xl ${
            activeCrisis.severity === 'opportunity'
              ? 'border-[#D4AF37]/40 bg-[#1A160B]/92 text-[#FDE68A]'
              : activeCrisis.mitigated
                ? 'border-[#00875A]/40 bg-[#0A1D16]/90 text-emerald-200'
                : 'border-[#E53935]/50 bg-[#220C0E]/92 text-red-100'
          }`}
        >
          <div className="flex items-start gap-2">
            {activeCrisis.severity === 'opportunity' ? (
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E53935]" />
            )}
            <div>
              <div className="font-bold leading-tight">{activeCrisis.title}</div>
              <div className="mt-0.5 text-[10px] opacity-85">{activeCrisis.description}</div>
            </div>
          </div>

          {!activeCrisis.mitigated && activeCrisis.severity !== 'opportunity' && (
            <button
              id="btn-mitigate-crisis"
              type="button"
              onClick={() => {
                const res = mitigateActiveCrisis();
                onToast(res.message);
              }}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-[#E53935] px-2.5 py-1.5 text-[10px] font-bold text-white shadow transition active:scale-95"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              تدخل (0.55B)
            </button>
          )}
        </div>
      )}
    </header>
  );
}

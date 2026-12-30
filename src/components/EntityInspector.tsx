import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Hammer,
  Navigation,
  Plane,
  ShieldCheck,
  TrainFront,
  Wrench,
  X,
} from 'lucide-react';
import airportsData from '../data/airports.json';
import highwaysData from '../data/highways.json';
import railwaysData from '../data/railways.json';
import crossBorderData from '../data/crossBorder.json';
import contractorsData from '../data/contractors.json';
import { useGameStore } from '../store/useGameStore';
import type { AirportUpgradeMode } from '../types/game';

interface EntityInspectorProps {
  onToast: (msg: string) => void;
}

export function EntityInspector({ onToast }: EntityInspectorProps) {
  const selected = useGameStore((s) => s.selectedEntity);
  const airports = useGameStore((s) => s.airports);
  const highways = useGameStore((s) => s.highways);
  const railways = useGameStore((s) => s.railways);
  const crossBorder = useGameStore((s) => s.crossBorder);
  const constructions = useGameStore((s) => s.constructions);
  const selectedFinancingId = useGameStore((s) => s.selectedFinancingId);
  const selectedEpcId = useGameStore((s) => s.selectedEpcId);

  const selectEntity = useGameStore((s) => s.selectEntity);
  const startAirportExpansion = useGameStore((s) => s.startAirportExpansion);
  const toggleAirportDiversion = useGameStore((s) => s.toggleAirportDiversion);
  const applyHighwayShcUpgrade = useGameStore((s) => s.applyHighwayShcUpgrade);
  const repairHighwayAsphalt = useGameStore((s) => s.repairHighwayAsphalt);
  const startRailwayProject = useGameStore((s) => s.startRailwayProject);
  const advanceCrossBorderDiplomacy = useGameStore((s) => s.advanceCrossBorderDiplomacy);
  const startCrossBorderProject = useGameStore((s) => s.startCrossBorderProject);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const setSheetDetent = useGameStore((s) => s.setSheetDetent);

  const [airportMode, setAirportMode] = useState<AirportUpgradeMode>('phased');
  const [enableDiversion, setEnableDiversion] = useState<boolean>(true);

  if (!selected) return null;

  const finModel = contractorsData.financingModels.find((f) => f.id === selectedFinancingId);
  const epcModel = contractorsData.epcConsortia.find((e) => e.id === selectedEpcId);

  // 1. AIRPORT INSPECTOR (Phased vs Full Closure + Multimodal Diversion)
  if (selected.type === 'airport') {
    const def = airportsData.airports.find((a) => a.iata === selected.id);
    const rt = airports[selected.id];
    if (!def || !rt) return null;

    const activeCon = constructions.find((c) => c.targetType === 'airport' && c.targetId === def.iata);
    const baseCost = def.expansion?.baseCostBillionSAR ?? 1.8;
    const estTotalCost = Number(
      (baseCost * (airportMode === 'phased' ? 1.6 : 1.0) * (epcModel?.costMultiplier ?? 1)).toFixed(2)
    );
    const estUpfront = Number((estTotalCost * (finModel?.upfrontShare ?? 1)).toFixed(2));

    return (
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-[#D4AF37]/15 px-2 py-0.5 text-xs font-bold text-[#D4AF37] tabular-nums">
                {def.iata} / {def.icao}
              </span>
              <span className="text-[11px] text-slate-400">{def.categoryLabel} • {def.region}</span>
            </div>
            <h2 className="mt-1 text-base font-bold text-white">{def.name}</h2>
          </div>
          <button
            type="button"
            onClick={() => selectEntity(null)}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/5 text-slate-400 hover:text-white"
            aria-label="إغلاق البطاقة"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-3 gap-2 tabular-nums">
          <div className="rounded-xl bg-[#15202B] p-2.5">
            <div className="text-[10px] text-slate-400">
              {rt.underConstruction ? 'الإشغال المؤقت (45% مفتوح)' : 'نسبة الإشغال'}
            </div>
            <div
              className={`mt-0.5 text-sm font-bold ${
                rt.utilizationPct >= 105
                  ? 'text-[#E53935]'
                  : rt.utilizationPct >= 90
                    ? 'text-[#D4AF37]'
                    : 'text-[#10B981]'
              }`}
            >
              {rt.underConstruction && rt.upgradeMode === 'full_closure' ? 'مغلق للبناء' : `${rt.utilizationPct}%`}
            </div>
          </div>
          <div className="rounded-xl bg-[#15202B] p-2.5">
            <div className="text-[10px] text-slate-400">الطلب / السعة المتاحة</div>
            <div dir="ltr" className="mt-0.5 text-right text-xs font-bold text-white">
              {rt.currentDemandM}M / {rt.effectiveCapacityM}M
            </div>
          </div>
          <div className="rounded-xl bg-[#15202B] p-2.5">
            <div className="text-[10px] text-slate-400">المدارج</div>
            <div className="mt-0.5 text-xs font-bold text-white">
              {def.runways.length} مدارج ({def.runways[0]}م)
            </div>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-300">{def.notes}</p>

        {activeCon ? (
          <div className="rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-3">
            <div className="flex items-center justify-between text-xs font-bold text-[#D4AF37]">
              <span className="flex items-center gap-1.5">
                <Hammer className="h-3.5 w-3.5" />
                {activeCon.title}
              </span>
              <span className="tabular-nums">متبقي {activeCon.remainingMonths} شهر</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/40">
              <div
                className="h-full bg-[#D4AF37] transition-all"
                style={{
                  width: `${Math.round(((activeCon.totalMonths - activeCon.remainingMonths) / activeCon.totalMonths) * 100)}%`,
                }}
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11px]">
              <span className="text-slate-300">
                الركاب المزاحون غير المحولين: <strong className="text-white tabular-nums">{rt.displacedDailyPax.toLocaleString()} /يوم</strong>
              </span>
              <button
                type="button"
                onClick={() => toggleAirportDiversion(def.iata)}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition ${
                  rt.diversionEnabled ? 'bg-[#00875A] text-white' : 'bg-white/10 text-slate-300'
                }`}
              >
                {rt.diversionEnabled ? 'التحويل البديل مفعل ✓' : 'تفعيل التحويل البديل'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#111921] p-3">
            <div className="text-xs font-bold text-white">
              {def.expansion ? def.expansion.title : `توسعة الطاقة الاستيعابية لـ ${def.name}`}
            </div>
            {def.expansion && (
              <div className="text-[11px] text-slate-400">{def.expansion.specs}</div>
            )}

            {/* Phased vs Full Closure Dilemma */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAirportMode('phased')}
                className={`rounded-xl border p-2 text-right transition ${
                  airportMode === 'phased'
                    ? 'border-[#00875A] bg-[#00875A]/15 text-white'
                    : 'border-white/10 bg-[#15202B] text-slate-400'
                }`}
              >
                <div className="text-[11px] font-bold">تطوير مرحلي (45% مفتوح)</div>
                <div className="mt-0.5 text-[10px] opacity-85">تكلفة +60% • زمن مضاعف • يحمي الحركة</div>
              </button>

              <button
                type="button"
                onClick={() => setAirportMode('full_closure')}
                className={`rounded-xl border p-2 text-right transition ${
                  airportMode === 'full_closure'
                    ? 'border-[#E53935] bg-[#E53935]/15 text-white'
                    : 'border-white/10 bg-[#15202B] text-slate-400'
                }`}
              >
                <div className="text-[11px] font-bold">إغلاق كلي (أسرع وأرخص)</div>
                <div className="mt-0.5 text-[10px] opacity-85">
                  يزيح {def.dailyPassengers.toLocaleString()} مسافر/يوم
                </div>
              </button>
            </div>

            {/* Multimodal Diversion Switch */}
            <label className="flex cursor-pointer items-center justify-between rounded-lg bg-white/[0.04] px-2.5 py-2 text-[11px]">
              <span className="flex items-center gap-1.5 text-slate-200">
                <ArrowLeftRight className="h-3.5 w-3.5 text-[#00C2D1]" />
                تحويل متعدد الوسائط ({def.diversionTargets.join('، ')} {def.railLinked ? '+ القطار' : ''})
              </span>
              <input
                type="checkbox"
                checked={enableDiversion}
                onChange={(e) => setEnableDiversion(e.target.checked)}
                className="h-4 w-4 accent-[#00875A]"
              />
            </label>

            <div className="flex items-center justify-between pt-1">
              <div className="text-[11px] text-slate-400 tabular-nums">
                دفعة أولى ({finModel?.id === 'fin-ppp-bto' ? 'PPP 28%' : 'سيادي 100%'}):{' '}
                <strong className="text-[#D4AF37]">{estUpfront} مليار ﷼</strong>
              </div>
              <button
                id={`btn-expand-airport-${def.iata}`}
                type="button"
                onClick={() => {
                  const res = startAirportExpansion(def.iata, airportMode, enableDiversion);
                  onToast(res.message);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-[#00875A] px-3.5 py-2 text-xs font-bold text-white shadow transition active:scale-95"
              >
                <Plane className="h-3.5 w-3.5" />
                ترسية التوسعة
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. HIGHWAY / MOUNTAIN ESCARPMENT INSPECTOR (BPR + Spillover + SHC Upgrades)
  if (selected.type === 'highway') {
    const def = highwaysData.highways.find((h) => h.id === selected.id);
    const rt = highways[selected.id];
    if (!def || !rt) return null;

    return (
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-[#00875A]/60 bg-[#00875A]/15 px-2 py-0.5 text-xs font-bold text-emerald-300 tabular-nums">
                طريق {def.routeNumber} • {def.mashreqCode}
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">{def.lengthKm} كم</span>
            </div>
            <h2 className="mt-1 text-base font-bold text-white">{def.name}</h2>
          </div>
          <button
            type="button"
            onClick={() => selectEntity(null)}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live BPR Metrics */}
        <div className="grid grid-cols-3 gap-2 tabular-nums">
          <div className="rounded-xl bg-[#15202B] p-2.5">
            <div className="text-[10px] text-slate-400">نسبة الحجم/السعة V/C</div>
            <div
              className={`mt-0.5 text-sm font-bold ${
                rt.vcRatio >= 1.0 ? 'text-[#E53935]' : rt.vcRatio >= 0.8 ? 'text-[#D4AF37]' : 'text-[#10B981]'
              }`}
            >
              {rt.vcRatio.toFixed(2)}
            </div>
          </div>
          <div className="rounded-xl bg-[#15202B] p-2.5">
            <div className="text-[10px] text-slate-400">السرعة الفعلية (BPR)</div>
            <div className="mt-0.5 text-sm font-bold text-white">
              {rt.actualSpeedKmh} <span className="text-[10px] font-normal text-slate-400">كم/س</span>
            </div>
          </div>
          <div className="rounded-xl bg-[#15202B] p-2.5">
            <div className="text-[10px] text-slate-400">المسارات / الأسفلت</div>
            <div className="mt-0.5 text-xs font-bold text-white">
              {rt.lanesPerDir}×2 • {rt.pavementHealthPct}%
            </div>
          </div>
        </div>

        {rt.spilloverFrom && (
          <div className="flex items-center gap-2 rounded-xl border border-[#E53935]/40 bg-[#E53935]/12 px-3 py-2 text-[11px] text-red-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#E53935]" />
            <span>
              <strong>انتقال الاختناق المروري:</strong> يتلقى هذا المحور فائض ازدحام مرحّلاً؛ رقِّ التقاطعات بمعيار SHC 301 لاحتوائه.
            </span>
          </div>
        )}

        <div className="flex items-center justify-between rounded-xl bg-[#15202B] px-3 py-2 text-xs">
          <span className="text-slate-300">
            نسبة الشاحنات الثقيلة (45 طناً): <strong className="text-white tabular-nums">{def.heavyTruckSharePct}%</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              const res = repairHighwayAsphalt(def.id);
              onToast(res.message);
            }}
            className="flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/15"
          >
            <Wrench className="h-3 w-3 text-[#D4AF37]" />
            كشط وسفلتة (98%)
          </button>
        </div>

        {/* SHC Upgrade Actions */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-300">ترقيات كود الطرق السعودي (SHC):</div>
          {highwaysData.shcUpgrades.slice(0, 4).map((upg) => {
            const done = rt.appliedUpgrades.includes(upg.id) && upg.id !== 'shc-301';
            return (
              <div
                key={upg.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#111921] px-3 py-2"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <span className="text-[#00875A]">{upg.code}</span>
                    <span>{upg.title}</span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400">{upg.description}</div>
                </div>
                <button
                  type="button"
                  disabled={done}
                  onClick={() => {
                    const res = applyHighwayShcUpgrade(def.id, upg.id);
                    onToast(res.message);
                  }}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                    done
                      ? 'bg-emerald-950/60 text-emerald-400'
                      : 'bg-[#00875A] text-white active:scale-95'
                  }`}
                >
                  {done ? 'مُطبّق ✓' : upg.id === 'shc-301' ? '+مسار وتقاطع' : 'تطبيق'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. RAILWAY & METRO INSPECTOR
  if (selected.type === 'railway') {
    const def = railwaysData.railways.find((r) => r.id === selected.id);
    const rt = railways[selected.id];
    if (!def || !rt) return null;

    const trucksRemoved = Math.round((rt.freightMillionTonsYr * 1_000_000) / 15);

    return (
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-[#00C2D1]/15 px-2 py-0.5 text-xs font-bold text-[#00C2D1]">
                {rt.status === 'active' ? 'شبكة عاملة' : rt.status === 'under_construction' ? 'قيد الإنشاء' : 'مشروع استراتيجي'}
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {def.lengthKm} كم • {def.speedKmh} كم/س
              </span>
            </div>
            <h2 className="mt-1 text-base font-bold text-white">{def.name}</h2>
          </div>
          <button
            type="button"
            onClick={() => selectEntity(null)}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 tabular-nums">
          <div className="rounded-xl bg-[#15202B] p-2.5">
            <div className="text-[10px] text-slate-400">الركاب يومياً</div>
            <div className="mt-0.5 text-xs font-bold text-white">{rt.dailyRidership.toLocaleString()}</div>
          </div>
          <div className="rounded-xl bg-[#15202B] p-2.5">
            <div className="text-[10px] text-slate-400">الشحن السنوي</div>
            <div className="mt-0.5 text-xs font-bold text-[#00C2D1]">{rt.freightMillionTonsYr}M طن</div>
          </div>
          <div className="rounded-xl bg-[#15202B] p-2.5">
            <div className="text-[10px] text-slate-400">الأسطول العامل</div>
            <div className="mt-0.5 text-xs font-bold text-white">{rt.fleetCount} قطار</div>
          </div>
        </div>

        {trucksRemoved > 0 && (
          <div className="rounded-xl bg-[#00875A]/12 px-3 py-2 text-[11px] text-emerald-200 tabular-nums">
            يزيل حالياً <strong>{(trucksRemoved / 1_000_000).toFixed(2)} مليون رحلة شاحنة سنوياً</strong> عن الطرق السريعة (15 طناً = شاحنة).
          </div>
        )}

        <p className="text-xs leading-relaxed text-slate-300">{def.description}</p>

        {rt.status === 'planned' && (
          <button
            type="button"
            onClick={() => {
              const res = startRailwayProject(def.id);
              onToast(res.message);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00875A] py-2.5 text-xs font-bold text-white shadow transition active:scale-98"
          >
            <TrainFront className="h-4 w-4" />
            إطلاق تشييد المشروع ({Number((def.costBillionSAR * (finModel?.upfrontShare ?? 1)).toFixed(1))} مليار ﷼ دفعة أولى)
          </button>
        )}

        {def.expansionOptions && def.expansionOptions.length > 0 && (
          <div className="space-y-2">
            {def.expansionOptions.map((exp) => {
              const done = rt.completedExpansions.includes(exp.id);
              return (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#111921] p-2.5"
                >
                  <div>
                    <div className="text-xs font-bold text-white">{exp.title}</div>
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      التكلفة المرجعية: {exp.costBillionSAR} مليار ﷼ • المدة {exp.months} شهراً
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => {
                      const res = startRailwayProject(def.id, exp.id);
                      onToast(res.message);
                    }}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold ${
                      done ? 'bg-emerald-950 text-emerald-400' : 'bg-[#00C2D1] text-[#051318]'
                    }`}
                  >
                    {done ? 'مُنجز ✓' : 'تنفيذ'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setActiveTab('fleet');
            setSheetDetent('full');
          }}
          className="w-full rounded-xl border border-[#00C2D1]/35 bg-[#00C2D1]/10 py-2 text-xs font-semibold text-[#00C2D1]"
        >
          شراء عربات وقاطرات إضافية لهذه الشبكة ←
        </button>
      </div>
    );
  }

  // 4. CROSS-BORDER REGIONAL PROJECT INSPECTOR
  const cbDef = crossBorderData.projects.find((p) => p.id === selected.id);
  const cbRt = crossBorder[selected.id];
  if (!cbDef || !cbRt) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#D4AF37]">
            <span>{cbDef.flag}</span>
            <span className="font-bold">{cbDef.country}</span>
            <span className="text-slate-400">• حصة المملكة {cbDef.saudiSharePct}%</span>
          </div>
          <h2 className="mt-1 text-base font-bold text-white">{cbDef.title}</h2>
        </div>
        <button
          type="button"
          onClick={() => selectEntity(null)}
          className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/5 text-slate-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="text-xs leading-relaxed text-slate-300">{cbDef.specs}</p>

      <div className="rounded-xl bg-[#15202B] p-2.5 text-xs">
        <div className="flex justify-between">
          <span className="text-slate-400">التوافق الدبلوماسي والبيئي والجمركي</span>
          <span className="font-bold text-[#D4AF37] tabular-nums">{cbRt.diplomacyProgress}%</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/40">
          <div
            className="h-full bg-[#D4AF37] transition-all"
            style={{ width: `${cbRt.diplomacyProgress}%` }}
          />
        </div>
      </div>

      {cbRt.status === 'active' ? (
        <div className="flex items-center gap-2 rounded-xl bg-[#00875A]/15 p-3 text-xs font-bold text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          الممر الدولي عامل ويحقق +{cbDef.annualRevenueBillionSAR} مليار ﷼ سنوياً و+{cbDef.lpiBoost} نقاط LPI
        </div>
      ) : cbRt.status === 'ready' ? (
        <button
          type="button"
          onClick={() => {
            const res = startCrossBorderProject(cbDef.id);
            onToast(res.message);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-2.5 text-xs font-bold text-[#0B1014]"
        >
          <Navigation className="h-4 w-4" />
          تدشين البناء المشترك مع {cbDef.country}
        </button>
      ) : cbRt.status === 'under_construction' ? (
        <div className="rounded-xl bg-[#D4AF37]/15 p-2.5 text-center text-xs font-bold text-[#D4AF37]">
          المشروع المشترك قيد التنفيذ حالياً...
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            const res = advanceCrossBorderDiplomacy(cbDef.id);
            onToast(res.message);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00875A] py-2.5 text-xs font-bold text-white"
        >
          <ShieldCheck className="h-4 w-4" />
          جولة مفاوضات ودراسات بيئية وجمركية (0.25 مليار ﷼)
        </button>
      )}
    </div>
  );
}

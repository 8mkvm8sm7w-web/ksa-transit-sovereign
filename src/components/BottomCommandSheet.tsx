import { useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  ChevronUp,
  Cpu,
  Globe2,
  Hammer,
  RotateCcw,
  Shield,
  Sparkles,
  TrainFront,
} from 'lucide-react';
import airportsData from '../data/airports.json';
import highwaysData from '../data/highways.json';
import railwaysData from '../data/railways.json';
import rollingStockData from '../data/rollingStock.json';
import contractorsData from '../data/contractors.json';
import crossBorderData from '../data/crossBorder.json';
import futureTechData from '../data/futureTechAndTravel.json';
import { getActiveDecadeVision } from '../engine/simulationEngine';
import { useGameStore } from '../store/useGameStore';
import type { BottomSheetDetent, CommandTab, SaherPolicyMode } from '../types/game';
import { EntityInspector } from './EntityInspector';

interface BottomCommandSheetProps {
  onToast: (msg: string) => void;
}

export function BottomCommandSheet({ onToast }: BottomCommandSheetProps) {
  const year = useGameStore((s) => s.year);
  const detent = useGameStore((s) => s.sheetDetent);
  const activeTab = useGameStore((s) => s.activeTab);
  const selectedEntity = useGameStore((s) => s.selectedEntity);

  const airports = useGameStore((s) => s.airports);
  const highways = useGameStore((s) => s.highways);
  const railways = useGameStore((s) => s.railways);
  const crossBorder = useGameStore((s) => s.crossBorder);
  const constructions = useGameStore((s) => s.constructions);
  const modalSplits = useGameStore((s) => s.modalSplits);
  const kpis = useGameStore((s) => s.kpis);
  const newsFeed = useGameStore((s) => s.newsFeed);

  const unlockedTechIds = useGameStore((s) => s.unlockedTechIds ?? []);
  const activeTravelPactIds = useGameStore((s) => s.activeTravelPactIds ?? []);

  const selectedArchitectId = useGameStore((s) => s.selectedArchitectId);
  const selectedEpcId = useGameStore((s) => s.selectedEpcId);
  const selectedFinancingId = useGameStore((s) => s.selectedFinancingId);
  const saherPolicy = useGameStore((s) => s.saherPolicy);
  const namingRightsSoldCount = useGameStore((s) => s.namingRightsSoldCount);
  const ertmsCertifiedCrrc = useGameStore((s) => s.ertmsCertifiedCrrc);
  const nationalAiInspection = useGameStore((s) => s.nationalAiInspection);
  const jesrSmartPassEnabled = useGameStore((s) => s.jesrSmartPassEnabled);
  const showAramcoAirports = useGameStore((s) => s.showAramcoAirports);

  const setSheetDetent = useGameStore((s) => s.setSheetDetent);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const selectEntity = useGameStore((s) => s.selectEntity);
  const flyToLocation = useGameStore((s) => s.flyToLocation);
  const setTenderSelection = useGameStore((s) => s.setTenderSelection);
  const setSaherPolicy = useGameStore((s) => s.setSaherPolicy);
  const purchaseRollingStock = useGameStore((s) => s.purchaseRollingStock);
  const certifyCrrcErtms = useGameStore((s) => s.certifyCrrcErtms);
  const auctionStationNamingRight = useGameStore((s) => s.auctionStationNamingRight);
  const applyHighwayShcUpgrade = useGameStore((s) => s.applyHighwayShcUpgrade);
  const advanceCrossBorderDiplomacy = useGameStore((s) => s.advanceCrossBorderDiplomacy);
  const startCrossBorderProject = useGameStore((s) => s.startCrossBorderProject);
  const enactCitizenTravelPact = useGameStore((s) => s.enactCitizenTravelPact);
  const researchFutureTech = useGameStore((s) => s.researchFutureTech);
  const toggleJesrSmartPass = useGameStore((s) => s.toggleJesrSmartPass);
  const toggleAramcoAirports = useGameStore((s) => s.toggleAramcoAirports);
  const resetCampaign = useGameStore((s) => s.resetCampaign);

  const [buildSubFilter, setBuildSubFilter] = useState<
    'airports' | 'highways' | 'railways' | 'future_tech'
  >('airports');
  const [neighborsSubFilter, setNeighborsSubFilter] = useState<'corridors' | 'citizen_travel'>(
    'corridors'
  );
  const [airportCatFilter, setAirportCatFilter] = useState<'all' | 'overloaded' | 'hubs'>('all');
  const [selectedRailForStock, setSelectedRailForStock] = useState<string>('rail-hhr');

  const activeVision = getActiveDecadeVision(year);

  const TABS: { id: CommandTab; label: string; icon: typeof Hammer }[] = [
    { id: 'build', label: 'البناء والتقنية', icon: Hammer },
    { id: 'tenders', label: 'المناقصات', icon: Briefcase },
    { id: 'fleet', label: 'الأسطول', icon: TrainFront },
    { id: 'neighbors', label: 'القارات والسفر', icon: Globe2 },
    { id: 'vision2030', label: `رؤية ${activeVision.decadeYear}`, icon: Award },
  ];

  const dragStartY = useRef<number | null>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartY.current = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartY.current === null) return;
    const dy = e.clientY - dragStartY.current;
    dragStartY.current = null;

    if (dy < -35) {
      const next: BottomSheetDetent = detent === 'collapsed' ? 'half' : 'full';
      setSheetDetent(next);
    } else if (dy > 35) {
      const next: BottomSheetDetent = detent === 'full' ? 'half' : 'collapsed';
      setSheetDetent(next);
    }
  };

  const cycleDetent = () => {
    if (detent === 'collapsed') setSheetDetent(selectedEntity ? 'half' : 'full');
    else if (detent === 'half') setSheetDetent('full');
    else setSheetDetent('collapsed');
  };

  const heightClass =
    detent === 'full' ? 'h-[82%]' : detent === 'half' ? 'h-[48%]' : 'h-[72px]';

  const filteredAirports = airportsData.airports.filter((a) => {
    const rt = airports[a.iata];
    if (airportCatFilter === 'overloaded') return (rt?.utilizationPct ?? a.utilizationPct) >= 100;
    if (airportCatFilter === 'hubs') return a.category === 'hub' || Boolean(a.expansion);
    return true;
  });

  return (
    <section
      id="sovereign-bottom-sheet"
      aria-label="لوحة القيادة الاستراتيجية"
      className={`pointer-events-auto absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-3xl border-t border-white/12 bg-[#0B1014]/96 shadow-[0_-14px_40px_rgba(0,0,0,0.75)] backdrop-blur-2xl transition-[height] duration-300 ease-out ${heightClass}`}
    >
      {/* Grab Handle */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onClick={cycleDetent}
        className="flex cursor-grab touch-none items-center justify-center py-2 active:cursor-grabbing"
      >
        <div className="h-1.5 w-11 rounded-full bg-white/25" />
      </div>

      {/* Primary 5-Tab Bar */}
      <nav className="grid grid-cols-5 gap-1 px-2 pb-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const isCurrent =
            activeTab === t.id &&
            detent !== 'collapsed' &&
            !(detent === 'half' && selectedEntity);
          return (
            <button
              key={t.id}
              id={`tab-btn-${t.id}`}
              type="button"
              onClick={() => {
                if (activeTab === t.id && detent === 'full') {
                  setSheetDetent('collapsed');
                } else {
                  selectEntity(null);
                  setActiveTab(t.id);
                  setSheetDetent('full');
                }
              }}
              className={`flex h-11 flex-col items-center justify-center rounded-xl text-[9.5px] font-semibold transition ${
                isCurrent
                  ? 'bg-[#00875A] text-white shadow'
                  : 'bg-white/[0.03] text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="mt-0.5 truncate px-0.5">{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Scrollable Sheet Body */}
      {detent !== 'collapsed' && (
        <div className="sovereign-scroll flex-1 overflow-y-auto px-3.5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {selectedEntity && detent === 'half' ? (
            <div>
              <EntityInspector onToast={onToast} />
              <button
                type="button"
                onClick={() => setSheetDetent('full')}
                className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-white/[0.04] py-2 text-[11px] text-slate-300"
              >
                <ChevronUp className="h-3.5 w-3.5" />
                فتح القوائم الاستراتيجية الكاملة
              </button>
            </div>
          ) : (
            <>
              {/* TAB 1: BUILD & FUTURE TECH */}
              {activeTab === 'build' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#111921] p-1">
                    <button
                      type="button"
                      onClick={() => setBuildSubFilter('airports')}
                      className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                        buildSubFilter === 'airports'
                          ? 'bg-[#D4AF37] text-[#0B1014]'
                          : 'text-slate-400'
                      }`}
                    >
                      المطارات
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuildSubFilter('highways')}
                      className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                        buildSubFilter === 'highways' ? 'bg-[#00875A] text-white' : 'text-slate-400'
                      }`}
                    >
                      الطرق
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuildSubFilter('railways')}
                      className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                        buildSubFilter === 'railways'
                          ? 'bg-[#00C2D1] text-[#051318]'
                          : 'text-slate-400'
                      }`}
                    >
                      القطارات
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuildSubFilter('future_tech')}
                      className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                        buildSubFilter === 'future_tech'
                          ? 'bg-amber-500 text-[#0B1014]'
                          : 'text-amber-300/90'
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      تقنيات
                    </button>
                  </div>

                  {buildSubFilter === 'future_tech' && (
                    <div className="space-y-2.5">
                      <div className="rounded-xl border border-amber-400/30 bg-amber-950/20 p-2.5 text-[11px] text-amber-100">
                        <strong>مختبر تقنيات المستقبل (حتى عام 3500م):</strong> طوّر الماغليف
                        والهايبرلوب والتاكسي الطائر والموانئ المدارية لمواجهة تضاعف الزحام عبر
                        العقود!
                      </div>

                      {futureTechData.futureTech.map((tech) => {
                        const unlocked = unlockedTechIds.includes(tech.id);
                        const lockedByYear = year < tech.unlockYear;
                        return (
                          <div
                            key={tech.id}
                            className="rounded-xl border border-white/10 bg-[#121B24] p-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <Cpu className="h-3.5 w-3.5 text-amber-400" />
                                  <span className="text-[10px] font-bold text-amber-400">
                                    {tech.code} • {tech.era}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-xs font-bold text-white">
                                  {tech.title}
                                </div>
                              </div>
                              <span className="shrink-0 text-xs font-bold text-[#D4AF37] tabular-nums">
                                {tech.costBillionSAR}B ﷼
                              </span>
                            </div>
                            <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-300">
                              {tech.description}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-[10px] text-slate-400 tabular-nums">
                                سنة الإتاحة: {tech.unlockYear}م
                              </span>
                              {unlocked ? (
                                <span className="rounded-lg bg-emerald-950 px-3 py-1 text-[10px] font-bold text-emerald-400">
                                  مُفعّل وطنياً ✓
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={lockedByYear}
                                  onClick={() => {
                                    const res = researchFutureTech(tech.id);
                                    onToast(res.message);
                                  }}
                                  className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                                    lockedByYear
                                      ? 'bg-white/5 text-slate-500'
                                      : 'bg-amber-400 text-[#0B1014] active:scale-95'
                                  }`}
                                >
                                  {lockedByYear
                                    ? `يُفتح عام ${tech.unlockYear}`
                                    : 'ابتكار وتعميم التقنية'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {buildSubFilter === 'airports' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <div className="flex gap-1">
                          {[
                            { k: 'all', l: 'الكل (29)' },
                            { k: 'overloaded', l: 'فوق السعة (>100%)' },
                            { k: 'hubs', l: 'المشاريع الكبرى' },
                          ].map((f) => (
                            <button
                              key={f.k}
                              type="button"
                              onClick={() => setAirportCatFilter(f.k as typeof airportCatFilter)}
                              className={`rounded-lg px-2 py-1 font-semibold ${
                                airportCatFilter === f.k
                                  ? 'bg-white/15 text-white'
                                  : 'bg-white/[0.04] text-slate-400'
                              }`}
                            >
                              {f.l}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={toggleAramcoAirports}
                          className={`rounded-lg px-2 py-1 text-[10px] font-semibold ${
                            showAramcoAirports
                              ? 'bg-[#D4AF37]/25 text-[#D4AF37]'
                              : 'bg-white/5 text-slate-400'
                          }`}
                        >
                          مطارات أرامكو (7)
                        </button>
                      </div>

                      {filteredAirports.map((ap) => {
                        const rt = airports[ap.iata];
                        const util = rt?.utilizationPct ?? ap.utilizationPct;
                        return (
                          <button
                            key={ap.iata}
                            type="button"
                            onClick={() =>
                              selectEntity(
                                { type: 'airport', id: ap.iata },
                                { lng: ap.lng, lat: ap.lat, zoom: 7.2 }
                              )
                            }
                            className="flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-[#121B24] px-3 py-2.5 text-right transition hover:border-white/20"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-9 w-11 items-center justify-center rounded-lg bg-[#1A2633] text-xs font-bold text-[#D4AF37] tabular-nums">
                                {ap.iata}
                              </div>
                              <div>
                                <div className="text-xs font-bold text-white">{ap.name}</div>
                                <div className="text-[10px] text-slate-400 tabular-nums">
                                  {ap.categoryLabel} • سعة {rt?.designCapacityM}M مسافر
                                </div>
                              </div>
                            </div>
                            <div className="text-left tabular-nums">
                              <div
                                className={`text-xs font-bold ${
                                  rt?.underConstruction
                                    ? 'text-[#D4AF37]'
                                    : util >= 105
                                      ? 'text-[#E53935]'
                                      : util >= 90
                                        ? 'text-[#D4AF37]'
                                        : 'text-[#10B981]'
                                }`}
                              >
                                {rt?.underConstruction ? 'قيد التوسعة' : `${util}%`}
                              </div>
                              <div className="text-[10px] text-slate-400">قابلة للتوسعة المستمرة</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {buildSubFilter === 'highways' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between rounded-xl border border-[#00875A]/40 bg-[#00875A]/10 p-3">
                        <div>
                          <div className="text-xs font-bold text-white">
                            أسطول الفحص بالذكاء الاصطناعي RGA (SHC 501)
                          </div>
                          <div className="text-[10px] text-slate-300">
                            يخفض صيانة الطرق الوطنية -25% ويرفع التصنيف العالمي
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={nationalAiInspection}
                          onClick={() => {
                            const res = applyHighwayShcUpgrade('hwy-40', 'shc-501');
                            onToast(res.message);
                          }}
                          className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold ${
                            nationalAiInspection
                              ? 'bg-emerald-950 text-emerald-400'
                              : 'bg-[#00875A] text-white'
                          }`}
                        >
                          {nationalAiInspection ? 'مفعل وطنياً ✓' : 'تفعيل (0.85B)'}
                        </button>
                      </div>

                      {highwaysData.highways.map((h) => {
                        const rt = highways[h.id];
                        const mid = h.coordinates[Math.floor(h.coordinates.length / 2)];
                        return (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() =>
                              selectEntity(
                                { type: 'highway', id: h.id },
                                {
                                  lng: mid[0],
                                  lat: mid[1],
                                  zoom:
                                    h.terrainType === 'urban' || h.terrainType === 'mountain'
                                      ? 8.2
                                      : 5.8,
                                  pitch: h.terrainType === 'mountain' ? 50 : 18,
                                }
                              )
                            }
                            className="flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-[#121B24] px-3 py-2.5 text-right"
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="rounded bg-[#00875A]/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 tabular-nums">
                                  {h.routeNumber}
                                </span>
                                <span className="text-xs font-bold text-white">{h.name}</span>
                              </div>
                              <div className="mt-0.5 text-[10px] text-slate-400">
                                المسارات الحالية: {rt?.lanesPerDir}×2 • {h.corridor}
                              </div>
                            </div>
                            <div className="shrink-0 text-left tabular-nums">
                              <div
                                className={`text-xs font-bold ${
                                  (rt?.vcRatio ?? 0) >= 1.0
                                    ? 'text-[#E53935]'
                                    : (rt?.vcRatio ?? 0) >= 0.8
                                      ? 'text-[#D4AF37]'
                                      : 'text-[#10B981]'
                                }`}
                              >
                                V/C {rt?.vcRatio.toFixed(2)}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {rt?.actualSpeedKmh} كم/س
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {buildSubFilter === 'railways' && (
                    <div className="space-y-2">
                      {railwaysData.railways.map((r) => {
                        const rt = railways[r.id];
                        const mid = r.coordinates[Math.floor(r.coordinates.length / 2)];
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() =>
                              selectEntity(
                                { type: 'railway', id: r.id },
                                { lng: mid[0], lat: mid[1], zoom: r.type === 'metro' ? 9.2 : 5.8 }
                              )
                            }
                            className="flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-[#121B24] px-3 py-2.5 text-right"
                          >
                            <div>
                              <div className="text-xs font-bold text-white">{r.name}</div>
                              <div className="mt-0.5 text-[10px] text-slate-400 tabular-nums">
                                {r.lengthKm} كم • {r.speedKmh} كم/س • شحن {rt?.freightMillionTonsYr}
                                M طن
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold ${
                                rt?.status === 'active'
                                  ? 'bg-[#00C2D1]/15 text-[#00C2D1]'
                                  : rt?.status === 'under_construction'
                                    ? 'bg-[#D4AF37]/20 text-[#D4AF37]'
                                    : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {rt?.status === 'active'
                                ? 'عامل'
                                : rt?.status === 'under_construction'
                                  ? 'قيد البناء'
                                  : `${r.costBillionSAR}B ﷼`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: TENDERS (10-12 PARALLEL PROJECTS) */}
              {activeTab === 'tenders' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-2.5 text-[11px] text-emerald-200">
                    سعة التنفيذ المتوازي مفتوحة الآن حتى <strong>10 مشاريع عملاقة في وقت واحد</strong>{' '}
                    (وتصل إلى <strong>12 مشروعاً</strong> عند تعيين Parsons / Hill PMC) وبسرعة إنجاز
                    مضاعفة 3×!
                  </div>

                  <div>
                    <h3 className="mb-1.5 text-xs font-bold text-[#D4AF37]">
                      1. نموذج التمويل والتخصيص (المركز الوطني للتخصيص NCP)
                    </h3>
                    <div className="space-y-1.5">
                      {contractorsData.financingModels.map((fin) => (
                        <button
                          key={fin.id}
                          type="button"
                          onClick={() => setTenderSelection('financing', fin.id)}
                          className={`w-full rounded-xl border p-2.5 text-right transition ${
                            selectedFinancingId === fin.id
                              ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-white'
                              : 'border-white/10 bg-[#121B24] text-slate-300'
                          }`}
                        >
                          <div className="text-xs font-bold">{fin.name}</div>
                          <div className="mt-0.5 text-[10px] text-slate-400">{fin.description}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-1.5 text-xs font-bold text-[#00C2D1]">
                      2. المكتب المعماري والاستشاري الهندسي
                    </h3>
                    <div className="space-y-1.5">
                      {contractorsData.architectsAndConsultants.map((arch) => (
                        <button
                          key={arch.id}
                          type="button"
                          onClick={() => setTenderSelection('architect', arch.id)}
                          className={`w-full rounded-xl border p-2.5 text-right transition ${
                            selectedArchitectId === arch.id
                              ? 'border-[#00C2D1] bg-[#00C2D1]/12 text-white'
                              : 'border-white/10 bg-[#121B24] text-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">{arch.name}</span>
                            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-[#00C2D1]">
                              {arch.badge}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            {arch.saudiProjects}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-1.5 text-xs font-bold text-[#10B981]">
                      3. تحالف المقاولات الرئيسي (Joint Venture & المحتوى المحلي)
                    </h3>
                    <div className="space-y-1.5">
                      {contractorsData.epcConsortia.map((epc) => (
                        <button
                          key={epc.id}
                          type="button"
                          onClick={() => setTenderSelection('epc', epc.id)}
                          className={`w-full rounded-xl border p-2.5 text-right transition ${
                            selectedEpcId === epc.id
                              ? 'border-[#00875A] bg-[#00875A]/15 text-white'
                              : 'border-white/10 bg-[#121B24] text-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">{epc.name}</span>
                            <span className="text-[10px] font-bold text-emerald-400 tabular-nums">
                              محتوى محلي {epc.localContentPct}%
                            </span>
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-400">{epc.badge}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl border border-white/10 bg-[#121B24] p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-white">
                          مزاد حقوق تسمية المحطات الكبرى ({namingRightsSoldCount}/35)
                        </div>
                        <div className="text-[10px] text-slate-400">
                          يرفع العوائد التجارية الفورية وإشغال التجزئة
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = auctionStationNamingRight();
                          onToast(res.message);
                        }}
                        className="rounded-xl bg-[#D4AF37] px-3 py-1.5 text-[11px] font-bold text-[#0B1014]"
                      >
                        طرح محطة (+0.65B)
                      </button>
                    </div>

                    <div className="h-px bg-white/10" />

                    <div>
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-white">
                        <Shield className="h-3.5 w-3.5 text-[#00875A]" />
                        سياسة السرعات القصوى والضبط الآلي (ساهر)
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'productivity_140', label: '140+ كم/س إنتاجية' },
                            { id: 'balanced_120', label: '120 كم/س متوازن' },
                            { id: 'strict_ai_vision', label: 'رصد صارم (<5 وفيات)' },
                          ] as { id: SaherPolicyMode; label: string }[]
                        ).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSaherPolicy(p.id)}
                            className={`rounded-lg py-1.5 text-[10px] font-bold ${
                              saherPolicy === p.id
                                ? 'bg-[#00875A] text-white'
                                : 'bg-white/5 text-slate-400'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: FLEET & LOGIT SPLITS */}
              {activeTab === 'fleet' && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-white/10 bg-[#121B24] p-3">
                    <div className="mb-2 text-xs font-bold text-white">
                      توزيع الطلب القاري متعدد الوسائط (بما يشمل القاهرة وأوروبا)
                    </div>
                    <div className="space-y-2">
                      {modalSplits.map((ms) => (
                        <div key={ms.id}>
                          <div className="flex justify-between text-[10px] text-slate-300 tabular-nums">
                            <span className="font-semibold">{ms.label}</span>
                            <span>
                              طرق {ms.roadPct}% • قطار {ms.railPct}% • طيران {ms.airPct}%
                            </span>
                          </div>
                          <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-black/40">
                            <div style={{ width: `${ms.roadPct}%` }} className="bg-[#00875A]" />
                            <div style={{ width: `${ms.railPct}%` }} className="bg-[#00C2D1]" />
                            <div style={{ width: `${ms.airPct}%` }} className="bg-[#D4AF37]" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#121B24] px-3 py-2">
                    <span className="text-[11px] font-semibold text-slate-300">
                      تخصيص التوريد لشبكة:
                    </span>
                    <select
                      value={selectedRailForStock}
                      onChange={(e) => setSelectedRailForStock(e.target.value)}
                      className="rounded-lg border border-white/15 bg-[#0B1014] px-2 py-1 text-xs text-white"
                    >
                      {railwaysData.railways.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {!ertmsCertifiedCrrc && (
                    <div className="flex items-center justify-between rounded-xl border border-[#00C2D1]/35 bg-[#00C2D1]/10 px-3 py-2">
                      <span className="text-[11px] text-slate-200">
                        اعتماد توافق إشارات ERTMS-L2 لقطارات CRRC الصينية
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const res = certifyCrrcErtms();
                          onToast(res.message);
                        }}
                        className="shrink-0 rounded-lg bg-[#00C2D1] px-2.5 py-1 text-[10px] font-bold text-[#051318]"
                      >
                        اعتماد (0.18B)
                      </button>
                    </div>
                  )}

                  {rollingStockData.rollingStock.map((rs) => (
                    <div
                      key={rs.id}
                      className="rounded-xl border border-white/[0.08] bg-[#121B24] p-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-xs font-bold text-white">
                            {rs.manufacturer} — {rs.model}
                          </div>
                          <div className="text-[10px] text-[#00C2D1]">
                            {rs.country} • {rs.operatingSpeedKmh} كم/س •{' '}
                            {rs.seats > 0
                              ? `${rs.seats} مقعداً`
                              : `سحب ${rs.freightTons.toLocaleString()} طن`}
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#D4AF37] tabular-nums">
                          {rs.unitCostMillionSAR}M ﷼/وحدة
                        </span>
                      </div>
                      <p className="mt-1.5 text-[10px] text-slate-400">{rs.strategicTrait}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[9px] text-slate-500">
                          {rs.includesLongTermMaint ? 'شامل عقد صيانة طويل الأجل' : 'توريد سريع'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const res = purchaseRollingStock(rs.id, selectedRailForStock, 10);
                            onToast(res.message);
                          }}
                          className="rounded-xl bg-[#00875A] px-3 py-1.5 text-[11px] font-bold text-white active:scale-95"
                        >
                          شراء 10 وحدات ({((rs.unitCostMillionSAR * 10) / 1000).toFixed(2)}B ﷼)
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 4: CONTINENTAL BRIDGES (EUROPE / EGYPT / AFRICA) & CITIZEN TRAVEL PACTS */}
              {activeTab === 'neighbors' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#111921] p-1">
                    <button
                      type="button"
                      onClick={() => setNeighborsSubFilter('corridors')}
                      className={`rounded-lg py-1.5 text-xs font-bold transition ${
                        neighborsSubFilter === 'corridors'
                          ? 'bg-[#D4AF37] text-[#0B1014]'
                          : 'text-slate-400'
                      }`}
                    >
                      جسور البحر وقطارات أوروبا
                    </button>
                    <button
                      type="button"
                      onClick={() => setNeighborsSubFilter('citizen_travel')}
                      className={`rounded-lg py-1.5 text-xs font-bold transition ${
                        neighborsSubFilter === 'citizen_travel'
                          ? 'bg-[#00875A] text-white'
                          : 'text-slate-400'
                      }`}
                    >
                      تسهيلات سفر المواطنين
                    </button>
                  </div>

                  {neighborsSubFilter === 'citizen_travel' ? (
                    <div className="space-y-2.5">
                      <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3 text-xs text-emerald-100">
                        <strong>رفاهية وتنقل المواطن السعودي:</strong> أبرم اتفاقيات السفر بالهوية
                        الرقمية وإعفاء تأشيرات شنغن وأوروبا ومصر وتذاكر القطار القارية الموحدة!
                      </div>

                      {futureTechData.citizenTravelPacts.map((pact) => {
                        const active = activeTravelPactIds.includes(pact.id);
                        return (
                          <div
                            key={pact.id}
                            className="rounded-xl border border-white/10 bg-[#121B24] p-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-[10px] font-bold text-[#00C2D1]">
                                  {pact.region}
                                </div>
                                <div className="mt-0.5 text-xs font-bold text-white">
                                  {pact.title}
                                </div>
                              </div>
                              <span className="shrink-0 text-xs font-bold text-emerald-400 tabular-nums">
                                +{pact.satisfactionBonus}% رضا
                              </span>
                            </div>
                            <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-300">
                              {pact.description}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-[10px] text-[#D4AF37] tabular-nums">
                                عائد سياحي: +{pact.monthlyTourismRevenueBillion}B ﷼/شهر
                              </span>
                              {active ? (
                                <span className="rounded-lg bg-emerald-950 px-3 py-1 text-[10px] font-bold text-emerald-400">
                                  سارية للمواطنين ✓
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = enactCitizenTravelPact(pact.id);
                                    onToast(res.message);
                                  }}
                                  className="rounded-xl bg-[#00875A] px-3 py-1.5 text-[11px] font-bold text-white active:scale-95"
                                >
                                  توقيع وتفعيل ({pact.costBillionSAR}B ﷼)
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSheetDetent('collapsed');
                            flyToLocation(28.5, 33.5, 2.8, 8);
                          }}
                          className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[10px] font-bold text-white"
                        >
                          🌍 استعراض خريطة الربط مع أوروبا وأفريقيا
                        </button>
                        <button
                          type="button"
                          onClick={toggleJesrSmartPass}
                          className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-bold ${
                            jesrSmartPassEnabled
                              ? 'bg-[#00875A] text-white'
                              : 'bg-[#D4AF37] text-[#0B1014]'
                          }`}
                        >
                          {jesrSmartPassEnabled ? 'بوابات جسر الذكية ✓' : 'تفعيل تطبيق جسر'}
                        </button>
                      </div>

                      {crossBorderData.projects.map((p) => {
                        const rt = crossBorder[p.id] ?? {
                          status: p.status,
                          diplomacyProgress: p.diplomacyProgress,
                        };
                        const mid = p.coordinates[Math.floor(p.coordinates.length / 2)];
                        const isContinental =
                          p.id.includes('europe') ||
                          p.id.includes('turkey') ||
                          p.id.includes('africa');
                        return (
                          <div
                            key={p.id}
                            className="rounded-xl border border-white/[0.08] bg-[#121B24] p-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  selectEntity(
                                    { type: 'cross_border', id: p.id },
                                    {
                                      lng: mid[0],
                                      lat: mid[1],
                                      zoom: isContinental ? 3.2 : 5.8,
                                    }
                                  )
                                }
                                className="text-right"
                              >
                                <div className="text-[11px] font-bold text-[#D4AF37]">
                                  {p.flag} {p.country}
                                </div>
                                <div className="mt-0.5 text-xs font-bold text-white">{p.title}</div>
                              </button>
                              <span className="shrink-0 text-[11px] font-bold text-emerald-400 tabular-nums">
                                +{p.annualRevenueBillionSAR}B/سنة
                              </span>
                            </div>

                            <p className="mt-1 text-[10px] text-slate-400">{p.specs}</p>

                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-[10px] text-slate-400 tabular-nums">
                                حصة المملكة: {Math.round((p.totalCostBillionSAR * p.saudiSharePct) / 100)}
                                B ﷼ • إنجاز {p.buildMonths} شهراً
                              </span>
                              {rt.status === 'active' ? (
                                <span className="rounded-lg bg-emerald-950 px-2.5 py-1 text-[10px] font-bold text-emerald-400">
                                  عامل ✓
                                </span>
                              ) : rt.status === 'under_construction' ? (
                                <span className="rounded-lg bg-amber-950 px-2.5 py-1 text-[10px] font-bold text-amber-300">
                                  قيد التشييد
                                </span>
                              ) : rt.status === 'ready' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = startCrossBorderProject(p.id);
                                    onToast(res.message);
                                  }}
                                  className="rounded-xl bg-[#D4AF37] px-3 py-1.5 text-[10px] font-bold text-[#0B1014]"
                                >
                                  بناء فوري
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = advanceCrossBorderDiplomacy(p.id);
                                    onToast(res.message);
                                  }}
                                  className="rounded-xl bg-[#00875A] px-3 py-1.5 text-[10px] font-bold text-white"
                                >
                                  مفاوضات (0.25B)
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: DYNAMIC 10-YEAR NATIONAL VISIONS (2030 -> 2040 -> ... -> 3500!) */}
              {activeTab === 'vision2030' && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#12221E] to-[#1A160B] p-3.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-bold text-[#D4AF37]">
                          الرؤية العشرية النشطة (تتجدد كل 10 سنوات حتى عام 3500م)
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-white">
                          {activeVision.title}
                        </div>
                      </div>
                      <div className="text-2xl font-bold text-[#10B981] tabular-nums">
                        {kpis.overallReadinessPct}%
                      </div>
                    </div>
                    <p className="mt-1.5 text-[10.5px] text-slate-300">{activeVision.theme}</p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-amber-300">
                      <span>الفعالية الكبرى للعقد: {activeVision.megaEventName}</span>
                      <span>منحة العقد: +{activeVision.grantBillionSAR}B ﷼</span>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full bg-[#00875A] transition-all"
                        style={{ width: `${kpis.overallReadinessPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 tabular-nums">
                    <div className="rounded-xl bg-[#121B24] p-2.5">
                      <div className="text-[10px] text-slate-400">1. مؤشر جودة الطرق عالمياً</div>
                      <div className="mt-1 text-sm font-bold text-white">
                        المرتبة #{kpis.roadQualityRank}{' '}
                        <span className="text-[10px] text-emerald-400">(المستهدف ≤6)</span>
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#121B24] p-2.5">
                      <div className="text-[10px] text-slate-400">2. وفيات الطرق / 100 ألف</div>
                      <div className="mt-1 text-sm font-bold text-white">
                        {kpis.fatalitiesPer100k}{' '}
                        <span className="text-[10px] text-emerald-400">(المستهدف &lt;5.0)</span>
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#121B24] p-2.5">
                      <div className="text-[10px] text-slate-400">3. مؤشر الأداء اللوجستي LPI</div>
                      <div className="mt-1 text-sm font-bold text-white">
                        المرتبة #{kpis.lpiRank}{' '}
                        <span className="text-[10px] text-[#D4AF37]">(المستهدف #1 عالمياً)</span>
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#121B24] p-2.5">
                      <div className="text-[10px] text-slate-400">
                        4. سعة الطيران (مستهدف {activeVision.targetAviationM}M)
                      </div>
                      <div className="mt-1 text-xs font-bold text-white">
                        {kpis.aviationCapacityM}M مسافر • {kpis.airCargoMillionTons}M طن
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center justify-between rounded-xl bg-[#121B24] p-2.5">
                      <div>
                        <div className="text-[10px] text-slate-400">
                          5. التقنيات المبتكرة واتفاقيات سفر المواطنين
                        </div>
                        <div className="mt-0.5 text-xs font-bold text-white">
                          {unlockedTechIds.length}/6 تقنيات مستقبلية • {activeTravelPactIds.length}/4
                          اتفاقيات سفر دولية • وفر {kpis.co2SavedMillionTons}M طن CO₂
                        </div>
                      </div>
                      <Building2 className="h-5 w-5 text-[#00875A]" />
                    </div>
                  </div>

                  {/* Active Mega-Projects Queue (Up to 10-12 Parallel!) */}
                  <div className="rounded-xl border border-white/10 bg-[#121B24] p-3">
                    <div className="mb-2 text-xs font-bold text-[#D4AF37]">
                      المشاريع العملاقة قيد الإنشاء ({constructions.length} / 10+ متوازية)
                    </div>
                    {constructions.length === 0 ? (
                      <div className="text-[11px] text-slate-400">
                        لا توجد مشاريع قيد التنفيذ حالياً — يمكنك الآن إطلاق حتى 10 مشاريع معاً!
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {constructions.map((c) => (
                          <div key={c.id} className="rounded-lg bg-black/25 p-2">
                            <div className="flex justify-between text-[11px] font-semibold text-white">
                              <span>{c.title}</span>
                              <span className="text-[#D4AF37] tabular-nums">
                                متبقي {c.remainingMonths} شهر
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full bg-[#00875A]"
                                style={{
                                  width: `${Math.round(((c.totalMonths - c.remainingMonths) / c.totalMonths) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#121B24] p-3">
                    <div className="mb-1.5 text-xs font-bold text-white">
                      سجل القرارات والرؤى الميدانية
                    </div>
                    <ul className="space-y-1.5 text-[11px] text-slate-300">
                      {newsFeed.slice(0, 8).map((item, idx) => (
                        <li key={idx} className="border-b border-white/5 pb-1 last:border-none">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      resetCampaign();
                      onToast('تمت إعادة ضبط الحملة الاستراتيجية إلى خط أساس يناير 2026.');
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-500/30 bg-red-950/20 py-2 text-xs font-semibold text-red-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    إعادة بدء حملة جديدة من يناير 2026
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

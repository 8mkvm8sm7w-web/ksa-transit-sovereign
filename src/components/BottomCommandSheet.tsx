import { useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  ChevronUp,
  Globe2,
  Hammer,
  RotateCcw,
  Shield,
  TrainFront,
} from 'lucide-react';
import airportsData from '../data/airports.json';
import highwaysData from '../data/highways.json';
import railwaysData from '../data/railways.json';
import rollingStockData from '../data/rollingStock.json';
import contractorsData from '../data/contractors.json';
import crossBorderData from '../data/crossBorder.json';
import { useGameStore } from '../store/useGameStore';
import type { BottomSheetDetent, CommandTab, SaherPolicyMode } from '../types/game';
import { EntityInspector } from './EntityInspector';

interface BottomCommandSheetProps {
  onToast: (msg: string) => void;
}

const TABS: { id: CommandTab; label: string; icon: typeof Hammer }[] = [
  { id: 'build', label: 'البناء', icon: Hammer },
  { id: 'tenders', label: 'المناقصات', icon: Briefcase },
  { id: 'fleet', label: 'الأسطول', icon: TrainFront },
  { id: 'neighbors', label: 'دول الجوار', icon: Globe2 },
  { id: 'vision2030', label: 'رؤية 2030', icon: Award },
];

export function BottomCommandSheet({ onToast }: BottomCommandSheetProps) {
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
  const setTenderSelection = useGameStore((s) => s.setTenderSelection);
  const setSaherPolicy = useGameStore((s) => s.setSaherPolicy);
  const purchaseRollingStock = useGameStore((s) => s.purchaseRollingStock);
  const certifyCrrcErtms = useGameStore((s) => s.certifyCrrcErtms);
  const auctionStationNamingRight = useGameStore((s) => s.auctionStationNamingRight);
  const applyHighwayShcUpgrade = useGameStore((s) => s.applyHighwayShcUpgrade);
  const advanceCrossBorderDiplomacy = useGameStore((s) => s.advanceCrossBorderDiplomacy);
  const startCrossBorderProject = useGameStore((s) => s.startCrossBorderProject);
  const toggleJesrSmartPass = useGameStore((s) => s.toggleJesrSmartPass);
  const toggleAramcoAirports = useGameStore((s) => s.toggleAramcoAirports);
  const resetCampaign = useGameStore((s) => s.resetCampaign);

  const [buildSubFilter, setBuildSubFilter] = useState<'airports' | 'highways' | 'railways'>('airports');
  const [airportCatFilter, setAirportCatFilter] = useState<'all' | 'overloaded' | 'hubs'>('all');
  const [selectedRailForStock, setSelectedRailForStock] = useState<string>('rail-hhr');

  // Touch drag gesture state for 3-detent sheet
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
    detent === 'full'
      ? 'h-[82%]'
      : detent === 'half'
        ? 'h-[48%]'
        : 'h-[72px]';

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
      {/* Grab Handle + Quick Expand Toggle */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onClick={cycleDetent}
        className="flex cursor-grab touch-none items-center justify-center py-2 active:cursor-grabbing"
      >
        <div className="h-1.5 w-11 rounded-full bg-white/25" />
      </div>

      {/* Bottom Sheet Primary Navigation Bar (Always accessible by single thumb) */}
      <nav className="grid grid-cols-5 gap-1 px-2 pb-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const isCurrent = activeTab === t.id && detent !== 'collapsed' && !(detent === 'half' && selectedEntity);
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
              className={`flex h-11 flex-col items-center justify-center rounded-xl text-[10px] font-semibold transition ${
                isCurrent
                  ? 'bg-[#00875A] text-white shadow'
                  : 'bg-white/[0.03] text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="mt-0.5">{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Scrollable Sheet Body (Visible in Half & Full detents) */}
      {detent !== 'collapsed' && (
        <div className="sovereign-scroll flex-1 overflow-y-auto px-3.5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {/* Half-open with selected map entity shows focused EntityInspector */}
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
              {/* TAB 1: BUILD & EXPAND (29 Airports, Highways/Escarpments, Railways) */}
              {activeTab === 'build' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#111921] p-1">
                    <button
                      type="button"
                      onClick={() => setBuildSubFilter('airports')}
                      className={`rounded-lg py-1.5 text-xs font-bold transition ${
                        buildSubFilter === 'airports' ? 'bg-[#D4AF37] text-[#0B1014]' : 'text-slate-400'
                      }`}
                    >
                      المطارات (29)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuildSubFilter('highways')}
                      className={`rounded-lg py-1.5 text-xs font-bold transition ${
                        buildSubFilter === 'highways' ? 'bg-[#00875A] text-white' : 'text-slate-400'
                      }`}
                    >
                      الطرق والعقبات
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuildSubFilter('railways')}
                      className={`rounded-lg py-1.5 text-xs font-bold transition ${
                        buildSubFilter === 'railways' ? 'bg-[#00C2D1] text-[#051318]' : 'text-slate-400'
                      }`}
                    >
                      القطارات والمترو
                    </button>
                  </div>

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
                            showAramcoAirports ? 'bg-[#D4AF37]/25 text-[#D4AF37]' : 'bg-white/5 text-slate-400'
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
                                { lng: ap.lng, lat: ap.lat, zoom: 7.4 }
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
                                  {ap.categoryLabel} • {ap.runways.length} مدرج • {rt?.designCapacityM}M سعة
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
                              <div className="text-[10px] text-slate-400">
                                {ap.dailyPassengers.toLocaleString()}/يوم
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {buildSubFilter === 'highways' && (
                    <div className="space-y-2">
                      {/* National RGA AI Fleet Upgrade */}
                      <div className="flex items-center justify-between rounded-xl border border-[#00875A]/40 bg-[#00875A]/10 p-3">
                        <div>
                          <div className="text-xs font-bold text-white">
                            أسطول الفحص بالذكاء الاصطناعي RGA (SHC 501)
                          </div>
                          <div className="text-[10px] text-slate-300">
                            الأكبر عالمياً 2026 — يخفض صيانة الطرق الوطنية -25% ويرفع التصنيف العالمي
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
                                  zoom: h.terrainType === 'urban' || h.terrainType === 'mountain' ? 8.4 : 5.8,
                                  pitch: h.terrainType === 'mountain' ? 52 : 24,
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
                              <div className="mt-0.5 text-[10px] text-slate-400">{h.corridor}</div>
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
                              <div className="text-[10px] text-slate-400">{rt?.actualSpeedKmh} كم/س</div>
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
                                {r.lengthKm} كم • {r.speedKmh} كم/س • شحن {rt?.freightMillionTonsYr}M طن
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

              {/* TAB 2: TENDERS, ARCHITECTS, JVs, PPP/BTO & SAHER/NAMING RIGHTS */}
              {activeTab === 'tenders' && (
                <div className="space-y-4">
                  {/* Financing Model: Sovereign vs NCP PPP/BTO/DBFOM */}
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

                  {/* Global Architects & Engineering Consultants */}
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
                          <div className="mt-0.5 text-[10px] text-slate-400">{arch.saudiProjects}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* EPC Joint Ventures & Saudi National Champions */}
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

                  {/* Non-Fare Revenues & Saher Tactical Speed Policy */}
                  <div className="space-y-2 rounded-xl border border-white/10 bg-[#121B24] p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-white">
                          مزاد حقوق تسمية محطات مترو الرياض ({namingRightsSoldCount}/15)
                        </div>
                        <div className="text-[10px] text-slate-400">
                          يرفع العوائد غير التذكرية وإشغال التجزئة نحو مستهدف 90%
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
                        طرح محطة (+0.42B)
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
                            { id: 'productivity_140', label: '140 كم/س إنتاجية' },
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

              {/* TAB 3: GLOBAL ROLLING STOCK MARKET & MULTIMODAL LOGIT SPLITS */}
              {activeTab === 'fleet' && (
                <div className="space-y-3">
                  {/* Live Multinomial Logit Modal Split Bars */}
                  <div className="rounded-xl border border-white/10 bg-[#121B24] p-3">
                    <div className="mb-2 text-xs font-bold text-white">
                      توزيع الطلب متعدد الوسائط (Multinomial Logit)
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

                  {/* Target Network Selector */}
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#121B24] px-3 py-2">
                    <span className="text-[11px] font-semibold text-slate-300">تخصيص التوريد لشبكة:</span>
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

                  {/* CRRC ERTMS Certification Gate */}
                  {!ertmsCertifiedCrrc && (
                    <div className="flex items-center justify-between rounded-xl border border-[#00C2D1]/35 bg-[#00C2D1]/10 px-3 py-2">
                      <span className="text-[11px] text-slate-200">
                        اعتماد توافق إشارات ERTMS-L2 لقطارات CRRC الصينية (-20% سعر اقتناء)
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

                  {/* 9 Global Rolling Stock Manufacturers */}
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
                            {rs.seats > 0 ? `${rs.seats} مقعداً` : `سحب ${rs.freightTons.toLocaleString()} طن`}
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#D4AF37] tabular-nums">
                          {rs.unitCostMillionSAR}M ﷼/وحدة
                        </span>
                      </div>
                      <p className="mt-1.5 text-[10px] text-slate-400">{rs.strategicTrait}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[9px] text-slate-500">
                          {rs.includesLongTermMaint ? 'شامل عقد صيانة طويل الأجل' : 'توريد عربات/قاطرات'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const res = purchaseRollingStock(rs.id, selectedRailForStock, 5);
                            onToast(res.message);
                          }}
                          className="rounded-xl bg-[#00875A] px-3 py-1.5 text-[11px] font-bold text-white active:scale-95"
                        >
                          شراء 5 وحدات ({((rs.unitCostMillionSAR * 5) / 1000).toFixed(2)}B ﷼)
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 4: NEIGHBORING COUNTRIES & STRATEGIC LAND PORTS */}
              {activeTab === 'neighbors' && (
                <div className="space-y-2.5">
                  {/* King Fahd Causeway Jesr App & ZATCA FASAH Bar */}
                  <div className="flex items-center justify-between rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-3">
                    <div>
                      <div className="text-xs font-bold text-white">
                        منصة «فسح» الجمركية (&lt;ساعتين) وباقات تطبيق «جسر»
                      </div>
                      <div className="text-[10px] text-slate-300">
                        70.7 مليون مسافر بري و4.7 مليون شاحنة؛ رسوم جسر الملك فهد 35 ريالاً للسيارات و7 ريالات/طن
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={toggleJesrSmartPass}
                      className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[10px] font-bold ${
                        jesrSmartPassEnabled
                          ? 'bg-[#00875A] text-white'
                          : 'bg-[#D4AF37] text-[#0B1014]'
                      }`}
                    >
                      {jesrSmartPassEnabled ? 'بوابات جسر الذكية ✓' : 'تفعيل المسار الذكي'}
                    </button>
                  </div>

                  {crossBorderData.projects.map((p) => {
                    const rt = crossBorder[p.id];
                    const mid = p.coordinates[Math.floor(p.coordinates.length / 2)];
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
                                { lng: mid[0], lat: mid[1], zoom: 6.5 }
                              )
                            }
                            className="text-right"
                          >
                            <div className="text-[11px] font-bold text-[#D4AF37]">
                              {p.flag} {p.country} • {p.portName}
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
                            التكلفة: {p.totalCostBillionSAR}B ﷼ (حصة المملكة {p.saudiSharePct}%) • دبلوماسية {rt?.diplomacyProgress}%
                          </span>
                          {rt?.status === 'active' ? (
                            <span className="rounded-lg bg-emerald-950 px-2.5 py-1 text-[10px] font-bold text-emerald-400">
                              عامل ✓
                            </span>
                          ) : rt?.status === 'under_construction' ? (
                            <span className="rounded-lg bg-amber-950 px-2.5 py-1 text-[10px] font-bold text-amber-300">
                              قيد التشييد
                            </span>
                          ) : rt?.status === 'ready' ? (
                            <button
                              type="button"
                              onClick={() => {
                                const res = startCrossBorderProject(p.id);
                                onToast(res.message);
                              }}
                              className="rounded-xl bg-[#D4AF37] px-3 py-1.5 text-[10px] font-bold text-[#0B1014]"
                            >
                              بدء التنفيذ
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

              {/* TAB 5: VISION 2030 & NTLS SCORECARD + ACTIVE CONSTRUCTIONS + NEWS */}
              {activeTab === 'vision2030' && (
                <div className="space-y-3">
                  {/* Overall Readiness Gauge */}
                  <div className="rounded-2xl border border-[#00875A]/40 bg-[#101C1A] p-3.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[11px] text-emerald-300">
                          الاستراتيجية الوطنية للنقل والخدمات اللوجستية (NTLS)
                        </div>
                        <div className="text-sm font-bold text-white">
                          جاهزية مستهدفات رؤية 2030 وكأس العالم 2034
                        </div>
                      </div>
                      <div className="text-2xl font-bold text-[#10B981] tabular-nums">
                        {kpis.overallReadinessPct}%
                      </div>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full bg-[#00875A] transition-all"
                        style={{ width: `${kpis.overallReadinessPct}%` }}
                      />
                    </div>
                  </div>

                  {/* 5 Official NTLS KPIs */}
                  <div className="grid grid-cols-2 gap-2 tabular-nums">
                    <div className="rounded-xl bg-[#121B24] p-2.5">
                      <div className="text-[10px] text-slate-400">1. مؤشر جودة الطرق عالمياً</div>
                      <div className="mt-1 text-sm font-bold text-white">
                        المرتبة #{kpis.roadQualityRank}{' '}
                        <span className="text-[10px] text-emerald-400">(المستهدف #6)</span>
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
                        <span className="text-[10px] text-[#D4AF37]">(المستهدف ≤10)</span>
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#121B24] p-2.5">
                      <div className="text-[10px] text-slate-400">4. سعة الطيران والشحن الجوي</div>
                      <div className="mt-1 text-xs font-bold text-white">
                        {kpis.aviationCapacityM}M مسافر • {kpis.airCargoMillionTons}M طن
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center justify-between rounded-xl bg-[#121B24] p-2.5">
                      <div>
                        <div className="text-[10px] text-slate-400">5. المحتوى المحلي وخفض الانبعاثات</div>
                        <div className="mt-0.5 text-xs font-bold text-white">
                          محتوى محلي {kpis.localContentPct}% • وفر {kpis.co2SavedMillionTons} مليون طن CO₂/سنة
                        </div>
                      </div>
                      <Building2 className="h-5 w-5 text-[#00875A]" />
                    </div>
                  </div>

                  {/* Active Mega-Projects Queue */}
                  <div className="rounded-xl border border-white/10 bg-[#121B24] p-3">
                    <div className="mb-2 text-xs font-bold text-[#D4AF37]">
                      المشاريع العملاقة قيد الإنشاء ({constructions.length})
                    </div>
                    {constructions.length === 0 ? (
                      <div className="text-[11px] text-slate-400">
                        لا توجد مشاريع قيد التنفيذ حالياً — اختر مطاراً أو خط قطار من تبويب «البناء».
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {constructions.map((c) => (
                          <div key={c.id} className="rounded-lg bg-black/25 p-2">
                            <div className="flex justify-between text-[11px] font-semibold text-white">
                              <span>{c.title}</span>
                              <span className="text-[#D4AF37] tabular-nums">{c.remainingMonths} شهر</span>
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

                  {/* Sovereign News Log */}
                  <div className="rounded-xl border border-white/10 bg-[#121B24] p-3">
                    <div className="mb-1.5 text-xs font-bold text-white">سجل القرارات والتقارير الميدانية</div>
                    <ul className="space-y-1.5 text-[11px] text-slate-300">
                      {newsFeed.slice(0, 6).map((item, idx) => (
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
                    إعادة بدء الحملة الاستراتيجية (يناير 2026)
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

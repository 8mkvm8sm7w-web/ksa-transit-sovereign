import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { del, get, set } from 'idb-keyval';
import airportsData from '../data/airports.json';
import highwaysData from '../data/highways.json';
import railwaysData from '../data/railways.json';
import rollingStockData from '../data/rollingStock.json';
import contractorsData from '../data/contractors.json';
import crossBorderData from '../data/crossBorder.json';
import {
  computeMultimodalSplits,
  computeVision2030KPIs,
  formatArabicDate,
  getSeasonContext,
  stepAirports,
  stepHighwaysBPR,
} from '../engine/simulationEngine';
import type {
  ActiveConstruction,
  ActiveCrisisEvent,
  AirportRuntimeState,
  AirportUpgradeMode,
  BottomSheetDetent,
  CommandTab,
  CorridorModalSplit,
  CrossBorderRuntimeState,
  HighwayRuntimeState,
  MapLayerKey,
  MapThemeMode,
  RailwayRuntimeState,
  SaherPolicyMode,
  SelectedMapEntity,
  SimSpeed,
  Vision2030KPIs,
} from '../types/game';

const hybridIdbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      const val = await get<string>(name);
      if (val !== undefined) return val;
    } catch {
      // Fallback to localStorage
    }
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await set(name, value);
    } catch {
      // Fallback to localStorage
    }
    try {
      localStorage.setItem(name, value);
    } catch {
      // Ignore quota errors
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await del(name);
    } catch {
      // Ignore
    }
    try {
      localStorage.removeItem(name);
    } catch {
      // Ignore
    }
  },
};

function buildInitialHighways(): Record<string, HighwayRuntimeState> {
  const map: Record<string, HighwayRuntimeState> = {};
  highwaysData.highways.forEach((h, idx) => {
    const cap = h.lanesPerDir * (h.terrainType === 'mountain' ? 1420 : h.terrainType === 'urban' ? 1850 : 1720);
    const vc = Number((h.hourlyVolumePerDir / cap).toFixed(2));
    const speed = Math.round(h.freeFlowSpeedKmh / (1 + 0.15 * Math.pow(vc, 4)));
    let congestionLevel: 0 | 1 | 2 | 3 = 0;
    if (vc >= 1.08) congestionLevel = 3;
    else if (vc >= 0.82) congestionLevel = 2;
    else if (vc >= 0.55) congestionLevel = 1;

    map[h.id] = {
      id: h.id,
      numericFeatureId: idx + 1,
      lanesPerDir: h.lanesPerDir,
      pavementHealthPct: h.pavementHealthPct,
      appliedUpgrades: [],
      junctionsUpgraded: false,
      effectiveCapacityPerDir: cap,
      currentVolumePerDir: h.hourlyVolumePerDir,
      vcRatio: vc,
      actualSpeedKmh: speed,
      congestionLevel,
      spilloverFrom: null,
    };
  });
  return map;
}

function buildInitialAirports(): Record<string, AirportRuntimeState> {
  const map: Record<string, AirportRuntimeState> = {};
  for (const a of airportsData.airports) {
    map[a.iata] = {
      iata: a.iata,
      designCapacityM: a.designCapacityM,
      currentDemandM: a.annualPassengersM,
      effectiveCapacityM: a.designCapacityM,
      utilizationPct: a.utilizationPct,
      cargoTons: a.cargoTons,
      underConstruction: false,
      diversionEnabled: false,
      displacedDailyPax: 0,
      expansionCompleted: false,
    };
  }
  return map;
}

function buildInitialRailways(): Record<string, RailwayRuntimeState> {
  const map: Record<string, RailwayRuntimeState> = {};
  for (const r of railwaysData.railways) {
    map[r.id] = {
      id: r.id,
      status: r.status === 'active' ? 'active' : 'planned',
      fleetCount: r.fleetCount,
      dailyRidership: r.dailyRidership,
      designDailyCapacity: r.designDailyCapacity,
      freightMillionTonsYr: r.freightMillionTonsYr,
      completedExpansions: [],
      assignedModels: {},
    };
  }
  return map;
}

function buildInitialCrossBorder(): Record<string, CrossBorderRuntimeState> {
  const map: Record<string, CrossBorderRuntimeState> = {};
  for (const p of crossBorderData.projects) {
    map[p.id] = {
      id: p.id,
      status: p.status as CrossBorderRuntimeState['status'],
      diplomacyProgress: p.diplomacyProgress,
      envCleared: !p.requiresEnvClearance,
    };
  }
  return map;
}

export interface GameState {
  // Onboarding & Simulation Time
  onboardingCompleted: boolean;
  year: number;
  monthIndex: number; // 0-11
  totalMonthsElapsed: number;
  simSpeed: SimSpeed;

  // Sovereign Macroeconomics
  budgetBillionSAR: number;
  lastMonthlyNetBillionSAR: number;
  satisfactionPct: number;
  avgLocalContentPct: number;
  namingRightsSoldCount: number; // Out of 15 metro stations
  retailOccupancyPct: number; // 62% -> 90%
  ertmsCertifiedCrrc: boolean;
  nationalAiInspection: boolean;
  saherPolicy: SaherPolicyMode;
  jesrSmartPassEnabled: boolean;

  // Tender Configuration Defaults
  selectedArchitectId: string;
  selectedEpcId: string;
  selectedFinancingId: string;

  // Runtime Domain Layers
  highways: Record<string, HighwayRuntimeState>;
  airports: Record<string, AirportRuntimeState>;
  railways: Record<string, RailwayRuntimeState>;
  crossBorder: Record<string, CrossBorderRuntimeState>;
  constructions: ActiveConstruction[];
  modalSplits: CorridorModalSplit[];
  kpis: Vision2030KPIs;
  activeCrisis: ActiveCrisisEvent | null;
  newsFeed: string[];

  // Mobile 9:16 UI State
  mapTheme: MapThemeMode;
  showPlannedCorridors: boolean;
  layers: Record<MapLayerKey, boolean>;
  showAramcoAirports: boolean;
  sheetDetent: BottomSheetDetent;
  activeTab: CommandTab;
  selectedEntity: SelectedMapEntity | null;
  cameraTarget: { lng: number; lat: number; zoom: number; pitch?: number } | null;

  // Actions
  setSimSpeed: (speed: SimSpeed) => void;
  toggleMapTheme: () => void;
  togglePlannedCorridors: () => void;
  toggleLayer: (layer: MapLayerKey) => void;
  toggleAramcoAirports: () => void;
  setSheetDetent: (detent: BottomSheetDetent) => void;
  setActiveTab: (tab: CommandTab) => void;
  selectEntity: (entity: SelectedMapEntity | null, flyTo?: { lng: number; lat: number; zoom: number; pitch?: number }) => void;
  flyToLocation: (lng: number, lat: number, zoom?: number, pitch?: number) => void;
  setTenderSelection: (field: 'architect' | 'epc' | 'financing', id: string) => void;
  setSaherPolicy: (policy: SaherPolicyMode) => void;

  // Strategic Gameplay Actions
  completeOnboardingWithStrategy: (strategy: 'med_airport_ppp' | 'riyadh_metro_rings' | 'landbridge_freight') => void;
  applyHighwayShcUpgrade: (highwayId: string, upgradeId: string) => { ok: boolean; message: string };
  repairHighwayAsphalt: (highwayId: string) => { ok: boolean; message: string };
  startAirportExpansion: (iata: string, mode: AirportUpgradeMode, enableDiversion: boolean) => { ok: boolean; message: string };
  toggleAirportDiversion: (iata: string) => void;
  startRailwayProject: (railwayId: string, expansionId?: string) => { ok: boolean; message: string };
  purchaseRollingStock: (stockId: string, targetNetworkId: string, quantity: number) => { ok: boolean; message: string };
  certifyCrrcErtms: () => { ok: boolean; message: string };
  advanceCrossBorderDiplomacy: (projectId: string) => { ok: boolean; message: string };
  startCrossBorderProject: (projectId: string) => { ok: boolean; message: string };
  auctionStationNamingRight: () => { ok: boolean; message: string };
  toggleJesrSmartPass: () => void;
  mitigateActiveCrisis: () => { ok: boolean; message: string };
  tickMonth: () => void;
  resetCampaign: () => void;
}

const initialHighways = buildInitialHighways();
const initialAirports = buildInitialAirports();
const initialRailways = buildInitialRailways();
const initialCrossBorder = buildInitialCrossBorder();

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      onboardingCompleted: false,
      year: 2026,
      monthIndex: 0,
      totalMonthsElapsed: 0,
      simSpeed: 1,

      budgetBillionSAR: 54.0,
      lastMonthlyNetBillionSAR: 3.15,
      satisfactionPct: 76,
      avgLocalContentPct: 52.6,
      namingRightsSoldCount: 3,
      retailOccupancyPct: 62,
      ertmsCertifiedCrrc: false,
      nationalAiInspection: false,
      saherPolicy: 'balanced_120',
      jesrSmartPassEnabled: false,

      selectedArchitectId: 'arch-foster',
      selectedEpcId: 'jv-fcc-almabani',
      selectedFinancingId: 'fin-ppp-bto',

      highways: initialHighways,
      airports: initialAirports,
      railways: initialRailways,
      crossBorder: initialCrossBorder,
      constructions: [],
      modalSplits: computeMultimodalSplits(initialHighways, initialRailways, initialCrossBorder),
      kpis: computeVision2030KPIs(
        initialHighways,
        initialAirports,
        initialRailways,
        initialCrossBorder,
        'balanced_120',
        false,
        52.6
      ),
      activeCrisis: null,
      newsFeed: [
        'يناير 2026: مطار المدينة المنورة يسجل إشغالاً حرجاً عند 137%، وازدحام الرياض يبلغ 43.7%.',
        'الهيئة العامة للطرق تفعل كود الطرق السعودي (SHC) بـ 25 مجلداً على كافة العقود الجديدة.',
      ],

      mapTheme: 'day_sand',
      showPlannedCorridors: false,
      layers: {
        highways: true,
        railways: true,
        airports: true,
        neighbors: false,
        terrain3d: false,
      },
      showAramcoAirports: false,
      sheetDetent: 'collapsed',
      activeTab: 'build',
      selectedEntity: null,
      cameraTarget: null,

      setSimSpeed: (simSpeed) => set({ simSpeed }),

      toggleMapTheme: () =>
        set((s) => ({
          mapTheme: s.mapTheme === 'day_sand' ? 'night_slate' : 'day_sand',
        })),

      togglePlannedCorridors: () =>
        set((s) => ({
          showPlannedCorridors: !s.showPlannedCorridors,
        })),

      toggleLayer: (layer) =>
        set((s) => ({
          layers: { ...s.layers, [layer]: !s.layers[layer] },
        })),

      toggleAramcoAirports: () => set((s) => ({ showAramcoAirports: !s.showAramcoAirports })),

      setSheetDetent: (sheetDetent) => set({ sheetDetent }),

      setActiveTab: (activeTab) =>
        set((s) => ({
          activeTab,
          sheetDetent: s.sheetDetent === 'collapsed' ? 'full' : s.sheetDetent,
        })),

      selectEntity: (entity, flyTo) =>
        set({
          selectedEntity: entity,
          sheetDetent: entity ? 'half' : 'collapsed',
          ...(flyTo ? { cameraTarget: flyTo } : {}),
        }),

      flyToLocation: (lng, lat, zoom = 6.8, pitch) =>
        set({ cameraTarget: { lng, lat, zoom, pitch } }),

      setTenderSelection: (field, id) => {
        if (field === 'architect') set({ selectedArchitectId: id });
        if (field === 'epc') set({ selectedEpcId: id });
        if (field === 'financing') set({ selectedFinancingId: id });
      },

      setSaherPolicy: (saherPolicy) =>
        set((s) => ({
          saherPolicy,
          kpis: computeVision2030KPIs(
            s.highways,
            s.airports,
            s.railways,
            s.crossBorder,
            saherPolicy,
            s.nationalAiInspection,
            s.avgLocalContentPct
          ),
        })),

      completeOnboardingWithStrategy: (strategy) => {
        set({ onboardingCompleted: true });
        const store = get();

        if (strategy === 'med_airport_ppp') {
          store.setTenderSelection('financing', 'fin-ppp-bto');
          store.startAirportExpansion('MED', 'phased', true);
          set({
            selectedEntity: { type: 'airport', id: 'MED' },
            sheetDetent: 'half',
            cameraTarget: { lng: 39.7051, lat: 24.5534, zoom: 7.5 },
          });
        } else if (strategy === 'riyadh_metro_rings') {
          store.applyHighwayShcUpgrade('urb-ruh', 'shc-301');
          store.startRailwayProject('rail-riyadh-metro', 'exp-rm-94trains');
          set({
            selectedEntity: { type: 'highway', id: 'urb-ruh' },
            sheetDetent: 'half',
            cameraTarget: { lng: 46.716, lat: 24.6877, zoom: 8.2 },
          });
        } else {
          store.setTenderSelection('financing', 'fin-ppp-bto');
          store.setTenderSelection('architect', 'cons-typsa-systra');
          store.startRailwayProject('rail-landbridge');
          set({
            selectedEntity: { type: 'railway', id: 'rail-landbridge' },
            sheetDetent: 'half',
            cameraTarget: { lng: 43.5, lat: 23.8, zoom: 5.4 },
          });
        }
      },

      applyHighwayShcUpgrade: (highwayId, upgradeId) => {
        const state = get();
        const def = highwaysData.highways.find((h) => h.id === highwayId);
        const upg = highwaysData.shcUpgrades.find((u) => u.id === upgradeId);
        const runtime = state.highways[highwayId];
        if (!def || !upg || !runtime) return { ok: false, message: 'لم يتم العثور على المحور.' };

        if (upg.nationalScope && state.nationalAiInspection) {
          return { ok: false, message: 'أسطول الفحص بالذكاء الاصطناعي مفعل مسبقاً على الشبكة الوطنية.' };
        }
        if (!upg.nationalScope && runtime.appliedUpgrades.includes(upgradeId) && upgradeId !== 'shc-301') {
          return { ok: false, message: 'تم تطبيق هذا المعيار الهندسي مسبقاً على هذا المحور.' };
        }

        let costBillion = upg.flatCostBillionSAR ?? 1.2;
        if (upg.costPerKmMillionSAR) {
          const unitRateM =
            upg.costPerKmMillionSAR[def.terrainType as keyof typeof upg.costPerKmMillionSAR] ?? 16.5;
          // Calibrated tactical slice per lane-upgrade contract package
          const effectiveSliceKm = Math.min(def.lengthKm, def.terrainType === 'urban' ? 42 : 220);
          costBillion = Number(((unitRateM * effectiveSliceKm) / 1000).toFixed(2));
        }

        const epc = contractorsData.epcConsortia.find((e) => e.id === state.selectedEpcId);
        const fin = contractorsData.financingModels.find((f) => f.id === state.selectedFinancingId);
        const totalCost = Number((costBillion * (epc?.costMultiplier ?? 1)).toFixed(2));
        const upfront = Number((totalCost * (fin?.upfrontShare ?? 1)).toFixed(2));

        if (state.budgetBillionSAR < upfront) {
          return { ok: false, message: `الميزانية غير كافية (المطلوب ${upfront} مليار ريال). جرب تفعيل شراكة PPP.` };
        }

        const nextHighways = { ...state.highways };
        if (upg.nationalScope) {
          set((s) => ({
            budgetBillionSAR: Number((s.budgetBillionSAR - upfront).toFixed(2)),
            nationalAiInspection: true,
            newsFeed: [
              `${formatArabicDate(s.year, s.monthIndex)}: إطلاق أسطول الفحص بالذكاء الاصطناعي RGA على كامل الشبكة الوطنية.`,
              ...s.newsFeed.slice(0, 14),
            ],
          }));
          return { ok: true, message: 'تم تفعيل أسطول الفحص بالذكاء الاصطناعي RGA وطنياً.' };
        }

        nextHighways[highwayId] = {
          ...runtime,
          lanesPerDir: runtime.lanesPerDir + (upg.effects.addedLanes ?? 0),
          junctionsUpgraded: runtime.junctionsUpgraded || Boolean(upg.effects.upgradesJunctions),
          appliedUpgrades: runtime.appliedUpgrades.includes(upgradeId)
            ? runtime.appliedUpgrades
            : [...runtime.appliedUpgrades, upgradeId],
        };

        const season = getSeasonContext(state.year, state.monthIndex);
        const recomputed = stepHighwaysBPR(
          nextHighways,
          state.railways,
          season,
          state.saherPolicy,
          state.nationalAiInspection,
          state.activeCrisis,
          state.totalMonthsElapsed / 12
        );

        const nextLocalContent = Number(
          (state.avgLocalContentPct * 0.92 + (epc?.localContentPct ?? 60) * 0.08).toFixed(1)
        );

        set((s) => ({
          budgetBillionSAR: Number((s.budgetBillionSAR - upfront).toFixed(2)),
          highways: recomputed,
          avgLocalContentPct: nextLocalContent,
          satisfactionPct: Math.min(99, s.satisfactionPct + 1),
          kpis: computeVision2030KPIs(
            recomputed,
            s.airports,
            s.railways,
            s.crossBorder,
            s.saherPolicy,
            s.nationalAiInspection,
            nextLocalContent
          ),
          newsFeed: [
            `${formatArabicDate(s.year, s.monthIndex)}: ترقية ${def.name} وفق معيار ${upg.code}.`,
            ...s.newsFeed.slice(0, 14),
          ],
        }));

        return { ok: true, message: `تم تنفيذ ${upg.title} بنجاح.` };
      },

      repairHighwayAsphalt: (highwayId) => {
        const s = get();
        const h = s.highways[highwayId];
        const def = highwaysData.highways.find((d) => d.id === highwayId);
        if (!h || !def) return { ok: false, message: 'طريق غير موجود.' };
        const cost = def.terrainType === 'mountain' ? 0.65 : 0.45;
        if (s.budgetBillionSAR < cost) return { ok: false, message: 'رصيد الميزانية غير كافٍ للصيانة.' };

        set({
          budgetBillionSAR: Number((s.budgetBillionSAR - cost).toFixed(2)),
          highways: {
            ...s.highways,
            [highwayId]: { ...h, pavementHealthPct: 98 },
          },
        });
        return { ok: true, message: 'تمت إعادة السفلتة بطبقة عالية المقاومة للانزلاق والحرارة.' };
      },

      startAirportExpansion: (iata, mode, enableDiversion) => {
        const s = get();
        const def = airportsData.airports.find((a) => a.iata === iata);
        const runtime = s.airports[iata];
        if (!def || !runtime) return { ok: false, message: 'مطار غير معروف.' };
        if (runtime.underConstruction) return { ok: false, message: 'المطار قيد التوسعة حالياً.' };

        const arch = contractorsData.architectsAndConsultants.find((a) => a.id === s.selectedArchitectId);
        const epc = contractorsData.epcConsortia.find((e) => e.id === s.selectedEpcId);
        const fin = contractorsData.financingModels.find((f) => f.id === s.selectedFinancingId);

        const maxParallel = arch?.unlocksParallelSlot ? 5 : 3;
        if (s.constructions.length >= maxParallel) {
          return {
            ok: false,
            message: `وصلت للحد الأقصى للمشاريع العملاقة المتوازية (${maxParallel}). استعن بـ Parsons/Hill لفتح خانات إضافية.`,
          };
        }

        const baseCost = def.expansion?.baseCostBillionSAR ?? 1.8;
        const baseMonths = def.expansion?.baseMonths ?? 18;
        const title = def.expansion?.title ?? `توسعة مدرج وصالات ${def.name}`;

        // Engine 3 Calibration: Phased keeps 45% open at +60% cost & 2x duration; Full Closure is 1x cost/time
        const modeCostMult = mode === 'phased' ? 1.6 : 1.0;
        const modeTimeMult = mode === 'phased' ? 1.85 : 1.0;

        const totalCapex = Number(
          (baseCost * modeCostMult * (arch?.costMultiplier ?? 1) * (epc?.costMultiplier ?? 1)).toFixed(2)
        );
        const totalMonths = Math.max(
          6,
          Math.round(baseMonths * modeTimeMult * (arch?.timeMultiplier ?? 1) * (epc?.timeMultiplier ?? 1))
        );

        const upfront = Number((totalCapex * (fin?.upfrontShare ?? 1)).toFixed(2));
        if (s.budgetBillionSAR < upfront) {
          return {
            ok: false,
            message: `تحتاج ${upfront} مليار ريال كدفعة أولى. اختر نموذج الشراكة PPP/BTO لخفض العبء السيادي.`,
          };
        }

        const construction: ActiveConstruction = {
          id: `con-air-${iata}-${Date.now()}`,
          targetType: 'airport',
          targetId: iata,
          title,
          totalMonths,
          remainingMonths: totalMonths,
          totalCapexBillionSAR: totalCapex,
          upfrontPaidBillionSAR: upfront,
          annualPppFeeBillionSAR: Number((totalCapex * (fin?.annualAvailabilityFeeShare ?? 0)).toFixed(2)),
          revenueKeepShare: fin?.revenueKeepShare ?? 1,
          localContentPct: Math.min(90, (epc?.localContentPct ?? 55) + (arch?.localContentBonus ?? 0) * 0.35),
          architectId: s.selectedArchitectId,
          epcId: s.selectedEpcId,
          financingId: s.selectedFinancingId,
          airportMode: mode,
          diversionActive: enableDiversion,
        };

        const shockPenalty =
          mode === 'full_closure' && !enableDiversion && def.dailyPassengers > 25000 ? 9 : mode === 'full_closure' ? 3 : 0;

        set({
          budgetBillionSAR: Number((s.budgetBillionSAR - upfront).toFixed(2)),
          satisfactionPct: Math.max(25, s.satisfactionPct - shockPenalty),
          constructions: [...s.constructions, construction],
          airports: {
            ...s.airports,
            [iata]: {
              ...runtime,
              underConstruction: true,
              upgradeMode: mode,
              diversionEnabled: enableDiversion,
            },
          },
          newsFeed: [
            `${formatArabicDate(s.year, s.monthIndex)}: ترسية ${title} (${mode === 'phased' ? 'تطوير مرحلي 45% مفتوح' : 'إغلاق كلي سريع'}) عبر ${epc?.name}.`,
            ...s.newsFeed.slice(0, 14),
          ],
        });

        return { ok: true, message: `انطلق تنفيذ ${title} (${totalMonths} شهراً).` };
      },

      toggleAirportDiversion: (iata) =>
        set((s) => {
          const cur = s.airports[iata];
          if (!cur) return s;
          return {
            airports: {
              ...s.airports,
              [iata]: { ...cur, diversionEnabled: !cur.diversionEnabled },
            },
          };
        }),

      startRailwayProject: (railwayId, expansionId) => {
        const s = get();
        const def = railwaysData.railways.find((r) => r.id === railwayId);
        const runtime = s.railways[railwayId];
        if (!def || !runtime) return { ok: false, message: 'مشروع السكة غير موجود.' };

        const arch = contractorsData.architectsAndConsultants.find((a) => a.id === s.selectedArchitectId);
        const epc = contractorsData.epcConsortia.find((e) => e.id === s.selectedEpcId);
        const fin = contractorsData.financingModels.find((f) => f.id === s.selectedFinancingId);

        const maxParallel = arch?.unlocksParallelSlot ? 5 : 3;
        if (s.constructions.length >= maxParallel) {
          return {
            ok: false,
            message: `الحد الأقصى للمشاريع العملاقة المتوازية هو ${maxParallel}. اختر Parsons/Hill لرفع القدرة الإدارية.`,
          };
        }

        let baseCost = def.costBillionSAR;
        let baseMonths = def.buildMonths ?? 32;
        let title = def.name;

        if (expansionId) {
          const exp = def.expansionOptions?.find((e) => e.id === expansionId);
          if (!exp) return { ok: false, message: 'حزمة التوسعة غير متاحة.' };
          if (runtime.completedExpansions.includes(expansionId)) {
            return { ok: false, message: 'تم إنجاز هذه التوسعة مسبقاً.' };
          }
          if (s.constructions.some((c) => c.metadata?.expansionId === expansionId)) {
            return { ok: false, message: 'هذه الحزمة قيد الإنشاء بالفعل.' };
          }
          baseCost = exp.costBillionSAR;
          baseMonths = exp.months;
          title = exp.title;
        } else {
          if (runtime.status !== 'planned') {
            return { ok: false, message: 'المشروع عامل أو قيد الإنشاء بالفعل.' };
          }
        }

        const totalCapex = Number(
          (baseCost * (arch?.costMultiplier ?? 1) * (epc?.costMultiplier ?? 1)).toFixed(2)
        );
        const totalMonths = Math.max(
          8,
          Math.round(baseMonths * (arch?.timeMultiplier ?? 1) * (epc?.timeMultiplier ?? 1))
        );
        const upfront = Number((totalCapex * (fin?.upfrontShare ?? 1)).toFixed(2));

        if (s.budgetBillionSAR < upfront) {
          return {
            ok: false,
            message: `الميزانية غير كافية (المطلوب ${upfront} مليار ريال كدفعة أولى).`,
          };
        }

        const construction: ActiveConstruction = {
          id: `con-rail-${railwayId}-${Date.now()}`,
          targetType: 'railway',
          targetId: railwayId,
          title,
          totalMonths,
          remainingMonths: totalMonths,
          totalCapexBillionSAR: totalCapex,
          upfrontPaidBillionSAR: upfront,
          annualPppFeeBillionSAR: Number((totalCapex * (fin?.annualAvailabilityFeeShare ?? 0)).toFixed(2)),
          revenueKeepShare: fin?.revenueKeepShare ?? 1,
          localContentPct: Math.min(90, (epc?.localContentPct ?? 58) + (arch?.localContentBonus ?? 0) * 0.35),
          architectId: s.selectedArchitectId,
          epcId: s.selectedEpcId,
          financingId: s.selectedFinancingId,
          metadata: expansionId ? { expansionId } : undefined,
        };

        set({
          budgetBillionSAR: Number((s.budgetBillionSAR - upfront).toFixed(2)),
          constructions: [...s.constructions, construction],
          railways: expansionId
            ? s.railways
            : {
                ...s.railways,
                [railwayId]: { ...runtime, status: 'under_construction' },
              },
          retailOccupancyPct:
            s.selectedArchitectId === 'arch-zaha'
              ? Math.min(92, s.retailOccupancyPct + 8)
              : s.retailOccupancyPct,
          newsFeed: [
            `${formatArabicDate(s.year, s.monthIndex)}: توقيع عقد تنفيذ ${title} بقيمة ${totalCapex} مليار ريال.`,
            ...s.newsFeed.slice(0, 14),
          ],
        });

        return { ok: true, message: `بدأ تشييد ${title} (${totalMonths} شهراً).` };
      },

      purchaseRollingStock: (stockId, targetNetworkId, quantity) => {
        const s = get();
        const stock = rollingStockData.rollingStock.find((r) => r.id === stockId);
        if (!stock) return { ok: false, message: 'طراز القطار غير موجود.' };

        if (stock.requiresErtmsCert && !s.ertmsCertifiedCrrc) {
          return {
            ok: false,
            message: 'يتطلب أسطول CRRC اعتماد توافق إشارات ERTMS/ETCS-L2 أولاً (180 مليون ريال).',
          };
        }

        const totalBillion = Number(((stock.unitCostMillionSAR * quantity) / 1000).toFixed(2));
        if (s.budgetBillionSAR < totalBillion) {
          return { ok: false, message: `الرصيد غير كافٍ لشراء الدفعة (${totalBillion} مليار ريال).` };
        }

        const net = s.railways[targetNetworkId];
        if (!net) return { ok: false, message: 'يرجى اختيار شبكة قطارات سعودية صالحة.' };

        const addedDailyCap = stock.seats > 0 ? stock.seats * quantity * 6 : 0;
        const addedFreightMT = stock.freightTons > 0 ? Number((quantity * 0.45).toFixed(2)) : 0;

        const nextRailways = {
          ...s.railways,
          [targetNetworkId]: {
            ...net,
            fleetCount: net.fleetCount + quantity,
            designDailyCapacity: net.designDailyCapacity + addedDailyCap,
            dailyRidership:
              net.status === 'active'
                ? Math.min(net.designDailyCapacity + addedDailyCap, net.dailyRidership + Math.round(addedDailyCap * 0.55))
                : net.dailyRidership,
            freightMillionTonsYr: Number((net.freightMillionTonsYr + addedFreightMT).toFixed(2)),
            assignedModels: {
              ...net.assignedModels,
              [stock.model]: (net.assignedModels[stock.model] ?? 0) + quantity,
            },
          },
        };

        set({
          budgetBillionSAR: Number((s.budgetBillionSAR - totalBillion).toFixed(2)),
          railways: nextRailways,
          satisfactionPct: Math.min(99, s.satisfactionPct + 1),
          modalSplits: computeMultimodalSplits(s.highways, nextRailways, s.crossBorder),
          newsFeed: [
            `${formatArabicDate(s.year, s.monthIndex)}: توريد ${quantity} وحدات ${stock.manufacturer} (${stock.model}) بقيمة ${totalBillion} مليار ريال.`,
            ...s.newsFeed.slice(0, 14),
          ],
        });

        return { ok: true, message: `تم شراء ${quantity} وحدات ${stock.model} وإضافتها للأسطول.` };
      },

      certifyCrrcErtms: () => {
        const s = get();
        if (s.ertmsCertifiedCrrc) return { ok: false, message: 'تم اعتماد إشارات ERTMS مسبقاً.' };
        if (s.budgetBillionSAR < 0.18) return { ok: false, message: 'الرصيد غير كافٍ.' };
        set({
          budgetBillionSAR: Number((s.budgetBillionSAR - 0.18).toFixed(2)),
          ertmsCertifiedCrrc: true,
          newsFeed: [
            `${formatArabicDate(s.year, s.monthIndex)}: الهيئة العامة للنقل تعتمد توافق قطارات CRRC مع إشارات ERTMS-L2.`,
            ...s.newsFeed.slice(0, 14),
          ],
        });
        return { ok: true, message: 'اكتمل اعتماد توافق إشارات ERTMS لقطارات CRRC.' };
      },

      advanceCrossBorderDiplomacy: (projectId) => {
        const s = get();
        const cur = s.crossBorder[projectId];
        const def = crossBorderData.projects.find((p) => p.id === projectId);
        if (!cur || !def) return { ok: false, message: 'مشروع غير معروف.' };
        if (s.budgetBillionSAR < 0.25) {
          return { ok: false, message: 'تحتاج 250 مليون ريال لتمويل الدراسات الفنية والبيئية المشتركة.' };
        }

        const nextProgress = Math.min(100, cur.diplomacyProgress + 25);
        const nextEnv = true;
        const ready = nextProgress >= 85 && nextEnv;

        set({
          budgetBillionSAR: Number((s.budgetBillionSAR - 0.25).toFixed(2)),
          crossBorder: {
            ...s.crossBorder,
            [projectId]: {
              ...cur,
              diplomacyProgress: nextProgress,
              envCleared: nextEnv,
              status: ready && cur.status !== 'active' && cur.status !== 'under_construction' ? 'ready' : cur.status,
            },
          },
          newsFeed: [
            `${formatArabicDate(s.year, s.monthIndex)}: تقدم المفاوضات اللوجستية والبيئية مع ${def.country} إلى ${nextProgress}%.`,
            ...s.newsFeed.slice(0, 14),
          ],
        });

        return {
          ok: true,
          message: ready
            ? `اكتملت المصادقة الثنائية والبيئية لمشروع ${def.title} — جاهز للتنفيذ!`
            : `ارتفع التوافق الدبلوماسي والفني إلى ${nextProgress}%.`,
        };
      },

      startCrossBorderProject: (projectId) => {
        const s = get();
        const cur = s.crossBorder[projectId];
        const def = crossBorderData.projects.find((p) => p.id === projectId);
        if (!cur || !def) return { ok: false, message: 'مشروع غير موجود.' };
        if (cur.status !== 'ready') {
          return { ok: false, message: 'يتطلب المشروع استكمال المصادقة الدبلوماسية والبيئية أولاً.' };
        }

        const fin = contractorsData.financingModels.find((f) => f.id === s.selectedFinancingId);
        const epc = contractorsData.epcConsortia.find((e) => e.id === s.selectedEpcId);
        const saudiCapex = Number(
          (def.totalCostBillionSAR * (def.saudiSharePct / 100) * (epc?.costMultiplier ?? 1)).toFixed(2)
        );
        const upfront = Number((saudiCapex * (fin?.upfrontShare ?? 1)).toFixed(2));

        if (s.budgetBillionSAR < upfront) {
          return { ok: false, message: `الرصيد غير كافٍ لحصة المملكة الفورية (${upfront} مليار ريال).` };
        }

        const months = Math.max(8, Math.round(def.buildMonths * (epc?.timeMultiplier ?? 1)));
        const construction: ActiveConstruction = {
          id: `con-cb-${projectId}-${Date.now()}`,
          targetType: 'cross_border',
          targetId: projectId,
          title: def.title,
          totalMonths: months,
          remainingMonths: months,
          totalCapexBillionSAR: saudiCapex,
          upfrontPaidBillionSAR: upfront,
          annualPppFeeBillionSAR: Number((saudiCapex * (fin?.annualAvailabilityFeeShare ?? 0)).toFixed(2)),
          revenueKeepShare: fin?.revenueKeepShare ?? 1,
          localContentPct: epc?.localContentPct ?? 60,
          architectId: s.selectedArchitectId,
          epcId: s.selectedEpcId,
          financingId: s.selectedFinancingId,
        };

        set({
          budgetBillionSAR: Number((s.budgetBillionSAR - upfront).toFixed(2)),
          constructions: [...s.constructions, construction],
          crossBorder: {
            ...s.crossBorder,
            [projectId]: { ...cur, status: 'under_construction' },
          },
          newsFeed: [
            `${formatArabicDate(s.year, s.monthIndex)}: تدشين الأعمال الإنشائية لمشروع ${def.title} مع ${def.country}.`,
            ...s.newsFeed.slice(0, 14),
          ],
        });

        return { ok: true, message: `انطلق تنفيذ ${def.title} (${months} شهراً).` };
      },

      auctionStationNamingRight: () => {
        const s = get();
        if (s.namingRightsSoldCount >= 15) {
          return { ok: false, message: 'تم طرح كامل حقوق تسمية المحطات الـ 15 المعتمدة.' };
        }
        const nextCount = s.namingRightsSoldCount + 1;
        set({
          namingRightsSoldCount: nextCount,
          budgetBillionSAR: Number((s.budgetBillionSAR + 0.42).toFixed(2)),
          retailOccupancyPct: Math.min(94, s.retailOccupancyPct + 2),
          newsFeed: [
            `${formatArabicDate(s.year, s.monthIndex)}: بيع حقوق تسمية المحطة رقم ${nextCount}/15 في مترو الرياض بعائد فوري 420 مليون ريال.`,
            ...s.newsFeed.slice(0, 14),
          ],
        });
        return { ok: true, message: `تم توقيع عقد حقوق التسمية (${nextCount}/15) وإضافة 420 مليون ريال.` };
      },

      toggleJesrSmartPass: () =>
        set((s) => ({
          jesrSmartPassEnabled: !s.jesrSmartPassEnabled,
          satisfactionPct: Math.min(99, s.satisfactionPct + (!s.jesrSmartPassEnabled ? 2 : -1)),
        })),

      mitigateActiveCrisis: () => {
        const s = get();
        if (!s.activeCrisis || s.activeCrisis.mitigated) {
          return { ok: false, message: 'لا توجد أزمة نشطة تتطلب تدخلاً طارئاً.' };
        }
        if (s.budgetBillionSAR < 0.55) {
          return { ok: false, message: 'تحتاج 550 مليون ريال لنشر فرق الطوارئ والتحويل اللوجستي.' };
        }
        set({
          budgetBillionSAR: Number((s.budgetBillionSAR - 0.55).toFixed(2)),
          activeCrisis: { ...s.activeCrisis, mitigated: true },
          satisfactionPct: Math.min(99, s.satisfactionPct + 3),
          newsFeed: [
            `${formatArabicDate(s.year, s.monthIndex)}: غرفة العمليات السيادية تحتوي أزمة «${s.activeCrisis.title}» بكفاءة.`,
            ...s.newsFeed.slice(0, 14),
          ],
        });
        return { ok: true, message: 'تم تفعيل خطة الطوارئ واحتواء الأثر التشغيلي للأزمة.' };
      },

      tickMonth: () => {
        const s = get();
        if (!s.onboardingCompleted) return;
        if (s.year >= 2035) {
          set({ simSpeed: 0 });
          return;
        }

        const nextTotalMonths = s.totalMonthsElapsed + 1;
        const nextMonthIndex = (s.monthIndex + 1) % 12;
        const nextYear = s.monthIndex === 11 ? s.year + 1 : s.year;
        const yearsElapsed = nextTotalMonths / 12;
        const season = getSeasonContext(nextYear, nextMonthIndex);

        // 1. Advance active constructions
        const remainingConstructions: ActiveConstruction[] = [];
        const updatedAirports = { ...s.airports };
        const updatedRailways = { ...s.railways };
        const updatedCrossBorder = { ...s.crossBorder };
        const completionMessages: string[] = [];
        let newLocalContentAvg = s.avgLocalContentPct;
        let satisfactionDelta = 0;

        for (const c of s.constructions) {
          const left = c.remainingMonths - 1;
          if (left > 0) {
            remainingConstructions.push({ ...c, remainingMonths: left });
          } else {
            // Project completed!
            newLocalContentAvg = Number((newLocalContentAvg * 0.85 + c.localContentPct * 0.15).toFixed(1));
            satisfactionDelta += 4;
            completionMessages.push(
              `${formatArabicDate(nextYear, nextMonthIndex)}: افتتاح مشروع «${c.title}» رسمياً ودخوله الخدمة التشغيلية!`
            );

            if (c.targetType === 'airport') {
              const def = airportsData.airports.find((a) => a.iata === c.targetId);
              const cur = updatedAirports[c.targetId];
              if (cur && def) {
                updatedAirports[c.targetId] = {
                  ...cur,
                  underConstruction: false,
                  expansionCompleted: true,
                  displacedDailyPax: 0,
                  designCapacityM: def.expansion?.targetCapacityM ?? Number((cur.designCapacityM * 1.65).toFixed(1)),
                  cargoTons: cur.cargoTons + (def.expansion?.addedCargoTons ?? 40000),
                };
              }
            } else if (c.targetType === 'railway') {
              const def = railwaysData.railways.find((r) => r.id === c.targetId);
              const cur = updatedRailways[c.targetId];
              if (cur && def) {
                const expId = c.metadata?.expansionId as string | undefined;
                if (expId) {
                  const exp = def.expansionOptions?.find((e) => e.id === expId);
                  const addedFreight =
                    exp && 'addedFreightMillionTons' in exp && typeof exp.addedFreightMillionTons === 'number'
                      ? exp.addedFreightMillionTons
                      : 0;
                  updatedRailways[c.targetId] = {
                    ...cur,
                    completedExpansions: [...cur.completedExpansions, expId],
                    designDailyCapacity: cur.designDailyCapacity + (exp?.addedDailyCapacity ?? 0),
                    dailyRidership: cur.dailyRidership + Math.round((exp?.addedDailyCapacity ?? 0) * 0.65),
                    freightMillionTonsYr: Number((cur.freightMillionTonsYr + addedFreight).toFixed(1)),
                  };
                } else {
                  updatedRailways[c.targetId] = {
                    ...cur,
                    status: 'active',
                    fleetCount: Math.max(cur.fleetCount, 16),
                    dailyRidership: Math.round(def.designDailyCapacity * 0.58),
                    freightMillionTonsYr: def.freightMillionTonsYr,
                  };
                }
              }
            } else if (c.targetType === 'cross_border') {
              const cur = updatedCrossBorder[c.targetId];
              if (cur) {
                updatedCrossBorder[c.targetId] = { ...cur, status: 'active' };
              }
            }
          }
        }

        // 2. Dynamic Seasonal & Geopolitical Crisis Generator
        let nextCrisis = s.activeCrisis;
        if (nextCrisis) {
          if (nextCrisis.monthsRemaining <= 1) nextCrisis = null;
          else nextCrisis = { ...nextCrisis, monthsRemaining: nextCrisis.monthsRemaining - 1 };
        } else if (nextTotalMonths % 9 === 4) {
          const roll = (nextYear + nextMonthIndex) % 3;
          if (roll === 0) {
            const sandProtected = s.highways['hwy-10']?.appliedUpgrades.includes('shc-306');
            nextCrisis = {
              id: `crs-sand-${nextTotalMonths}`,
              title: 'عاصفة رملية كبرى على محور حرض – البطحاء والربع الخالي',
              description: 'زحف رمال كثيف يخفض الرؤية والسرعة على طريق 10 ومنافذ الشرق ما لم تفعل مصدات SHC 306.',
              severity: 'warning',
              affectedIds: ['hwy-10', 'hwy-85'],
              monthsRemaining: 2,
              mitigated: Boolean(sandProtected),
            };
          } else if (roll === 1) {
            const floodProtected =
              s.highways['esc-dhila']?.appliedUpgrades.includes('shc-302') &&
              s.highways['urb-jed']?.appliedUpgrades.includes('shc-302');
            nextCrisis = {
              id: `crs-flood-${nextTotalMonths}`,
              title: 'سيول غزيرة وتساقط صخور في عقبات السروات ومداخل تهامة',
              description: 'أمطار موسمية تختبر عبارات تصريف SHC 302 وكاميرات الرصد الذكية في عقبتي ضلع والهدا.',
              severity: 'critical',
              affectedIds: ['esc-dhila', 'esc-shaar', 'esc-hada', 'urb-jed'],
              monthsRemaining: 2,
              mitigated: Boolean(floodProtected),
            };
          } else {
            nextCrisis = {
              id: `crs-maritime-${nextTotalMonths}`,
              title: 'اضطراب ممرات الملاحة البحرية الإقليمية — طفرة ترانزيت بري',
              description: 'شركات الشحن العالمية تحوّل الحاويات نحو الجسر البري السعودي وطريق عُمان وقطار الخليج (+90% عوائد شحن).',
              severity: 'opportunity',
              affectedIds: ['hwy-40'],
              monthsRemaining: 3,
              mitigated: true,
            };
          }
        }

        // 3. Step BPR Highways & Airports
        const steppedHighways = stepHighwaysBPR(
          s.highways,
          updatedRailways,
          season,
          s.saherPolicy,
          s.nationalAiInspection,
          nextCrisis,
          yearsElapsed
        );

        const steppedAirports = stepAirports(updatedAirports, updatedRailways, season, yearsElapsed);

        // 4. Recompute Logit Modal Splits & Vision 2030 KPIs
        const nextSplits = computeMultimodalSplits(steppedHighways, updatedRailways, updatedCrossBorder);
        const nextKpis = computeVision2030KPIs(
          steppedHighways,
          steppedAirports,
          updatedRailways,
          updatedCrossBorder,
          s.saherPolicy,
          s.nationalAiInspection,
          newLocalContentAvg
        );

        // 5. Sovereign Monthly Cashflow Engine (Billion SAR)
        const baseSovereignAllocation = 3.75; // 45B SAR / 12 months
        const maritimeBoomMult = nextCrisis?.severity === 'opportunity' ? 1.85 : 1.0;

        const railFreightMT = Object.values(updatedRailways)
          .filter((r) => r.status === 'active')
          .reduce((acc, r) => acc + r.freightMillionTonsYr, 0);
        const railRevenue = (railFreightMT * 0.011 * maritimeBoomMult) + (s.retailOccupancyPct / 100) * 0.22 + s.namingRightsSoldCount * 0.012;

        const activeCbRevenue = crossBorderData.projects
          .filter((p) => updatedCrossBorder[p.id]?.status === 'active')
          .reduce((acc, p) => acc + (p.annualRevenueBillionSAR / 12) * maritimeBoomMult, 0);

        const causewayTolls = s.jesrSmartPassEnabled ? 0.14 : 0.11;
        const saherRevenue = s.saherPolicy === 'strict_ai_vision' ? 0.16 : s.saherPolicy === 'productivity_140' ? 0.19 : 0.12;

        const maintenanceOpex =
          (s.nationalAiInspection ? 0.78 : 1.02) +
          Object.values(updatedRailways).filter((r) => r.status === 'active').length * 0.09;

        const pppMonthlyFees =
          remainingConstructions.reduce((acc, c) => acc + c.annualPppFeeBillionSAR / 12, 0) + 0.15;

        const netMonthly = Number(
          (
            baseSovereignAllocation +
            railRevenue +
            activeCbRevenue +
            causewayTolls +
            saherRevenue -
            maintenanceOpex -
            pppMonthlyFees
          ).toFixed(2)
        );

        // 6. Update Public & Visitor Satisfaction
        const overloadedAirports = Object.values(steppedAirports).filter((a) => a.utilizationPct > 112).length;
        const totalDisplacedPax = Object.values(steppedAirports).reduce((acc, a) => acc + a.displacedDailyPax, 0);
        const criticalRoads = Object.values(steppedHighways).filter((h) => h.congestionLevel === 3).length;

        if (overloadedAirports >= 3 || criticalRoads >= 4) satisfactionDelta -= 1.2;
        else if (overloadedAirports <= 1 && criticalRoads <= 1) satisfactionDelta += 0.9;
        if (totalDisplacedPax > 50000) satisfactionDelta -= 1.8;
        if (nextCrisis && nextCrisis.severity === 'critical' && !nextCrisis.mitigated) satisfactionDelta -= 1.5;

        const nextSatisfaction = Math.round(
          Math.max(25, Math.min(99, s.satisfactionPct + satisfactionDelta))
        );

        set({
          year: nextYear,
          monthIndex: nextMonthIndex,
          totalMonthsElapsed: nextTotalMonths,
          budgetBillionSAR: Number((s.budgetBillionSAR + netMonthly).toFixed(2)),
          lastMonthlyNetBillionSAR: netMonthly,
          satisfactionPct: nextSatisfaction,
          avgLocalContentPct: newLocalContentAvg,
          highways: steppedHighways,
          airports: steppedAirports,
          railways: updatedRailways,
          crossBorder: updatedCrossBorder,
          constructions: remainingConstructions,
          modalSplits: nextSplits,
          kpis: nextKpis,
          activeCrisis: nextCrisis,
          newsFeed: [...completionMessages, ...s.newsFeed].slice(0, 16),
        });
      },

      resetCampaign: () => {
        const hw = buildInitialHighways();
        const ap = buildInitialAirports();
        const rl = buildInitialRailways();
        const cb = buildInitialCrossBorder();
        set({
          onboardingCompleted: false,
          year: 2026,
          monthIndex: 0,
          totalMonthsElapsed: 0,
          simSpeed: 1,
          budgetBillionSAR: 54.0,
          lastMonthlyNetBillionSAR: 3.15,
          satisfactionPct: 76,
          avgLocalContentPct: 52.6,
          namingRightsSoldCount: 3,
          retailOccupancyPct: 62,
          ertmsCertifiedCrrc: false,
          nationalAiInspection: false,
          saherPolicy: 'balanced_120',
          jesrSmartPassEnabled: false,
          highways: hw,
          airports: ap,
          railways: rl,
          crossBorder: cb,
          constructions: [],
          modalSplits: computeMultimodalSplits(hw, rl, cb),
          kpis: computeVision2030KPIs(hw, ap, rl, cb, 'balanced_120', false, 52.6),
          activeCrisis: null,
          selectedEntity: null,
          sheetDetent: 'collapsed',
          newsFeed: [
            'يناير 2026: إعادة ضبط الحملة السيادية — مطار المدينة عند 137% إشغال، وازدحام الرياض 43.7%.',
          ],
        });
      },
    }),
    {
      name: 'ksa-transit-sovereign-save-v1',
      storage: createJSONStorage(() => hybridIdbStorage),
      partialize: (state) => ({
        onboardingCompleted: state.onboardingCompleted,
        year: state.year,
        monthIndex: state.monthIndex,
        totalMonthsElapsed: state.totalMonthsElapsed,
        budgetBillionSAR: state.budgetBillionSAR,
        lastMonthlyNetBillionSAR: state.lastMonthlyNetBillionSAR,
        satisfactionPct: state.satisfactionPct,
        avgLocalContentPct: state.avgLocalContentPct,
        namingRightsSoldCount: state.namingRightsSoldCount,
        retailOccupancyPct: state.retailOccupancyPct,
        ertmsCertifiedCrrc: state.ertmsCertifiedCrrc,
        nationalAiInspection: state.nationalAiInspection,
        saherPolicy: state.saherPolicy,
        jesrSmartPassEnabled: state.jesrSmartPassEnabled,
        selectedArchitectId: state.selectedArchitectId,
        selectedEpcId: state.selectedEpcId,
        selectedFinancingId: state.selectedFinancingId,
        highways: state.highways,
        airports: state.airports,
        railways: state.railways,
        crossBorder: state.crossBorder,
        constructions: state.constructions,
        modalSplits: state.modalSplits,
        kpis: state.kpis,
        activeCrisis: state.activeCrisis,
        newsFeed: state.newsFeed,
        mapTheme: state.mapTheme,
      }),
    }
  )
);

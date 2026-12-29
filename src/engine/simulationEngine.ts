import airportsData from '../data/airports.json';
import highwaysData from '../data/highways.json';
import crossBorderData from '../data/crossBorder.json';
import type {
  ActiveCrisisEvent,
  AirportRuntimeState,
  CorridorModalSplit,
  CrossBorderRuntimeState,
  HighwayRuntimeState,
  RailwayRuntimeState,
  SaherPolicyMode,
  Vision2030KPIs,
} from '../types/game';

export interface SeasonContext {
  name: string;
  badgeColor: 'emerald' | 'gold' | 'cyan' | 'crimson';
  umrahHajjMultiplier: number;
  riyadhMultiplier: number;
  summerSouthMultiplier: number;
  alulaRedSeaMultiplier: number;
  nationalSurgeMultiplier: number;
}

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export function formatArabicDate(year: number, monthIndex: number): string {
  return `${ARABIC_MONTHS[monthIndex % 12]} ${year}`;
}

/**
 * Engine 5: Hijri / Gregorian Dynamic Season Calendar (2026 - 2034)
 * Approximates shifting lunar Ramadan & Hajj months across 2026-2034 plus Expo 2030 & World Cup 2034.
 */
export function getSeasonContext(year: number, monthIndex: number): SeasonContext {
  // Approximate Ramadan month shift (-11 days/yr: Feb/Mar in 2026 -> Dec/Jan by 2032)
  const ramadanMonth = ((2 - Math.floor((year - 2026) * 0.36)) % 12 + 12) % 12;
  const hajjMonth = (ramadanMonth + 3) % 12;

  if (year === 2034 && (monthIndex === 10 || monthIndex === 11)) {
    return {
      name: 'كأس العالم FIFA 2034 بالمملكة',
      badgeColor: 'gold',
      umrahHajjMultiplier: 1.25,
      riyadhMultiplier: 1.55,
      summerSouthMultiplier: 1.35,
      alulaRedSeaMultiplier: 1.45,
      nationalSurgeMultiplier: 1.42,
    };
  }

  if (year === 2030 && monthIndex >= 9) {
    return {
      name: 'إكسبو الرياض 2030 (42 مليون زيارة)',
      badgeColor: 'cyan',
      umrahHajjMultiplier: 1.15,
      riyadhMultiplier: 1.48,
      summerSouthMultiplier: 1.1,
      alulaRedSeaMultiplier: 1.25,
      nationalSurgeMultiplier: 1.22,
    };
  }

  if (monthIndex === hajjMonth) {
    return {
      name: 'موسم الحج وتفويج المشاعر (1.71M حاج)',
      badgeColor: 'gold',
      umrahHajjMultiplier: 1.52,
      riyadhMultiplier: 1.05,
      summerSouthMultiplier: 1.08,
      alulaRedSeaMultiplier: 1.05,
      nationalSurgeMultiplier: 1.16,
    };
  }

  if (monthIndex === ramadanMonth) {
    return {
      name: 'ذروة رمضان والعمرة (18M+ معتمر)',
      badgeColor: 'gold',
      umrahHajjMultiplier: 1.42,
      riyadhMultiplier: 1.12,
      summerSouthMultiplier: 1.02,
      alulaRedSeaMultiplier: 1.05,
      nationalSurgeMultiplier: 1.14,
    };
  }

  if (monthIndex === 6 || monthIndex === 7) {
    return {
      name: 'صيف عسير والباحة والضباب الجبلي',
      badgeColor: 'emerald',
      umrahHajjMultiplier: 1.06,
      riyadhMultiplier: 0.96,
      summerSouthMultiplier: 1.38,
      alulaRedSeaMultiplier: 1.1,
      nationalSurgeMultiplier: 1.05,
    };
  }

  if (monthIndex === 10 || monthIndex === 11 || monthIndex === 0) {
    return {
      name: 'موسم الرياض وشتاء العلا',
      badgeColor: 'cyan',
      umrahHajjMultiplier: 1.12,
      riyadhMultiplier: 1.24,
      summerSouthMultiplier: 1.0,
      alulaRedSeaMultiplier: 1.36,
      nationalSurgeMultiplier: 1.08,
    };
  }

  return {
    name: 'التشغيل القياسي للشبكة الوطنية',
    badgeColor: 'emerald',
    umrahHajjMultiplier: 1.0,
    riyadhMultiplier: 1.0,
    summerSouthMultiplier: 1.0,
    alulaRedSeaMultiplier: 1.0,
    nationalSurgeMultiplier: 1.0,
  };
}

/**
 * Engine 4: Multimodal Multinomial Logit Choice Engine
 * Computes dynamic passenger/freight split across Road, Rail, and Air.
 */
export function computeMultimodalSplits(
  highways: Record<string, HighwayRuntimeState>,
  railways: Record<string, RailwayRuntimeState>,
  crossBorder: Record<string, CrossBorderRuntimeState>
): CorridorModalSplit[] {
  const logit = (uRoad: number, uRail: number, uAir: number, railAvailable: boolean) => {
    const eRoad = Math.exp(uRoad);
    const eRail = railAvailable ? Math.exp(uRail) : 0;
    const eAir = Math.exp(uAir);
    const sum = eRoad + eRail + eAir;
    const roadPct = Math.round((eRoad / sum) * 100);
    const railPct = railAvailable ? Math.round((eRail / sum) * 100) : 0;
    const airPct = Math.max(0, 100 - roadPct - railPct);
    return { roadPct, railPct, airPct };
  };

  // 1. Riyadh <-> Jeddah / Makkah
  const hwy40Vc = highways['hwy-40']?.vcRatio ?? 1.0;
  const landbridgeActive = railways['rail-landbridge']?.status === 'active';
  const s1 = logit(
    -0.42 * (9.5 * hwy40Vc) - 0.8 + 0.9,
    -0.42 * 4.2 - 0.9 + 2.35,
    -0.42 * 3.6 - 1.55 + 1.85,
    landbridgeActive
  );

  // 2. Makkah <-> Jeddah <-> Madinah (Haramain HSR corridor)
  const hhrActive = railways['rail-hhr']?.status === 'active';
  const hhrFleetBoost = (railways['rail-hhr']?.fleetCount ?? 35) >= 50 ? 0.55 : 0;
  const hwy15Vc = highways['hwy-15']?.vcRatio ?? 1.0;
  const s2 = logit(
    -0.45 * (4.4 * hwy15Vc) - 0.5 + 0.85,
    -0.45 * 2.0 - 0.75 + 2.4 + hhrFleetBoost,
    -0.45 * 3.1 - 1.4 + 1.4,
    hhrActive
  );

  // 3. Riyadh <-> Dammam
  const sarEastFleet = railways['rail-sar-east']?.fleetCount ?? 15;
  const s3 = logit(
    -0.45 * (4.1 * hwy40Vc) - 0.45 + 1.0,
    -0.45 * (sarEastFleet >= 30 ? 2.6 : 3.4) - 0.6 + (sarEastFleet >= 30 ? 2.25 : 1.55),
    -0.45 * 3.1 - 1.35 + 1.5,
    true
  );

  // 4. Riyadh <-> Doha (Cross-Border HSR vs Air vs Salwa Road)
  const qatarHsrActive = crossBorder['cb-qatar-hsr']?.status === 'active';
  const s4 = logit(
    -0.45 * 6.4 - 0.55 + 0.8,
    -0.45 * 2.05 - 0.95 + 2.65,
    -0.45 * 3.7 - 1.6 + 1.9,
    qatarHsrActive
  );

  return [
    { id: 'cor-ruh-jed', label: 'الرياض ↔ جدة / مكة', ...s1 },
    { id: 'cor-mak-med', label: 'مكة ↔ جدة ↔ المدينة', ...s2 },
    { id: 'cor-ruh-dmm', label: 'الرياض ↔ الدمام', ...s3 },
    { id: 'cor-ruh-doh', label: 'الرياض ↔ الدوحة', ...s4 },
  ];
}

/**
 * Engine 1: BPR Traffic Engine + Bottleneck Spillover + Rail Freight Truck Removal (15t = 1 truck)
 * v = v0 / (1 + 0.15 * (V / C)^4)
 */
export function stepHighwaysBPR(
  prevHighways: Record<string, HighwayRuntimeState>,
  railways: Record<string, RailwayRuntimeState>,
  season: SeasonContext,
  saherPolicy: SaherPolicyMode,
  nationalAiInspection: boolean,
  activeCrisis: ActiveCrisisEvent | null,
  yearsElapsed: number
): Record<string, HighwayRuntimeState> {
  const totalRailFreightMT = Object.values(railways)
    .filter((r) => r.status === 'active')
    .reduce((acc, r) => acc + r.freightMillionTonsYr, 0);

  // Above 30M baseline tons, every 15 tons removes 1 truck trip/yr
  const extraRailFreightMT = Math.max(0, totalRailFreightMT - 30.0);
  const nationalTruckReliefFactor = Math.min(0.28, extraRailFreightMT * 0.0042);

  const growthFactor = 1 + yearsElapsed * 0.026; // 2.6% annual demographic/tourism traffic growth

  const rawVolumes: Record<string, number> = {};
  const capacities: Record<string, number> = {};

  for (const def of highwaysData.highways) {
    const state = prevHighways[def.id];
    if (!state) continue;

    let baseLaneCap = def.terrainType === 'mountain' ? 1420 : def.terrainType === 'urban' ? 1850 : 1720;
    if (state.appliedUpgrades.includes('shc-304')) baseLaneCap *= 1.1;
    if (state.appliedUpgrades.includes('shc-801')) baseLaneCap *= 1.15;

    const healthPenalty = state.pavementHealthPct < 65 ? 0.86 : 1.0;
    const totalCap = Math.round(state.lanesPerDir * baseLaneCap * healthPenalty);
    capacities[def.id] = totalCap;

    let seasonalMult = season.nationalSurgeMultiplier;
    if (['urb-mak', 'urb-med', 'urb-jed', 'hwy-15', 'esc-hada'].includes(def.id)) {
      seasonalMult = Math.max(seasonalMult, season.umrahHajjMultiplier);
    }
    if (['urb-ruh', 'hwy-40', 'hwy-65'].includes(def.id)) {
      seasonalMult = Math.max(seasonalMult, season.riyadhMultiplier);
    }
    if (['esc-shaar', 'esc-dhila', 'esc-baha'].includes(def.id)) {
      seasonalMult = Math.max(seasonalMult, season.summerSouthMultiplier);
    }

    // Direct Metro / HSR relief on urban & intercity corridors
    let railRelief = 0;
    if (def.id === 'urb-ruh') {
      const rm = railways['rail-riyadh-metro'];
      if (rm?.completedExpansions.includes('exp-rm-94trains')) railRelief += 0.14;
      if (rm?.completedExpansions.includes('exp-rm-line7')) railRelief += 0.18;
      if (railways['rail-qiddiya']?.status === 'active') railRelief += 0.09;
    }
    if (def.id === 'urb-jed') {
      if (railways['rail-jeddah-metro']?.status === 'active') railRelief += 0.24;
      if (railways['rail-hhr']?.completedExpansions.includes('exp-hhr-talgo20')) railRelief += 0.1;
    }
    if (def.id === 'urb-mak' && railways['rail-makkah-metro']?.status === 'active') {
      railRelief += 0.36;
    }
    if (def.id === 'urb-dmm' && railways['rail-dammam-metro']?.status === 'active') {
      railRelief += 0.27;
    }
    if (def.id === 'hwy-40' && railways['rail-landbridge']?.status === 'active') {
      railRelief += 0.29;
    }

    const truckFreightRelief = (def.heavyTruckSharePct / 100) * nationalTruckReliefFactor * 2.1;
    const totalRelief = Math.min(0.55, railRelief + truckFreightRelief);

    let crisisMult = 1.0;
    if (activeCrisis && activeCrisis.affectedIds.includes(def.id) && !activeCrisis.mitigated) {
      crisisMult = 1.28;
    }

    rawVolumes[def.id] = Math.round(
      def.hourlyVolumePerDir * growthFactor * seasonalMult * (1 - totalRelief) * crisisMult
    );
  }

  // Second pass: Bottleneck Spillover (expanding one link without junctions or overloaded neighbors spills excess V-C)
  const nextState: Record<string, HighwayRuntimeState> = {};

  for (const def of highwaysData.highways) {
    const prev = prevHighways[def.id];
    if (!prev) continue;

    let volume = rawVolumes[def.id];
    let spilloverFrom: string | null = null;

    for (const neighborId of def.connectedIds) {
      const nVol = rawVolumes[neighborId] ?? 0;
      const nCap = capacities[neighborId] ?? 1;
      const neighborState = prevHighways[neighborId];
      if (nVol > nCap * 1.03 && !prev.junctionsUpgraded) {
        const excess = nVol - nCap;
        const addedSpill = Math.round(excess * 0.26);
        if (addedSpill > 180) {
          volume += addedSpill;
          spilloverFrom = neighborState ? neighborId : null;
        }
      }
    }

    const cap = capacities[def.id];
    const vcRatio = Number((volume / Math.max(1, cap)).toFixed(2));

    let v0 = def.freeFlowSpeedKmh;
    if (saherPolicy === 'strict_ai_vision' && v0 > 120) v0 = 120;
    if (saherPolicy === 'productivity_140' && def.terrainType === 'intercity') v0 = 140;

    // BPR Formula: v = v0 / (1 + 0.15 * (V/C)^4)
    const actualSpeedKmh = Math.max(
      18,
      Math.round(v0 / (1 + 0.15 * Math.pow(vcRatio, 4)))
    );

    // Asphalt wear from 45-ton heavy trucks & +50C summer heat
    let monthlyWear = 0.08 + (def.heavyTruckSharePct / 100) * 0.18 + (vcRatio > 1 ? 0.12 : 0);
    if (prev.appliedUpgrades.includes('shc-304')) monthlyWear *= 0.72;
    if (prev.appliedUpgrades.includes('shc-302')) monthlyWear *= 0.82;
    if (nationalAiInspection) monthlyWear *= 0.75;

    const pavementHealthPct = Math.max(
      42,
      Number((prev.pavementHealthPct - monthlyWear).toFixed(1))
    );

    let congestionLevel: 0 | 1 | 2 | 3 = 0;
    if (vcRatio >= 1.08) congestionLevel = 3;
    else if (vcRatio >= 0.82) congestionLevel = 2;
    else if (vcRatio >= 0.55) congestionLevel = 1;

    nextState[def.id] = {
      ...prev,
      effectiveCapacityPerDir: cap,
      currentVolumePerDir: volume,
      vcRatio,
      actualSpeedKmh,
      pavementHealthPct,
      congestionLevel,
      spilloverFrom,
    };
  }

  return nextState;
}

/**
 * Engine 3: Airport Saturation & Full Closure vs. Phased Expansion Engine
 */
export function stepAirports(
  prevAirports: Record<string, AirportRuntimeState>,
  railways: Record<string, RailwayRuntimeState>,
  season: SeasonContext,
  yearsElapsed: number
): Record<string, AirportRuntimeState> {
  const growthFactor = 1 + yearsElapsed * 0.052; // Fast Saudi aviation growth toward 2030
  const diversionBonusLoads: Record<string, number> = {};

  // First pass: calculate displaced demand from airports under construction
  for (const def of airportsData.airports) {
    const st = prevAirports[def.iata];
    if (!st || !st.underConstruction) continue;

    const openRatio = st.upgradeMode === 'phased' ? 0.45 : 0.0;
    const rawDemandM = def.annualPassengersM * growthFactor;
    const openCapM = st.designCapacityM * openRatio;
    const displacedAnnualM = Math.max(0, rawDemandM - openCapM);

    if (st.diversionEnabled && def.diversionTargets.length > 0) {
      const sharePerTarget = (displacedAnnualM * 0.78) / def.diversionTargets.length;
      for (const targetIata of def.diversionTargets) {
        diversionBonusLoads[targetIata] = (diversionBonusLoads[targetIata] ?? 0) + sharePerTarget;
      }
    }
  }

  const nextAirports: Record<string, AirportRuntimeState> = {};

  for (const def of airportsData.airports) {
    const prev = prevAirports[def.iata];
    if (!prev) continue;

    let seasonMult = season.nationalSurgeMultiplier;
    if (['JED', 'MED', 'TIF'].includes(def.iata)) {
      seasonMult = Math.max(seasonMult, season.umrahHajjMultiplier);
    }
    if (def.iata === 'RUH') {
      seasonMult = Math.max(seasonMult, season.riyadhMultiplier);
    }
    if (['AHB', 'ABT', 'BHH', 'GIZ'].includes(def.iata)) {
      seasonMult = Math.max(seasonMult, season.summerSouthMultiplier);
    }
    if (['ULH', 'RSI', 'EJH', 'NUM'].includes(def.iata)) {
      seasonMult = Math.max(seasonMult, season.alulaRedSeaMultiplier);
    }

    // High-speed rail competition slightly relieves domestic short-haul flights
    let hsrRelief = 0;
    if ((def.iata === 'JED' || def.iata === 'MED') && railways['rail-hhr']?.fleetCount >= 50) {
      hsrRelief += 0.06;
    }

    const baseDemandM =
      def.annualPassengersM * growthFactor * seasonMult * (1 - hsrRelief) +
      (diversionBonusLoads[def.iata] ?? 0);

    const openRatio = prev.underConstruction
      ? prev.upgradeMode === 'phased'
        ? 0.45
        : 0.05
      : 1.0;

    const effectiveCapacityM = Math.max(0.1, Number((prev.designCapacityM * openRatio).toFixed(2)));
    const utilizationPct = prev.underConstruction && prev.upgradeMode === 'full_closure'
      ? 0
      : Math.round((baseDemandM / effectiveCapacityM) * 100);

    let displacedDailyPax = 0;
    if (prev.underConstruction) {
      const displacedFraction = prev.upgradeMode === 'phased' ? 0.55 : 1.0;
      const unmitigatedFraction = prev.diversionEnabled ? 0.22 : 1.0;
      displacedDailyPax = Math.round(def.dailyPassengers * displacedFraction * unmitigatedFraction);
    }

    nextAirports[def.iata] = {
      ...prev,
      currentDemandM: Number(baseDemandM.toFixed(2)),
      effectiveCapacityM,
      utilizationPct,
      displacedDailyPax,
    };
  }

  return nextAirports;
}

/**
 * Engine 6: Vision 2030 & NTLS 5 Official KPIs Calculator
 */
export function computeVision2030KPIs(
  highways: Record<string, HighwayRuntimeState>,
  airports: Record<string, AirportRuntimeState>,
  railways: Record<string, RailwayRuntimeState>,
  crossBorder: Record<string, CrossBorderRuntimeState>,
  saherPolicy: SaherPolicyMode,
  nationalAiInspection: boolean,
  avgLocalContentPct: number
): Vision2030KPIs {
  const hwyList = Object.values(highways);
  const avgHealth =
    hwyList.reduce((acc, h) => acc + h.pavementHealthPct, 0) / Math.max(1, hwyList.length);
  const avgVc = hwyList.reduce((acc, h) => acc + h.vcRatio, 0) / Math.max(1, hwyList.length);
  const totalShcUpgrades = hwyList.reduce((acc, h) => acc + h.appliedUpgrades.length, 0);

  // 1. Global Road Quality Rank (Baseline 14 -> Target <= 6)
  const rawQualityRank = Math.round(
    16 - (avgHealth - 75) * 0.28 - totalShcUpgrades * 0.35 - (nationalAiInspection ? 2.2 : 0) + Math.max(0, avgVc - 0.85) * 4
  );
  const roadQualityRank = Math.max(1, Math.min(25, rawQualityRank));

  // 2. Fatalities per 100,000 population (Baseline 11.8 -> Target < 5.0)
  const safetyUpgradesCount = hwyList.filter(
    (h) =>
      h.appliedUpgrades.includes('shc-304') ||
      h.appliedUpgrades.includes('shc-306') ||
      h.appliedUpgrades.includes('shc-801')
  ).length;

  const totalRailFreightMT = Object.values(railways)
    .filter((r) => r.status === 'active')
    .reduce((acc, r) => acc + r.freightMillionTonsYr, 0);

  let fatalities =
    11.8 -
    safetyUpgradesCount * 0.42 -
    (nationalAiInspection ? 0.9 : 0) -
    Math.min(2.2, (totalRailFreightMT - 30) * 0.035);

  if (saherPolicy === 'strict_ai_vision') fatalities -= 1.65;
  if (saherPolicy === 'productivity_140') fatalities += 0.75;

  const fatalitiesPer100k = Number(Math.max(2.6, fatalities).toFixed(1));

  // 3. World Bank LPI Rank (Baseline #38 -> Target <= 10)
  const activeCrossBorderLpi = crossBorderData.projects
    .filter((p) => crossBorder[p.id]?.status === 'active')
    .reduce((acc, p) => acc + p.lpiBoost, 0);

  const landbridgeBonus = railways['rail-landbridge']?.status === 'active' ? 9 : 0;
  const rawLpiRank = Math.round(
    38 - activeCrossBorderLpi - landbridgeBonus - Math.min(6, (totalRailFreightMT - 30) * 0.12)
  );
  const lpiRank = Math.max(3, Math.min(45, rawLpiRank));

  // 4. Aviation Capacity & Air Cargo (Baseline ~143M design / 140.9M pax & 1.18M tons -> Target 330M & 4.5M tons)
  const aviationCapacityM = Number(
    Object.values(airports)
      .reduce((acc, a) => acc + a.designCapacityM, 0)
      .toFixed(1)
  );
  const airCargoMillionTons = Number(
    (
      Object.values(airports).reduce((acc, a) => acc + a.cargoTons, 0) / 1_000_000
    ).toFixed(2)
  );

  // 5. CO2 Saved (Baseline 0.364M tons from 30M rail freight + electrified metros)
  const activeMetros = Object.values(railways).filter(
    (r) => r.status === 'active' && (r.id.includes('metro') || r.id === 'rail-hhr')
  ).length;
  const co2SavedMillionTons = Number(
    (totalRailFreightMT * 0.0122 + activeMetros * 0.24).toFixed(2)
  );

  // Composite NTLS Readiness Score (0 - 100%)
  const s1 = Math.min(100, Math.max(0, ((18 - roadQualityRank) / (18 - 6)) * 100));
  const s2 = Math.min(100, Math.max(0, ((12.5 - fatalitiesPer100k) / (12.5 - 4.9)) * 100));
  const s3 = Math.min(100, Math.max(0, ((40 - lpiRank) / (40 - 10)) * 100));
  const s4 = Math.min(100, Math.max(0, (aviationCapacityM / 330) * 100));
  const s5 = Math.min(100, Math.max(0, (avgLocalContentPct / 70) * 50 + (co2SavedMillionTons / 2.5) * 50));

  const overallReadinessPct = Math.round((s1 + s2 + s3 + s4 + s5) / 5);

  return {
    roadQualityRank,
    fatalitiesPer100k,
    lpiRank,
    aviationCapacityM,
    airCargoMillionTons,
    localContentPct: Math.round(avgLocalContentPct),
    co2SavedMillionTons,
    overallReadinessPct,
  };
}

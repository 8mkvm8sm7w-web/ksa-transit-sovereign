import airportsData from '../data/airports.json';
import highwaysData from '../data/highways.json';
import crossBorderData from '../data/crossBorder.json';
import type {
  ActiveCrisisEvent,
  AirportRuntimeState,
  CorridorModalSplit,
  CrossBorderRuntimeState,
  DecadeVisionProgram,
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

const DECADE_THEMES = [
  {
    titleSuffix: 'الربط القاري واللوجستيات الذكية',
    megaEvent: 'معرض التقنية القاري وقمة القارات الثلاث',
  },
  {
    titleSuffix: 'عصر الماغليف والهايبرلوب الأخضر',
    megaEvent: 'الأولمبياد العالمي بالمملكة (65 مليون زائر)',
  },
  {
    titleSuffix: 'المدن المليونية والطيران العمودي eVTOL',
    megaEvent: 'مهرجان البحر الأحمر والصحراء العالمي',
  },
  {
    titleSuffix: 'محور الطاقة النظيفة والفضاء المداري',
    megaEvent: 'إكسبو المستقبل المداري بالرياض ونيوم',
  },
  {
    titleSuffix: 'عاصمة التجارة الأرضية والمدارية',
    megaEvent: 'كأس القارات المئوي والملتقى الحضاري العالمي',
  },
];

/**
 * Procedural 10-Year National Vision Generator (2030 -> 2040 -> 2050 ... -> 3500!)
 */
export function getActiveDecadeVision(year: number): DecadeVisionProgram {
  if (year <= 2030) {
    return {
      decadeYear: 2030,
      title: 'رؤية المملكة 2030 — الاستراتيجية الوطنية للنقل (NTLS)',
      theme: 'تحويل المملكة لمركز لوجستي عالمي يربط القارات الثلاث واستضافة إكسبو 2030',
      megaEventName: 'إكسبو الرياض 2030 (42 مليون زيارة)',
      targetAviationM: 330,
      targetRailFreightMT: 85,
      grantBillionSAR: 35,
    };
  }
  if (year <= 2040) {
    return {
      decadeYear: 2040,
      title: 'رؤية المملكة 2040 — الربط الأوروبي الأفريقي والهايبرلوب',
      theme: 'ما بعد مونديال 2034: مد الجسور البحرية لمصر وأفريقيا والقطار السريع حتى قلب أوروبا',
      megaEventName: 'أولمبياد الرياض–نيوم 2040 وكأس العالم 2034',
      targetAviationM: 480,
      targetRailFreightMT: 160,
      grantBillionSAR: 55,
    };
  }

  const decadeYear = Math.min(3500, Math.ceil(year / 10) * 10);
  const decadeIndex = Math.max(0, Math.floor((decadeYear - 2040) / 10));
  const template = DECADE_THEMES[decadeIndex % DECADE_THEMES.length];

  return {
    decadeYear,
    title: `رؤية المملكة ${decadeYear} — ${template.titleSuffix}`,
    theme: `استيعاب النمو السكاني والاقتصادي لعقد ${decadeYear} ومضاعفة الطاقة القارية والمدارية`,
    megaEventName: `${template.megaEvent} (${decadeYear})`,
    targetAviationM: Math.round(480 + decadeIndex * 110),
    targetRailFreightMT: Math.round(160 + decadeIndex * 45),
    grantBillionSAR: Math.min(250, 55 + decadeIndex * 12),
  };
}

/**
 * Engine 5: Hijri / Gregorian Dynamic Season & Future Mega-Events Calendar (2026 - 3500 AD)
 */
export function getSeasonContext(year: number, monthIndex: number): SeasonContext {
  const ramadanMonth = (((2 - Math.floor((year - 2026) * 0.36)) % 12) + 12) % 12;
  const hajjMonth = (ramadanMonth + 3) % 12;
  const vision = getActiveDecadeVision(year);

  // Future escalating crowd multiplier as global tourism & events scale up over decades
  const centuryEventScale = 1 + Math.min(1.6, Math.max(0, year - 2030) * 0.008);

  if (year === 2034 && (monthIndex === 10 || monthIndex === 11)) {
    return {
      name: 'كأس العالم FIFA 2034 بالمملكة',
      badgeColor: 'gold',
      umrahHajjMultiplier: 1.28,
      riyadhMultiplier: 1.58,
      summerSouthMultiplier: 1.38,
      alulaRedSeaMultiplier: 1.48,
      nationalSurgeMultiplier: 1.45,
    };
  }

  if (year === 2030 && monthIndex >= 9) {
    return {
      name: 'إكسبو الرياض 2030 (42 مليون زيارة)',
      badgeColor: 'cyan',
      umrahHajjMultiplier: 1.18,
      riyadhMultiplier: 1.5,
      summerSouthMultiplier: 1.12,
      alulaRedSeaMultiplier: 1.28,
      nationalSurgeMultiplier: 1.25,
    };
  }

  // Every 5 years (2035, 2040, 2045... up to 3500) hosts a massive Global Mega-Event in Q4!
  if (year >= 2035 && year % 5 === 0 && (monthIndex === 9 || monthIndex === 10)) {
    return {
      name: `فعالية القرن الكبرى: ${vision.megaEventName}`,
      badgeColor: 'gold',
      umrahHajjMultiplier: Number((1.25 * centuryEventScale).toFixed(2)),
      riyadhMultiplier: Number((1.52 * centuryEventScale).toFixed(2)),
      summerSouthMultiplier: Number((1.28 * centuryEventScale).toFixed(2)),
      alulaRedSeaMultiplier: Number((1.42 * centuryEventScale).toFixed(2)),
      nationalSurgeMultiplier: Number((1.35 * centuryEventScale).toFixed(2)),
    };
  }

  if (monthIndex === hajjMonth) {
    return {
      name: year >= 2040 ? `موسم الحج المليوني الذكي (${year})` : 'موسم الحج وتفويج المشاعر',
      badgeColor: 'gold',
      umrahHajjMultiplier: Number((1.52 * Math.min(1.45, centuryEventScale)).toFixed(2)),
      riyadhMultiplier: 1.08,
      summerSouthMultiplier: 1.1,
      alulaRedSeaMultiplier: 1.08,
      nationalSurgeMultiplier: 1.18,
    };
  }

  if (monthIndex === ramadanMonth) {
    return {
      name: 'ذروة رمضان والعمرة المليونية',
      badgeColor: 'gold',
      umrahHajjMultiplier: Number((1.42 * Math.min(1.4, centuryEventScale)).toFixed(2)),
      riyadhMultiplier: 1.14,
      summerSouthMultiplier: 1.04,
      alulaRedSeaMultiplier: 1.08,
      nationalSurgeMultiplier: 1.15,
    };
  }

  if (monthIndex === 6 || monthIndex === 7) {
    return {
      name: 'موسم صيف عسير والباحة والسياحة الجبلية',
      badgeColor: 'emerald',
      umrahHajjMultiplier: 1.08,
      riyadhMultiplier: 0.98,
      summerSouthMultiplier: Number((1.38 * Math.min(1.4, centuryEventScale)).toFixed(2)),
      alulaRedSeaMultiplier: 1.14,
      nationalSurgeMultiplier: 1.07,
    };
  }

  if (monthIndex === 10 || monthIndex === 11 || monthIndex === 0) {
    return {
      name: `موسم الرياض العالمي وشتاء العلا (${year})`,
      badgeColor: 'cyan',
      umrahHajjMultiplier: 1.14,
      riyadhMultiplier: Number((1.26 * Math.min(1.45, centuryEventScale)).toFixed(2)),
      summerSouthMultiplier: 1.02,
      alulaRedSeaMultiplier: Number((1.38 * Math.min(1.45, centuryEventScale)).toFixed(2)),
      nationalSurgeMultiplier: 1.1,
    };
  }

  return {
    name: `التشغيل القياسي — عقد ${vision.decadeYear}`,
    badgeColor: 'emerald',
    umrahHajjMultiplier: 1.0,
    riyadhMultiplier: 1.0,
    summerSouthMultiplier: 1.0,
    alulaRedSeaMultiplier: 1.0,
    nationalSurgeMultiplier: 1.0,
  };
}

/**
 * Engine 4: Multimodal Multinomial Logit Choice Engine (including Europe & Cairo corridors)
 */
export function computeMultimodalSplits(
  highways: Record<string, HighwayRuntimeState>,
  railways: Record<string, RailwayRuntimeState>,
  crossBorder: Record<string, CrossBorderRuntimeState>,
  unlockedTech: string[] = []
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

  const maglevBoost =
    (unlockedTech.includes('tech-maglev-600') ? 0.65 : 0) +
    (unlockedTech.includes('tech-vacuum-hyperloop') ? 1.05 : 0);

  const hwy40Vc = highways['hwy-40']?.vcRatio ?? 1.0;
  const landbridgeActive = railways['rail-landbridge']?.status === 'active';
  const s1 = logit(
    -0.42 * (9.5 * hwy40Vc) - 0.8 + 0.9,
    -0.42 * 4.2 - 0.9 + 2.35 + maglevBoost,
    -0.42 * 3.6 - 1.55 + 1.85,
    landbridgeActive
  );

  const hhrActive = railways['rail-hhr']?.status === 'active';
  const hhrFleetBoost = (railways['rail-hhr']?.fleetCount ?? 35) >= 50 ? 0.55 : 0;
  const hwy15Vc = highways['hwy-15']?.vcRatio ?? 1.0;
  const s2 = logit(
    -0.45 * (4.4 * hwy15Vc) - 0.5 + 0.85,
    -0.45 * 2.0 - 0.75 + 2.4 + hhrFleetBoost + maglevBoost,
    -0.45 * 3.1 - 1.4 + 1.4,
    hhrActive
  );

  const egyptBridgeActive = crossBorder['cb-egypt-bridge']?.status === 'active';
  const s3 = logit(
    egyptBridgeActive ? -0.9 : -3.2,
    -0.4 + maglevBoost,
    -1.1,
    egyptBridgeActive
  );

  const europeRailActive =
    crossBorder['cb-europe-imec-rail']?.status === 'active' ||
    crossBorder['cb-turkey-europe-express']?.status === 'active';
  const s4 = logit(-2.8, -0.55 + maglevBoost, -0.75, europeRailActive);

  return [
    { id: 'cor-ruh-jed', label: 'الرياض ↔ جدة / مكة', ...s1 },
    { id: 'cor-mak-med', label: 'مكة ↔ جدة ↔ المدينة', ...s2 },
    { id: 'cor-ksa-cai', label: 'نيوم/تبوك ↔ شرم الشيخ والقاهرة', ...s3 },
    { id: 'cor-ksa-eur', label: 'الرياض ↔ أثينا وروما وأوروبا', ...s4 },
  ];
}

/**
 * Engine 1: BPR Traffic Engine + Escalating Future Congestion + Future Tech Relief
 */
export function stepHighwaysBPR(
  prevHighways: Record<string, HighwayRuntimeState>,
  railways: Record<string, RailwayRuntimeState>,
  season: SeasonContext,
  saherPolicy: SaherPolicyMode,
  nationalAiInspection: boolean,
  activeCrisis: ActiveCrisisEvent | null,
  yearsElapsed: number,
  unlockedTech: string[] = [],
  activeTravelPactsCount = 0
): Record<string, HighwayRuntimeState> {
  const totalRailFreightMT = Object.values(railways)
    .filter((r) => r.status === 'active')
    .reduce((acc, r) => acc + r.freightMillionTonsYr, 0);

  const extraRailFreightMT = Math.max(0, totalRailFreightMT - 30.0);
  const nationalTruckReliefFactor = Math.min(0.34, extraRailFreightMT * 0.0038);

  // Dynamic future congestion growth across decades/centuries + extra cross-border travel demand!
  const decadeGrowth =
    yearsElapsed <= 30
      ? 1 + yearsElapsed * 0.034
      : 2.02 + Math.log1p(yearsElapsed - 30) * 0.55;
  const travelBoomFactor = 1 + activeTravelPactsCount * 0.035;
  const growthFactor = decadeGrowth * travelBoomFactor;

  const hasSolarAutonomous = unlockedTech.includes('tech-autonomous-platoon');
  const hasEvtol = unlockedTech.includes('tech-evtol-skies');
  const hasMaglev = unlockedTech.includes('tech-maglev-600');
  const hasHyperloop = unlockedTech.includes('tech-vacuum-hyperloop');
  const hasWeatherDome = unlockedTech.includes('tech-weather-shield');

  const rawVolumes: Record<string, number> = {};
  const capacities: Record<string, number> = {};

  for (const def of highwaysData.highways) {
    const state = prevHighways[def.id];
    if (!state) continue;

    let baseLaneCap =
      def.terrainType === 'mountain' ? 1420 : def.terrainType === 'urban' ? 1850 : 1720;
    if (state.appliedUpgrades.includes('shc-304')) baseLaneCap *= 1.1;
    if (state.appliedUpgrades.includes('shc-801')) baseLaneCap *= 1.15;
    if (hasSolarAutonomous) baseLaneCap *= 1.28;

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

    if (hasEvtol && def.terrainType === 'urban') railRelief += 0.14;
    if (hasMaglev && def.terrainType !== 'mountain') railRelief += 0.18;
    if (hasHyperloop) railRelief += 0.24;

    const truckFreightRelief = (def.heavyTruckSharePct / 100) * nationalTruckReliefFactor * 2.1;
    const totalRelief = Math.min(0.76, railRelief + truckFreightRelief);

    let crisisMult = 1.0;
    if (
      activeCrisis &&
      activeCrisis.affectedIds.includes(def.id) &&
      !activeCrisis.mitigated &&
      !hasWeatherDome
    ) {
      crisisMult = 1.28;
    }

    rawVolumes[def.id] = Math.round(
      def.hourlyVolumePerDir * growthFactor * seasonalMult * (1 - totalRelief) * crisisMult
    );
  }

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
    if (hasSolarAutonomous && def.terrainType === 'intercity') v0 = 160;

    const actualSpeedKmh = Math.max(18, Math.round(v0 / (1 + 0.15 * Math.pow(vcRatio, 4))));

    let monthlyWear = 0.06 + (def.heavyTruckSharePct / 100) * 0.15 + (vcRatio > 1 ? 0.1 : 0);
    if (prev.appliedUpgrades.includes('shc-304')) monthlyWear *= 0.72;
    if (prev.appliedUpgrades.includes('shc-302')) monthlyWear *= 0.82;
    if (nationalAiInspection) monthlyWear *= 0.72;
    if (hasWeatherDome) monthlyWear *= 0.25;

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
 * Engine 3: Airport Saturation & Repeatable Future Mega-Hubs
 */
export function stepAirports(
  prevAirports: Record<string, AirportRuntimeState>,
  railways: Record<string, RailwayRuntimeState>,
  season: SeasonContext,
  yearsElapsed: number,
  unlockedTech: string[] = [],
  activeTravelPactsCount = 0
): Record<string, AirportRuntimeState> {
  const decadeGrowth =
    yearsElapsed <= 25
      ? 1 + yearsElapsed * 0.052
      : 2.3 + Math.log1p(yearsElapsed - 25) * 0.75;
  const pactBoost = 1 + activeTravelPactsCount * 0.06;
  const growthFactor = decadeGrowth * pactBoost;

  let techCapMultiplier = 1.0;
  if (unlockedTech.includes('tech-evtol-skies')) techCapMultiplier += 0.08;
  if (unlockedTech.includes('tech-vacuum-hyperloop')) techCapMultiplier += 0.18;
  if (unlockedTech.includes('tech-suborbital-spaceport')) techCapMultiplier += 0.45;

  const diversionBonusLoads: Record<string, number> = {};

  for (const def of airportsData.airports) {
    const st = prevAirports[def.iata];
    if (!st || !st.underConstruction) continue;

    const openRatio = st.upgradeMode === 'phased' ? 0.45 : 0.0;
    const rawDemandM = def.annualPassengersM * growthFactor;
    const openCapM = st.designCapacityM * techCapMultiplier * openRatio;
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

    let hsrRelief = 0;
    if ((def.iata === 'JED' || def.iata === 'MED') && railways['rail-hhr']?.fleetCount >= 50) {
      hsrRelief += 0.07;
    }
    if (unlockedTech.includes('tech-maglev-600')) hsrRelief += 0.1;

    const baseDemandM =
      def.annualPassengersM * growthFactor * seasonMult * (1 - hsrRelief) +
      (diversionBonusLoads[def.iata] ?? 0);

    const openRatio = prev.underConstruction
      ? prev.upgradeMode === 'phased'
        ? 0.45
        : 0.05
      : 1.0;

    const effectiveCapacityM = Math.max(
      0.1,
      Number((prev.designCapacityM * techCapMultiplier * openRatio).toFixed(2))
    );
    const utilizationPct =
      prev.underConstruction && prev.upgradeMode === 'full_closure'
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
 * Engine 6: Vision KPIs Calculator (Adapts dynamically to active Decade Vision up to Year 3500)
 */
export function computeVision2030KPIs(
  highways: Record<string, HighwayRuntimeState>,
  airports: Record<string, AirportRuntimeState>,
  railways: Record<string, RailwayRuntimeState>,
  crossBorder: Record<string, CrossBorderRuntimeState>,
  saherPolicy: SaherPolicyMode,
  nationalAiInspection: boolean,
  avgLocalContentPct: number,
  year = 2026,
  unlockedTech: string[] = []
): Vision2030KPIs {
  const vision = getActiveDecadeVision(year);
  const hwyList = Object.values(highways);
  const avgHealth =
    hwyList.reduce((acc, h) => acc + h.pavementHealthPct, 0) / Math.max(1, hwyList.length);
  const avgVc = hwyList.reduce((acc, h) => acc + h.vcRatio, 0) / Math.max(1, hwyList.length);
  const totalShcUpgrades = hwyList.reduce((acc, h) => acc + h.appliedUpgrades.length, 0);

  const rawQualityRank = Math.round(
    16 -
      (avgHealth - 75) * 0.28 -
      totalShcUpgrades * 0.35 -
      (nationalAiInspection ? 2.2 : 0) -
      unlockedTech.length * 0.8 +
      Math.max(0, avgVc - 0.85) * 4
  );
  const roadQualityRank = Math.max(1, Math.min(25, rawQualityRank));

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
    (unlockedTech.includes('tech-autonomous-platoon') ? 2.4 : 0) -
    Math.min(2.2, (totalRailFreightMT - 30) * 0.035);

  if (saherPolicy === 'strict_ai_vision') fatalities -= 1.65;
  if (saherPolicy === 'productivity_140') fatalities += 0.75;

  const fatalitiesPer100k = Number(Math.max(0.8, fatalities).toFixed(1));

  const activeCrossBorderLpi = crossBorderData.projects
    .filter((p) => crossBorder[p.id]?.status === 'active')
    .reduce((acc, p) => acc + p.lpiBoost, 0);

  const landbridgeBonus = railways['rail-landbridge']?.status === 'active' ? 9 : 0;
  const rawLpiRank = Math.round(
    38 -
      activeCrossBorderLpi -
      landbridgeBonus -
      unlockedTech.length * 1.5 -
      Math.min(8, (totalRailFreightMT - 30) * 0.12)
  );
  const lpiRank = Math.max(1, Math.min(45, rawLpiRank));

  const aviationCapacityM = Number(
    Object.values(airports)
      .reduce((acc, a) => acc + a.designCapacityM, 0)
      .toFixed(1)
  );
  const airCargoMillionTons = Number(
    (Object.values(airports).reduce((acc, a) => acc + a.cargoTons, 0) / 1_000_000).toFixed(2)
  );

  const activeMetros = Object.values(railways).filter(
    (r) => r.status === 'active' && (r.id.includes('metro') || r.id === 'rail-hhr')
  ).length;
  const co2SavedMillionTons = Number(
    (totalRailFreightMT * 0.0122 + activeMetros * 0.24 + unlockedTech.length * 0.45).toFixed(2)
  );

  const s1 = Math.min(100, Math.max(0, ((18 - roadQualityRank) / (18 - 6)) * 100));
  const s2 = Math.min(100, Math.max(0, ((12.5 - fatalitiesPer100k) / (12.5 - 4.9)) * 100));
  const s3 = Math.min(100, Math.max(0, ((40 - lpiRank) / (40 - 10)) * 100));
  const s4 = Math.min(100, Math.max(0, (aviationCapacityM / vision.targetAviationM) * 100));
  const s5 = Math.min(
    100,
    Math.max(0, (avgLocalContentPct / 70) * 50 + (co2SavedMillionTons / 2.5) * 50)
  );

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

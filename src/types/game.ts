export type SimSpeed = 0 | 1 | 2 | 5;

export type MapLayerKey = 'highways' | 'railways' | 'airports' | 'neighbors' | 'terrain3d';

export type MapThemeMode = 'day_sand' | 'night_slate';

export type BottomSheetDetent = 'collapsed' | 'half' | 'full';

export type CommandTab = 'build' | 'tenders' | 'fleet' | 'neighbors' | 'vision2030';

export type AirportUpgradeMode = 'phased' | 'full_closure';

export type SaherPolicyMode = 'productivity_140' | 'balanced_120' | 'strict_ai_vision';

export interface ActiveConstruction {
  id: string;
  targetType: 'airport' | 'highway' | 'railway' | 'cross_border';
  targetId: string;
  title: string;
  totalMonths: number;
  remainingMonths: number;
  totalCapexBillionSAR: number;
  upfrontPaidBillionSAR: number;
  annualPppFeeBillionSAR: number;
  revenueKeepShare: number;
  localContentPct: number;
  architectId: string;
  epcId: string;
  financingId: string;
  airportMode?: AirportUpgradeMode;
  diversionActive?: boolean;
  metadata?: Record<string, unknown>;
}

export interface HighwayRuntimeState {
  id: string;
  numericFeatureId: number;
  lanesPerDir: number;
  pavementHealthPct: number;
  appliedUpgrades: string[];
  junctionsUpgraded: boolean;
  effectiveCapacityPerDir: number;
  currentVolumePerDir: number;
  vcRatio: number;
  actualSpeedKmh: number;
  congestionLevel: 0 | 1 | 2 | 3;
  spilloverFrom?: string | null;
}

export interface AirportRuntimeState {
  iata: string;
  designCapacityM: number;
  currentDemandM: number;
  effectiveCapacityM: number;
  utilizationPct: number;
  cargoTons: number;
  underConstruction: boolean;
  upgradeMode?: AirportUpgradeMode;
  diversionEnabled: boolean;
  displacedDailyPax: number;
  expansionCompleted: boolean;
  expansionTier?: number;
}

export interface RailwayRuntimeState {
  id: string;
  status: 'active' | 'under_construction' | 'planned';
  fleetCount: number;
  dailyRidership: number;
  designDailyCapacity: number;
  freightMillionTonsYr: number;
  completedExpansions: string[];
  assignedModels: Record<string, number>;
}

export interface CrossBorderRuntimeState {
  id: string;
  status: 'negotiation' | 'diplomatic_gate' | 'ready' | 'under_construction' | 'active';
  diplomacyProgress: number;
  envCleared: boolean;
}

export interface CorridorModalSplit {
  id: string;
  label: string;
  roadPct: number;
  railPct: number;
  airPct: number;
}

export interface ActiveCrisisEvent {
  id: string;
  title: string;
  description: string;
  severity: 'warning' | 'critical' | 'opportunity';
  affectedIds: string[];
  monthsRemaining: number;
  mitigated: boolean;
}

export interface DecadeVisionProgram {
  decadeYear: number; // 2030, 2040, 2050, ... up to 3500
  title: string;
  theme: string;
  megaEventName: string;
  targetAviationM: number;
  targetRailFreightMT: number;
  grantBillionSAR: number;
}

export interface Vision2030KPIs {
  roadQualityRank: number;
  fatalitiesPer100k: number;
  lpiRank: number;
  aviationCapacityM: number;
  airCargoMillionTons: number;
  localContentPct: number;
  co2SavedMillionTons: number;
  overallReadinessPct: number;
}

export interface SelectedMapEntity {
  type: 'airport' | 'highway' | 'railway' | 'cross_border';
  id: string;
}

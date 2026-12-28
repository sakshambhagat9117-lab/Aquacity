export type ZoneStatus = 'healthy' | 'normal' | 'low' | 'critical';

export type ConsumerCategory = 'Household' | 'Commercial' | 'Industrial' | 'Institutional';

export type AlertSeverity = 'critical' | 'warning' | 'info';

export type AlertType =
  | 'abnormal_flow'
  | 'possible_leakage'
  | 'low_reservoir'
  | 'supply_shortage'
  | 'high_demand'
  | 'sensor_disconnected';

export type SeasonProfile = 'winter' | 'summer' | 'monsoon';

export type SimulationLevel = 'low' | 'moderate' | 'high';

export type NavSection =
  | 'dashboard'
  | 'flow'
  | 'map3d'
  | 'wris'
  | 'forecast'
  | 'allocation'
  | 'anomalies'
  | 'reservoirs'
  | 'consumers'
  | 'alerts'
  | 'reports'
  | 'admin';

export interface Zone {
  id: string;
  code: string;
  name: string;
  wardRange: string;
  dominantCategory: ConsumerCategory;
  population: number;
  baseDemandLiters: number;
  currentDemandLiters: number;
  currentSupplyLiters: number;
  proposedAllocationLiters: number;
  manualAllocationLiters: number | null;
  pressureBar: number;
  distributionLossPct: number;
  priorityWeight: number; // 1 - 100
  status: ZoneStatus;
  center: [number, number];
  polygon: [number, number][];
}

export interface Reservoir {
  id: string;
  name: string;
  shortName: string;
  type: 'Barrage Intake' | 'Elevated Service Reservoir' | 'Master Balancing Sump' | 'Ground Storage Tank';
  totalCapacityLiters: number;
  currentLevelLiters: number;
  inflowLpm: number;
  outflowLpm: number;
  coordinates: [number, number];
  elevationMeters: number;
  servingZoneIds: string[];
}

export interface TreatmentFacility {
  id: string;
  name: string;
  capacityLitersPerDay: number;
  currentOutputLitersPerDay: number;
  turbidityNtu: number;
  residualChlorineMgL: number;
  coordinates: [number, number];
  status: 'operational' | 'constrained';
}

export interface Pipeline {
  id: string;
  name: string;
  fromName: string;
  toZoneId: string;
  diameterMm: number;
  flowLpm: number;
  pressureBar: number;
  status: 'normal' | 'low' | 'critical';
  path: [number, number][];
}

export interface FlowSensor {
  id: string;
  sensorId: string;
  label: string;
  zoneId: string;
  zoneName: string;
  pipelineId: string;
  flowRateLpm: number;
  baselineFlowLpm: number;
  totalSuppliedLiters: number;
  accountedConsumerLiters: number;
  pressureBar: number;
  baselinePressureBar: number;
  connectionStatus: 'online' | 'intermittent' | 'disconnected';
  lastUpdated: string;
  coordinates: [number, number];
  protocol: string;
}

export interface WaterAlert {
  id: string;
  title: string;
  message: string;
  type: AlertType;
  severity: AlertSeverity;
  zoneId?: string;
  zoneName?: string;
  sensorId?: string;
  ruleExplanation: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface ConsumerRecord {
  id: string;
  consumerId: string;
  name: string;
  zoneId: string;
  zoneName: string;
  category: ConsumerCategory;
  dailyConsumptionLiters: number;
  monthlyConsumptionLiters: number;
  meterSizeMm: number;
  tariffTier: string;
  accountStatus: 'Active' | 'High Usage' | 'Advisory Issued';
}

export interface HistoricalDayRecord {
  date: string;
  dayLabel: string;
  suppliedLiters: number;
  demandLiters: number;
  avgTempC: number;
  lossPct: number;
}

export interface HourlyConsumptionPoint {
  hour: string;
  supplyLiters: number;
  demandLiters: number;
  pressureBar: number;
}

export interface ForecastSettings {
  horizonDays: 3 | 7 | 14;
  season: SeasonProfile;
  ambientTempC: number;
  populationGrowthPct: number;
}

export interface AlertThresholds {
  flowSpikePct: number;       // e.g. 22% above baseline
  flowDropPct: number;        // e.g. 20% below baseline
  pressureDropPct: number;    // e.g. 18% drop below baseline
  unaccountedLossPct: number; // e.g. 12% gap supplied vs accounted
  lowReservoirPct: number;    // e.g. 40% remaining
}

export interface ForecastDayPoint {
  date: string;
  dayName: string;
  kind: 'measured' | 'forecast';
  measuredDemandLiters?: number;
  forecastDemandLiters?: number;
  projectedSupplyLiters: number;
  expectedShortageLiters: number;
  confidenceLowLiters?: number;
  confidenceHighLiters?: number;
  tempC: number;
}

export interface ZoneForecastSummary {
  zoneId: string;
  zoneName: string;
  avgDailyForecastLiters: number;
  peakDayLiters: number;
  currentAllocationLiters: number;
  expectedGapLiters: number;
  growthDrivers: string[];
}

export interface AllocationRecommendation {
  zoneId: string;
  zoneName: string;
  dominantCategory: ConsumerCategory;
  priorityWeight: number;
  demandLiters: number;
  currentSupplyLiters: number;
  proposedAllocationLiters: number;
  manualOverrideLiters: number | null;
  effectiveAllocationLiters: number;
  gapBeforeLiters: number;
  gapAfterLiters: number;
  coveragePct: number;
  rationale: string;
}

export interface AnomalyDiagnostic {
  id: string;
  sensorId: string;
  zoneId: string;
  zoneName: string;
  category: 'Flow Spike' | 'Flow Drop' | 'Pressure Drop' | 'Non-Revenue Water Loss' | 'Sensor Offline';
  severity: AlertSeverity;
  headline: string;
  metricValue: string;
  expectedRange: string;
  deviationPct: number;
  explanation: string;
  recommendedAction: string;
}

export interface AquaCityState {
  simulationActive: boolean;
  simulationLevel: SimulationLevel;
  liveTelemetryRunning: boolean;
  tickCount: number;
  lastTickAt: string;
  zones: Zone[];
  reservoirs: Reservoir[];
  treatmentFacilities: TreatmentFacility[];
  pipelines: Pipeline[];
  sensors: FlowSensor[];
  alerts: WaterAlert[];
  consumers: ConsumerRecord[];
  historicalDays: HistoricalDayRecord[];
  hourlySeries: HourlyConsumptionPoint[];
  forecastSettings: ForecastSettings;
  thresholds: AlertThresholds;
}

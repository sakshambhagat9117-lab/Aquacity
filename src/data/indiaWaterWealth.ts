/**
 * Official India-WRIS ("India's Water Wealth") & Central Water Commission (CWC) /
 * NCIWRD Reference Records.
 * Reference: https://indiawris.gov.in/wiki/doku.php?id=india_s_water_wealth
 *
 * All figures below are published Government of India / CWC / NCIWRD macro records
 * (in Billion Cubic Meters - BCM, unless noted otherwise).
 */

export interface NationalWaterBudgetRecord {
  metric: string;
  value: string;
  unit: string;
  source: string;
  notes: string;
}

export interface RiverBasinWealthRecord {
  basin: string;
  avgAnnualSurfaceFlowBcm: number;
  replenishableGroundwaterBcm: number | null;
  majorStates: string;
  cwcStatus: 'Water Rich' | 'Moderate' | 'Stressed' | 'Deficit';
}

export interface PerCapitaWaterTrendRecord {
  year: string;
  perCapitaM3: number;
  stressThresholdM3: number;
  scarcityThresholdM3: number;
  classification: string;
}

export interface SectoralDemandRecord {
  sector: string;
  y2010LowBcm: number;
  y2010HighBcm: number;
  y2025HighBcm: number;
  y2050HighBcm: number;
}

export interface CwcMajorReservoirBenchmark {
  name: string;
  state: string;
  river: string;
  basin: string;
  liveCapacityBcm: number;
  lat: number;
  lng: number;
  purpose: string;
}

export const INDIA_WRIS_URL =
  'https://indiawris.gov.in/wiki/doku.php?id=india_s_water_wealth';

export const NWDP_WATER_SECTOR_URL =
  'https://nwdp.nwic.gov.in/about/indiawatersector';

export interface NwdpWaterSectorIndicator {
  category: 'Availability' | 'Storage & Variability' | 'Usage' | 'Wastage & Loss';
  title: string;
  headlineMetric: string;
  detail: string;
  sourceUrl: string;
}

/**
 * Exact indicators published on National Water Data Portal (NWIC / Ministry of Jal Shakti):
 * https://nwdp.nwic.gov.in/about/indiawatersector
 */
export const NWDP_INDIA_WATER_SECTOR: NwdpWaterSectorIndicator[] = [
  {
    category: 'Availability',
    title: 'Population vs Renewable Freshwater Share',
    headlineMetric: '>17% Pop / 4% Water',
    detail:
      'India supports more than 17% of the global population while holding only 4% of the world’s renewable freshwater resources.',
    sourceUrl: NWDP_WATER_SECTOR_URL,
  },
  {
    category: 'Storage & Variability',
    title: 'Extreme Monsoon Concentration (Storage Need)',
    headlineMetric: '50% Rain in 15 Days',
    detail:
      'Rainfall is highly seasonal: 50% of annual precipitation falls in just 15 days and over 75% of river flows occur within 4 monsoon months, making dams, reservoirs, and groundwater storage vital.',
    sourceUrl: NWDP_WATER_SECTOR_URL,
  },
  {
    category: 'Usage',
    title: 'Multi-Sectoral Demand Surge',
    headlineMetric: 'Irrigation • Energy • Urban',
    detail:
      'Water stress is accelerating due to rapid urbanization, growing thermal/hydropower energy demand, industrial expansion, irrigated crop cultivation, and universal drinking-water access targets.',
    sourceUrl: NWDP_WATER_SECTOR_URL,
  },
  {
    category: 'Wastage & Loss',
    title: 'Untreated Wastewater & Contamination Loss',
    headlineMetric: 'Effluent & Quality Loss',
    detail:
      'Inadequate wastewater treatment and discharge of untreated domestic sewage and industrial effluents pollute surface rivers and groundwater aquifers, reducing effectively usable supply.',
    sourceUrl: NWDP_WATER_SECTOR_URL,
  },
  {
    category: 'Wastage & Loss',
    title: 'Flood Runoff Spill & Drought Deficit Cycles',
    headlineMetric: 'Floods & Droughts',
    detail:
      'Uncontrolled monsoon surplus runoff leads to flood wastage while arid basins face acute drought shortages and ecosystem/biodiversity degradation.',
    sourceUrl: NWDP_WATER_SECTOR_URL,
  },
  {
    category: 'Storage & Variability',
    title: 'NWDP Federated Repository Coverage',
    headlineMetric: '574 Official Datasets',
    detail:
      'NWIC’s National Water Data Portal aggregates 574 datasets across CWC (35), State Surface/Groundwater boards, IMD, CGWB, and CPCB for storage, discharge, and quality monitoring.',
    sourceUrl: 'https://nwdp.nwic.gov.in/dataset/',
  },
];

export interface Nwdp2026TelemetryHighlight {
  station: string;
  agency: string;
  state: string;
  district: string;
  basin: string;
  lat: number;
  lng: number;
  latestObservedAt: string;
  waterLevelMeters: number;
  datasetSlug: string;
}

/**
 * Verified recent records fetched from NWDP CWC / Maharashtra SW telemetry CSVs.
 */
export const NWDP_VERIFIED_RESERVOIR_READINGS: Nwdp2026TelemetryHighlight[] = [
  {
    station: 'Pench Reservoir (Ramtek)',
    agency: 'CWC',
    state: 'Maharashtra',
    district: 'Nagpur',
    basin: 'Godavari',
    lat: 21.6583,
    lng: 79.2333,
    latestObservedAt: '14-10-2026 08:00',
    waterLevelMeters: 481.08,
    datasetSlug: 'reservoir-water-level-pench-reservoir-maharashtra-telemetry-hourly-2023-2026',
  },
  {
    station: 'Totladoh Reservoir',
    agency: 'Maharashtra SW',
    state: 'Maharashtra',
    district: 'Nagpur',
    basin: 'Godavari',
    lat: 21.6589,
    lng: 79.2331,
    latestObservedAt: '14-10-2026 13:00',
    waterLevelMeters: 481.088,
    datasetSlug: 'reservoir-water-level-totladoh-reservoir-maharashtra-telemetry-hourly-2023-2026',
  },
];

export const NATIONAL_WATER_BUDGET: NationalWaterBudgetRecord[] = [
  {
    metric: 'Total Geographical Area of India',
    value: '328.74',
    unit: 'Million Hectares (Mha)',
    source: 'India-WRIS / CWC',
    notes: '2.4% of global geographical area supporting ~17.1–18% of world population',
  },
  {
    metric: 'Share of Global Freshwater Resources',
    value: '~4.0',
    unit: '%',
    source: 'India-WRIS / MoJS',
    notes: 'Average annual rainfall ~1,160–1,215 mm (100 mm Rajasthan to >2,500 mm NE)',
  },
  {
    metric: 'Average Annual Precipitation (Rain + Snow)',
    value: '4,000',
    unit: 'BCM / year',
    source: 'CWC / India-WRIS',
    notes: 'Equivalent to 4,000 cubic kilometres of annual precipitation',
  },
  {
    metric: 'Average Annual Natural River Runoff',
    value: '1,869',
    unit: 'BCM / year',
    source: 'CWC (NCIWRD)',
    notes: 'Recent space-input reassessment by CWC estimates ~1,999.2 BCM',
  },
  {
    metric: 'Total Utilizable Water Resources',
    value: '1,123',
    unit: 'BCM / year',
    source: 'CWC / CGWB',
    notes: 'Constrained by topography, hydrology & storage feasibility',
  },
  {
    metric: 'Utilizable Surface Water',
    value: '690',
    unit: 'BCM / year',
    source: 'CWC / India-WRIS',
    notes: 'Captured through major, medium & minor surface water projects',
  },
  {
    metric: 'Replenishable Groundwater Potential',
    value: '433',
    unit: 'BCM / year',
    source: 'CGWB / India-WRIS',
    notes: 'Dynamic annual groundwater recharge monitored via CGWB wells',
  },
  {
    metric: 'Created Live Reservoir Storage (National)',
    value: '~257.8',
    unit: 'BCM',
    source: 'CWC RSMS',
    notes: '150–155 tracked CWC major reservoirs account for ~178.7–180.8 BCM',
  },
];

export const PER_CAPITA_WATER_TREND: PerCapitaWaterTrendRecord[] = [
  {
    year: '1951',
    perCapitaM3: 5177,
    stressThresholdM3: 1700,
    scarcityThresholdM3: 1000,
    classification: 'Water Abundant',
  },
  {
    year: '2001',
    perCapitaM3: 1820,
    stressThresholdM3: 1700,
    scarcityThresholdM3: 1000,
    classification: 'Near Stress Threshold',
  },
  {
    year: '2011',
    perCapitaM3: 1545,
    stressThresholdM3: 1700,
    scarcityThresholdM3: 1000,
    classification: 'Water-Stressed (<1,700 m³)',
  },
  {
    year: '2025 (Proj.)',
    perCapitaM3: 1341,
    stressThresholdM3: 1700,
    scarcityThresholdM3: 1000,
    classification: 'Water-Stressed',
  },
  {
    year: '2050 (Proj.)',
    perCapitaM3: 1140,
    stressThresholdM3: 1700,
    scarcityThresholdM3: 1000,
    classification: 'Approaching Scarcity (<1,000 m³)',
  },
];

export const SECTORAL_DEMAND_PROJECTIONS: SectoralDemandRecord[] = [
  { sector: 'Irrigation (Agriculture)', y2010LowBcm: 543, y2010HighBcm: 557, y2025HighBcm: 611, y2050HighBcm: 807 },
  { sector: 'Drinking / Domestic', y2010LowBcm: 42, y2010HighBcm: 43, y2025HighBcm: 62, y2050HighBcm: 111 },
  { sector: 'Industry', y2010LowBcm: 37, y2010HighBcm: 37, y2025HighBcm: 67, y2050HighBcm: 81 },
  { sector: 'Energy (Thermal & Hydro)', y2010LowBcm: 18, y2010HighBcm: 19, y2025HighBcm: 33, y2050HighBcm: 70 },
  { sector: 'Others & Evaporation', y2010LowBcm: 54, y2010HighBcm: 54, y2025HighBcm: 70, y2050HighBcm: 111 },
];

export const RIVER_BASIN_WATER_WEALTH: RiverBasinWealthRecord[] = [
  {
    basin: 'Brahmaputra, Barak & Others',
    avgAnnualSurfaceFlowBcm: 585.6,
    replenishableGroundwaterBcm: 26.55,
    majorStates: 'Assam, Arunachal Pradesh, Meghalaya, Manipur, Mizoram, Nagaland, Tripura, Sikkim',
    cwcStatus: 'Water Rich',
  },
  {
    basin: 'Ganga',
    avgAnnualSurfaceFlowBcm: 525.02,
    replenishableGroundwaterBcm: 170.99,
    majorStates: 'Uttarakhand, UP, Bihar, Jharkhand, West Bengal, MP, Rajasthan, Delhi, Haryana',
    cwcStatus: 'Moderate',
  },
  {
    basin: 'West Flowing Rivers (Tadri to Kanyakumari)',
    avgAnnualSurfaceFlowBcm: 113.53,
    replenishableGroundwaterBcm: null,
    majorStates: 'Karnataka Coast, Kerala, Tamil Nadu (Western Ghats)',
    cwcStatus: 'Water Rich',
  },
  {
    basin: 'Godavari (Includes Wainganga / Butibori Catchment)',
    avgAnnualSurfaceFlowBcm: 110.54,
    replenishableGroundwaterBcm: 40.65,
    majorStates: 'Maharashtra, Telangana, Andhra Pradesh, Chhattisgarh, Odisha, MP',
    cwcStatus: 'Moderate',
  },
  {
    basin: 'Krishna',
    avgAnnualSurfaceFlowBcm: 78.12,
    replenishableGroundwaterBcm: 26.41,
    majorStates: 'Maharashtra, Karnataka, Telangana, Andhra Pradesh',
    cwcStatus: 'Stressed',
  },
  {
    basin: 'Indus (up to Border)',
    avgAnnualSurfaceFlowBcm: 73.31,
    replenishableGroundwaterBcm: 26.49,
    majorStates: 'Jammu & Kashmir, Ladakh, Himachal Pradesh, Punjab, Haryana, Rajasthan',
    cwcStatus: 'Stressed',
  },
  {
    basin: 'Mahanadi',
    avgAnnualSurfaceFlowBcm: 66.88,
    replenishableGroundwaterBcm: 16.46,
    majorStates: 'Chhattisgarh, Odisha, Jharkhand, Maharashtra',
    cwcStatus: 'Moderate',
  },
  {
    basin: 'Narmada',
    avgAnnualSurfaceFlowBcm: 45.64,
    replenishableGroundwaterBcm: null,
    majorStates: 'Madhya Pradesh, Gujarat, Maharashtra',
    cwcStatus: 'Moderate',
  },
  {
    basin: 'Cauvery (Kaveri)',
    avgAnnualSurfaceFlowBcm: 21.36,
    replenishableGroundwaterBcm: null,
    majorStates: 'Karnataka, Tamil Nadu, Kerala, Puducherry',
    cwcStatus: 'Deficit',
  },
  {
    basin: 'Mahi',
    avgAnnualSurfaceFlowBcm: 11.02,
    replenishableGroundwaterBcm: null,
    majorStates: 'Madhya Pradesh, Rajasthan, Gujarat',
    cwcStatus: 'Stressed',
  },
  {
    basin: 'Sabarmati',
    avgAnnualSurfaceFlowBcm: 3.81,
    replenishableGroundwaterBcm: null,
    majorStates: 'Rajasthan, Gujarat',
    cwcStatus: 'Deficit',
  },
];

export const CWC_MAJOR_RESERVOIR_BENCHMARKS: CwcMajorReservoirBenchmark[] = [
  {
    name: 'Nagarjuna Sagar',
    state: 'Telangana / Andhra Pradesh',
    river: 'Krishna',
    basin: 'Krishna',
    liveCapacityBcm: 11.56,
    lat: 16.576,
    lng: 79.313,
    purpose: 'Irrigation, Hydropower & Drinking Water',
  },
  {
    name: 'Bhakra (Gobind Sagar)',
    state: 'Himachal Pradesh / Punjab',
    river: 'Sutlej',
    basin: 'Indus',
    liveCapacityBcm: 6.23,
    lat: 31.411,
    lng: 76.433,
    purpose: 'Northern Grid Irrigation & Hydropower',
  },
  {
    name: 'Hirakud Reservoir',
    state: 'Odisha',
    river: 'Mahanadi',
    basin: 'Mahanadi',
    liveCapacityBcm: 5.38,
    lat: 21.57,
    lng: 83.871,
    purpose: 'Flood Moderation, Irrigation & Power',
  },
  {
    name: 'Koyna (Shivsagar)',
    state: 'Maharashtra',
    river: 'Koyna',
    basin: 'Krishna',
    liveCapacityBcm: 2.8,
    lat: 17.401,
    lng: 73.751,
    purpose: 'Hydroelectric Power & Western Region Storage',
  },
];

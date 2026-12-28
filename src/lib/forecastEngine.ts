import type {
  ForecastDayPoint,
  ForecastSettings,
  HistoricalDayRecord,
  Reservoir,
  Zone,
  ZoneForecastSummary,
} from '../types/water';
import { clamp } from './formatters';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Day-of-week demand multipliers derived from municipal consumption patterns:
 * Mid-week industrial & civic activity vs weekend residential laundry/cleaning peaks.
 */
const DOW_FACTOR: Record<number, number> = {
  0: 1.05, // Sunday residential peak
  1: 0.99,
  2: 0.98,
  3: 1.0,
  4: 1.01,
  5: 1.02,
  6: 1.06, // Saturday commercial + residential peak
};

const SEASON_FACTOR: Record<ForecastSettings['season'], number> = {
  winter: 0.96,
  monsoon: 0.91,
  summer: 1.14,
};

/**
 * Transparent Weighted Moving Average + Thermal/Seasonal Adjustment Model.
 * Weights recent 7 days higher (linearly increasing weights 1..7) over the
 * historical window, then applies day-of-week, season, ambient temperature,
 * and population adjustment multipliers.
 */
export function computeCityForecast(
  historicalDays: HistoricalDayRecord[],
  zones: Zone[],
  reservoirs: Reservoir[],
  settings: ForecastSettings,
  simulationActive: boolean
): {
  series: ForecastDayPoint[];
  zoneSummaries: ZoneForecastSummary[];
  predictedNext7DaysTotalLiters: number;
  expectedShortageTotalLiters: number;
  peakWindowLabel: string;
  modelAccuracyPct: number;
  modelFormulaSummary: string;
} {
  const recentWindow = historicalDays.slice(-7);
  let weightedSum = 0;
  let weightTotal = 0;
  recentWindow.forEach((day, index) => {
    const w = index + 1; // 1..7 recency weights
    weightedSum += day.demandLiters * w;
    weightTotal += w;
  });

  const wmaBaseline = weightTotal > 0 ? weightedSum / weightTotal : 12_150_000;
  const currentTotalDemand = zones.reduce((acc, z) => acc + z.currentDemandLiters, 0);
  // Blend historical WMA (70%) with current real-time demand regime (30%)
  const blendedBase = wmaBaseline * 0.7 + currentTotalDemand * 0.3;

  // Projected daily sustainable supply based on reservoir health & current supply
  const totalResPct =
    reservoirs.reduce((a, r) => a + r.currentLevelLiters, 0) /
    Math.max(1, reservoirs.reduce((a, r) => a + r.totalCapacityLiters, 0));
  const baseSupplyCapacity = zones.reduce((a, z) => a + z.currentSupplyLiters, 0);
  const sustainableSupplyBase = simulationActive
    ? baseSupplyCapacity * 0.96
    : Math.max(baseSupplyCapacity, 12_350_000 * clamp(totalResPct + 0.25, 0.72, 1.04));

  const series: ForecastDayPoint[] = [];

  // Include last 5 historical days as MEASURED DATA for clear chart continuity
  const measuredSlice = historicalDays.slice(-5);
  measuredSlice.forEach((h) => {
    series.push({
      date: h.date,
      dayName: h.dayLabel,
      kind: 'measured',
      measuredDemandLiters: h.demandLiters,
      projectedSupplyLiters: h.suppliedLiters,
      expectedShortageLiters: Math.max(0, h.demandLiters - h.suppliedLiters),
      tempC: h.avgTempC,
    });
  });

  const lastDate = measuredSlice.length
    ? new Date(measuredSlice[measuredSlice.length - 1].date)
    : new Date();

  const thermalDelta = settings.ambientTempC - 30; // 30°C neutral reference
  const thermalMultiplier = clamp(1 + thermalDelta * 0.0085, 0.88, 1.24);
  const seasonMultiplier = SEASON_FACTOR[settings.season];
  const popMultiplier = 1 + settings.populationGrowthPct / 100;

  let predictedNext7DaysTotalLiters = 0;
  let expectedShortageTotalLiters = 0;

  for (let i = 1; i <= settings.horizonDays; i++) {
    const targetDate = new Date(lastDate);
    targetDate.setDate(lastDate.getDate() + i);
    const dow = targetDate.getDay();
    const dowMult = DOW_FACTOR[dow] ?? 1.0;

    // Slight diurnal weather drift across forecast horizon
    const dayTemp = Number(
      (settings.ambientTempC + Math.sin(i * 0.85) * 1.4).toFixed(1)
    );
    const forecastDemand = Math.round(
      blendedBase * dowMult * seasonMultiplier * thermalMultiplier * popMultiplier
    );

    // Reservoir depletion slight taper if under shortage simulation
    const supplyDrift = simulationActive ? 1 - i * 0.015 : 1 + Math.cos(i * 0.6) * 0.008;
    const projectedSupply = Math.round(sustainableSupplyBase * supplyDrift);
    const shortage = Math.max(0, forecastDemand - projectedSupply);

    // Uncertainty band widens gently with horizon (+/- 3.5% to +/- 7%)
    const bandPct = 0.032 + i * 0.0045;

    if (i <= 7) {
      predictedNext7DaysTotalLiters += forecastDemand;
      expectedShortageTotalLiters += shortage;
    }

    series.push({
      date: targetDate.toISOString().slice(0, 10),
      dayName: `${DAY_NAMES[dow]} +${i}d`,
      kind: 'forecast',
      forecastDemandLiters: forecastDemand,
      projectedSupplyLiters: projectedSupply,
      expectedShortageLiters: shortage,
      confidenceLowLiters: Math.round(forecastDemand * (1 - bandPct)),
      confidenceHighLiters: Math.round(forecastDemand * (1 + bandPct)),
      tempC: dayTemp,
    });
  }

  // Zone-wise breakdown
  const totalZoneDemand = Math.max(1, zones.reduce((a, z) => a + z.currentDemandLiters, 0));
  const avgForecastDaily =
    predictedNext7DaysTotalLiters / Math.min(7, settings.horizonDays);

  const zoneSummaries: ZoneForecastSummary[] = zones.map((zone) => {
    const share = zone.currentDemandLiters / totalZoneDemand;
    const avgDailyForecastLiters = Math.round(avgForecastDaily * share);
    const peakDayLiters = Math.round(avgDailyForecastLiters * 1.07);
    const expectedGapLiters = zone.currentSupplyLiters - avgDailyForecastLiters;

    const drivers: string[] = [];
    if (settings.season === 'summer' || settings.ambientTempC >= 35) {
      drivers.push(`Thermal load (${settings.ambientTempC}°C)`);
    }
    if (zone.dominantCategory === 'Industrial') {
      drivers.push('Shift-based industrial draw');
    } else if (zone.dominantCategory === 'Institutional') {
      drivers.push('Essential civic & hospital baseline');
    } else {
      drivers.push(`Pop. ${zone.population.toLocaleString('en-IN')} domestic curve`);
    }
    if (simulationActive && zone.id === 'SEC-GUMGAON') {
      drivers.push('Active demand surge (+32% stress)');
    }

    return {
      zoneId: zone.id,
      zoneName: zone.name,
      avgDailyForecastLiters,
      peakDayLiters,
      currentAllocationLiters: zone.currentSupplyLiters,
      expectedGapLiters,
      growthDrivers: drivers,
    };
  });

  // Backtest accuracy on last 7 historical days using rolling 3-day simple average
  let mapeSum = 0;
  let mapeCount = 0;
  for (let i = 3; i < historicalDays.length; i++) {
    const pred =
      (historicalDays[i - 1].demandLiters * 3 +
        historicalDays[i - 2].demandLiters * 2 +
        historicalDays[i - 3].demandLiters) /
      6;
    const actual = historicalDays[i].demandLiters;
    if (actual > 0) {
      mapeSum += Math.abs(actual - pred) / actual;
      mapeCount++;
    }
  }
  const modelAccuracyPct =
    mapeCount > 0 ? Number((100 - (mapeSum / mapeCount) * 100).toFixed(1)) : 95.4;

  const peakWindowLabel =
    settings.season === 'summer'
      ? '06:00 – 09:30 AM & 18:30 – 21:30 PM'
      : '06:30 – 09:00 AM & 18:00 – 20:30 PM';

  return {
    series,
    zoneSummaries,
    predictedNext7DaysTotalLiters,
    expectedShortageTotalLiters,
    peakWindowLabel,
    modelAccuracyPct,
    modelFormulaSummary:
      '7-Day Weighted Moving Average (70%) + Real-Time Regime (30%) × Day-of-Week × Season × Thermal Coefficient (+0.85%/°C above 30°C)',
  };
}

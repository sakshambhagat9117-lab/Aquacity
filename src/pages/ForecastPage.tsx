import React from 'react';
import { BrainCircuit, Calendar, Clock, Flame, Info, Sun, TrendingUp } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAquaCity } from '../context/AquaCityContext';
import { formatLiters, formatMld } from '../lib/formatters';
import type { SeasonProfile } from '../types/water';
import { DemoBadge, SurfaceCard } from '../components/ui/MotionPrimitives';

export const ForecastPage: React.FC = () => {
  const { state, forecast, updateForecastSettings } = useAquaCity();
  const { forecastSettings } = state;

  const chartData = forecast.series.map((pt) => ({
    day: pt.dayName,
    kind: pt.kind,
    MeasuredDemand: pt.measuredDemandLiters
      ? Number((pt.measuredDemandLiters / 1_000_000).toFixed(2))
      : null,
    ForecastDemand: pt.forecastDemandLiters
      ? Number((pt.forecastDemandLiters / 1_000_000).toFixed(2))
      : null,
    ProjectedSupply: Number((pt.projectedSupplyLiters / 1_000_000).toFixed(2)),
    ConfidenceBand:
      pt.confidenceLowLiters && pt.confidenceHighLiters
        ? [
            Number((pt.confidenceLowLiters / 1_000_000).toFixed(2)),
            Number((pt.confidenceHighLiters / 1_000_000).toFixed(2)),
          ]
        : null,
    tempC: pt.tempC,
  }));

  const firstForecastDay = chartData.find((d) => d.kind === 'forecast')?.day;

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Predicted 7-Day Demand</span>
            <TrendingUp className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0B1D39]">
            {formatMld(forecast.predictedNext7DaysTotalLiters)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Avg {formatMld(forecast.predictedNext7DaysTotalLiters / 7)} / day (AI Estimate)
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Expected 7-Day Shortage</span>
            <Flame
              className={`h-4 w-4 ${
                forecast.expectedShortageTotalLiters > 0 ? 'text-rose-600' : 'text-emerald-600'
              }`}
            />
          </div>
          <div
            className={`mt-2 font-display text-2xl font-bold ${
              forecast.expectedShortageTotalLiters > 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {forecast.expectedShortageTotalLiters > 0
              ? formatMld(forecast.expectedShortageTotalLiters)
              : '0.00 MLD'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {forecast.expectedShortageTotalLiters > 0
              ? 'Allocation balancing recommended'
              : 'Projected supply covers forecast'}
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Peak Consumption Periods</span>
            <Clock className="h-4 w-4 text-cyan-600" />
          </div>
          <div className="mt-2 font-display text-sm font-bold text-[#0B1D39]">
            {forecast.peakWindowLabel}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Morning residential + evening civic surge
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Backtest Model Accuracy</span>
            <BrainCircuit className="h-4 w-4 text-sky-700" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0284C7]">
            {forecast.modelAccuracyPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Rolling historical validation (Demo)
          </div>
        </SurfaceCard>
      </div>

      {/* Forecasting Drivers & Scenario Controls */}
      <SurfaceCard className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base font-bold text-[#0B1D39]">
                Transparent Forecasting Drivers
              </h2>
              <DemoBadge label="EXPLAINABLE MVP MODEL" />
            </div>
            <p className="text-xs text-slate-500">
              Adjust weather, seasonal profile, and horizon to test demand sensitivity across
              Butibori&apos;s consumer population.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1D39]">
              <Calendar className="h-3.5 w-3.5 text-sky-600" />
              Seasonal Profile
            </label>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(['winter', 'summer', 'monsoon'] as SeasonProfile[]).map((season) => (
                <button
                  key={season}
                  onClick={() => updateForecastSettings({ season })}
                  className={`rounded-lg py-1.5 text-xs font-medium capitalize transition ${
                    forecastSettings.season === season
                      ? 'bg-[#0B1D39] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-sky-300'
                  }`}
                >
                  {season}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#0B1D39]">
              <span className="flex items-center gap-1.5">
                <Sun className="h-3.5 w-3.5 text-amber-500" />
                Ambient Temperature
              </span>
              <span className="font-mono-data text-sky-700">
                {forecastSettings.ambientTempC}°C
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={45}
              step={1}
              value={forecastSettings.ambientTempC}
              onChange={(e) =>
                updateForecastSettings({ ambientTempC: Number(e.target.value) })
              }
              className="mt-3 w-full accent-[#0284C7]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-400">
              <span>20°C Cool</span>
              <span>30°C Base</span>
              <span>45°C Heatwave</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#0B1D39]">
              <span>Population / Demand Growth</span>
              <span className="font-mono-data text-sky-700">
                {forecastSettings.populationGrowthPct >= 0 ? '+' : ''}
                {forecastSettings.populationGrowthPct}%
              </span>
            </div>
            <input
              type="range"
              min={-2}
              max={10}
              step={0.5}
              value={forecastSettings.populationGrowthPct}
              onChange={(e) =>
                updateForecastSettings({ populationGrowthPct: Number(e.target.value) })
              }
              className="mt-3 w-full accent-[#0284C7]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-400">
              <span>-2%</span>
              <span>0% Baseline</span>
              <span>+10% Surge</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <label className="text-xs font-semibold text-[#0B1D39]">Forecast Horizon</label>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {([3, 7, 14] as const).map((days) => (
                <button
                  key={days}
                  onClick={() => updateForecastSettings({ horizonDays: days })}
                  className={`rounded-lg py-1.5 font-mono-data text-xs font-semibold transition ${
                    forecastSettings.horizonDays === days
                      ? 'bg-[#0284C7] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-sky-300'
                  }`}
                >
                  {days} Days
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-sky-200/70 bg-sky-50/60 p-3 text-xs text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
          <div>
            <strong>Transparent Model Formula:</strong> {forecast.modelFormulaSummary}. Solid navy
            points represent <em>measured historical baseline</em>; dashed cyan trajectory and
            shaded band represent <em>AI forecast estimates</em>.
          </div>
        </div>
      </SurfaceCard>

      {/* Main Forecast Chart */}
      <SurfaceCard className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B1D39]">
              Measured Historical vs {forecastSettings.horizonDays}-Day AI Demand Forecast
            </h2>
            <p className="text-xs text-slate-500">
              Clearly separates measured consumption from predicted demand and projected supply (ML/day)
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-[#0B1D39]">
              <span className="h-0.5 w-4 bg-[#0B1D39]" /> Measured Data
            </span>
            <span className="flex items-center gap-1.5 font-medium text-[#0284C7]">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-[#0284C7]" /> AI Forecast
            </span>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis
                domain={['auto', 'auto']}
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                unit=" ML"
              />
              <Tooltip
                contentStyle={{ borderRadius: 12, borderColor: '#CBD5E1', fontSize: 12 }}
                formatter={(value: unknown, name: string) => {
                  if (Array.isArray(value)) {
                    return [`${value[0]} – ${value[1]} ML`, name];
                  }
                  return [`${value} ML`, name];
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {firstForecastDay && (
                <ReferenceLine
                  x={firstForecastDay}
                  stroke="#94A3B8"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Forecast Start →',
                    position: 'top',
                    fill: '#475569',
                    fontSize: 11,
                  }}
                />
              )}
              <Area
                type="monotone"
                dataKey="ConfidenceBand"
                name="Forecast Confidence Band"
                stroke="none"
                fill="#06B6D4"
                fillOpacity={0.16}
              />
              <Line
                type="monotone"
                dataKey="MeasuredDemand"
                name="Measured Historical Demand (ML)"
                stroke="#0B1D39"
                strokeWidth={3}
                dot={{ r: 4, fill: '#0B1D39' }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="ForecastDemand"
                name="AI Predicted Demand (ML)"
                stroke="#0284C7"
                strokeWidth={3}
                strokeDasharray="6 4"
                dot={{ r: 4, fill: '#06B6D4' }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="ProjectedSupply"
                name="Projected Sustainable Supply (ML)"
                stroke="#10B981"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </SurfaceCard>

      {/* Zone-wise Demand Predictions */}
      <SurfaceCard className="p-5">
        <div className="mb-4">
          <h2 className="font-display text-base font-bold text-[#0B1D39]">
            Zone-Wise 7-Day Demand Predictions
          </h2>
          <p className="text-xs text-slate-500">
            Estimated average daily demand, peak load, and projected supply gap per supply zone
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-3 font-semibold">Supply Zone</th>
                <th className="pb-3 font-semibold">Predicted Avg / Day</th>
                <th className="pb-3 font-semibold">Peak Day Load</th>
                <th className="pb-3 font-semibold">Current Supply</th>
                <th className="pb-3 font-semibold">Expected Gap</th>
                <th className="pb-3 font-semibold">Primary Forecast Drivers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {forecast.zoneSummaries.map((zs) => {
                const deficit = zs.expectedGapLiters < 0;
                return (
                  <tr key={zs.zoneId} className="hover:bg-slate-50/80">
                    <td className="py-3 font-semibold text-[#0B1D39]">{zs.zoneName}</td>
                    <td className="py-3 font-mono-data font-medium text-[#0284C7]">
                      {formatLiters(zs.avgDailyForecastLiters, true)}
                    </td>
                    <td className="py-3 font-mono-data text-slate-700">
                      {formatLiters(zs.peakDayLiters, true)}
                    </td>
                    <td className="py-3 font-mono-data text-slate-700">
                      {formatLiters(zs.currentAllocationLiters, true)}
                    </td>
                    <td
                      className={`py-3 font-mono-data font-semibold ${
                        deficit ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {deficit ? '-' : '+'}
                      {formatLiters(Math.abs(zs.expectedGapLiters), true)}
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {zs.growthDrivers.map((drv, i) => (
                          <span
                            key={i}
                            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600"
                          >
                            {drv}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SurfaceCard>
    </div>
  );
};

import React from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Database,
  Droplet,
  Gauge,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAquaCity } from '../context/AquaCityContext';
import { formatLiters, formatMld, formatPct, formatTimeShort } from '../lib/formatters';
import type { NavSection } from '../types/water';
import { AnimatedNumber, DemoBadge, StatusPill, SurfaceCard } from '../components/ui/MotionPrimitives';

interface DashboardPageProps {
  onNavigate: (section: NavSection) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const {
    state,
    kpis,
    liveWeather,
    nearbyVillages,
    nearbyReservoirs,
    t,
    acknowledgeAlert,
  } = useAquaCity();

  const supplyDemandDelta = kpis.totalSuppliedLiters - kpis.totalDemandLiters;

  const hourlyChartData = state.hourlySeries.map((pt) => ({
    hour: pt.hour,
    Supplied: Math.round(pt.supplyLiters / 1000),
    Demand: Math.round(pt.demandLiters / 1000),
  }));

  const dailyChartData = state.historicalDays.slice(-10).map((d) => ({
    day: d.dayLabel,
    Supplied: Number((d.suppliedLiters / 1_000_000).toFixed(2)),
    Demand: Number((d.demandLiters / 1_000_000).toFixed(2)),
  }));

  const reservoirChartData = state.reservoirs.map((r) => {
    const pct = Number(((r.currentLevelLiters / r.totalCapacityLiters) * 100).toFixed(1));
    return {
      name: r.shortName,
      RemainingPct: pct,
      AvailableML: Number((r.currentLevelLiters / 1_000_000).toFixed(2)),
      CapacityML: Number((r.totalCapacityLiters / 1_000_000).toFixed(2)),
    };
  });

  const zonePerformanceData = state.zones.map((z) => ({
    zone: z.code,
    SupplyML: Number((z.currentSupplyLiters / 1_000_000).toFixed(2)),
    DemandML: Number((z.currentDemandLiters / 1_000_000).toFixed(2)),
    Efficiency: Number((100 - z.distributionLossPct).toFixed(1)),
  }));

  const recentAlerts = state.alerts.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Live Hydrology + India-WRIS Telemetry Strip */}
      {liveWeather && (
        <SurfaceCard className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
              LIVE HYDROLOGY
            </span>
            <span className="font-semibold text-[#0B1D39]">
              {liveWeather.locationName}
              {liveWeather.adminRegion ? `, ${liveWeather.adminRegion}` : ''}
            </span>
            <span className="font-mono-data text-slate-600">
              Temp {liveWeather.temperatureC}°C • Rain {liveWeather.rainMm} mm • River Flow{' '}
              <strong className="text-[#0284C7]">{liveWeather.riverDischargeM3s} m³/s</strong> • Soil{' '}
              {liveWeather.soilMoisturePct}%
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
              {nearbyVillages.length} villages • {nearbyReservoirs.length} dams/reservoirs
            </span>
          </div>
          <button
            onClick={() => onNavigate('wris')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1D39] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
          >
            {t('nav.wris')}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </SurfaceCard>
      )}

      {/* Top 6 Synchronized KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <SurfaceCard className="p-4" delay={0}>
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium text-slate-500">{t('kpi.supplied')}</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Droplet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0B1D39]">
            <AnimatedNumber value={kpis.totalSuppliedLiters} formatter={(v) => formatLiters(v, false)} />
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono-data">{formatMld(kpis.totalSuppliedLiters)}</span>
            <span className="text-sky-700 font-medium">Daily rate</span>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4" delay={0.04}>
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium text-slate-500">{t('kpi.demand')}</span>
            <div className="rounded-lg bg-cyan-50 p-2 text-cyan-700">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0B1D39]">
            <AnimatedNumber value={kpis.totalDemandLiters} formatter={(v) => formatLiters(v, false)} />
          </div>
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className="font-mono-data text-slate-500">{formatMld(kpis.totalDemandLiters)}</span>
            <span
              className={
                supplyDemandDelta >= 0 ? 'font-medium text-emerald-700' : 'font-semibold text-rose-600'
              }
            >
              {supplyDemandDelta >= 0 ? 'Surplus' : 'Deficit'} {formatLiters(Math.abs(supplyDemandDelta), true)}
            </span>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4" delay={0.08}>
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium text-slate-500">{t('kpi.reservoir')}</span>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
              <Database className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0B1D39]">
            <AnimatedNumber
              value={kpis.totalReservoirAvailableLiters}
              formatter={(v) => formatLiters(v, true)}
            />
          </div>
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              of {formatLiters(kpis.totalReservoirCapacityLiters, true)}
            </span>
            <span
              className={
                kpis.reservoirRemainingPct < state.thresholds.lowReservoirPct
                  ? 'font-semibold text-rose-600'
                  : 'font-medium text-sky-700'
              }
            >
              {formatPct(kpis.reservoirRemainingPct)} full
            </span>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4" delay={0.12}>
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium text-slate-500">{t('kpi.efficiency')}</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <Gauge className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0B1D39]">
            <AnimatedNumber
              value={kpis.distributionEfficiencyPct}
              formatter={(v) => `${v.toFixed(1)}%`}
            />
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>NRW Loss: {(100 - kpis.distributionEfficiencyPct).toFixed(1)}%</span>
            <span className="text-emerald-700 font-medium">Metered ratio</span>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4" delay={0.16}>
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium text-slate-500">{t('kpi.zones')}</span>
            <div className="rounded-lg bg-slate-100 p-2 text-[#0B1D39]">
              <MapPin className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0B1D39]">
            {kpis.monitoredZonesCount}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className="text-slate-500">{state.sensors.length} IoT meters</span>
            <button
              onClick={() => onNavigate('map3d')}
              className="font-medium text-sky-700 hover:underline"
            >
              Open 3D map
            </button>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4" delay={0.2}>
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium text-slate-500">{t('kpi.alerts')}</span>
            <div
              className={`rounded-lg p-2 ${
                kpis.abnormalFlowAlertsCount > 0
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <AlertOctagon className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0B1D39]">
            <AnimatedNumber value={kpis.abnormalFlowAlertsCount} />
          </div>
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className="text-slate-500">Rule-based audit</span>
            <button
              onClick={() => onNavigate('anomalies')}
              className="font-medium text-sky-700 hover:underline"
            >
              Inspect
            </button>
          </div>
        </SurfaceCard>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Water Supply vs Demand Chart */}
        <SurfaceCard className="p-5 xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-[#0B1D39]">
                  Water Supply vs Consumer Demand (24h Cycle)
                </h2>
                <DemoBadge />
              </div>
              <p className="text-xs text-slate-500">
                Hourly municipal flow balance across supply headers (kilolitres/hr)
              </p>
            </div>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-800">
              {liveWeather ? `Live condition: ${liveWeather.conditionLabel}` : 'Synced'}
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="supplyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="demandGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  unit=" kL"
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: '#CBD5E1',
                    fontSize: 12,
                    boxShadow: '0 8px 24px rgba(11,29,57,0.1)',
                  }}
                  formatter={(value: number) => [`${value.toLocaleString('en-IN')} kL`, undefined]}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="Supplied"
                  name="Water Supplied (kL)"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  fill="url(#supplyGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="Demand"
                  name="Consumer Demand (kL)"
                  stroke={state.simulationActive ? '#E11D48' : '#0B1D39'}
                  strokeWidth={2.2}
                  strokeDasharray={state.simulationActive ? '5 4' : undefined}
                  fill="url(#demandGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>

        {/* Reservoir Capacity Chart */}
        <SurfaceCard className="p-5 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1D39]">
                Reservoir Storage Capacity
              </h2>
              <p className="text-xs text-slate-500">
                Live percentage remaining across 4 municipal storage nodes
              </p>
            </div>
            <button
              onClick={() => onNavigate('reservoirs')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900"
            >
              Details <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={reservoirChartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  unit="%"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={95}
                  tick={{ fontSize: 12, fill: '#0B1D39', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 12, borderColor: '#CBD5E1', fontSize: 12 }}
                  formatter={(value: number, _name, props) => [
                    `${value}% (${props.payload.AvailableML} / ${props.payload.CapacityML} ML)`,
                    'Remaining',
                  ]}
                />
                <Bar dataKey="RemainingPct" radius={[0, 8, 8, 0]} barSize={24}>
                  {reservoirChartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.RemainingPct < state.thresholds.lowReservoirPct
                          ? '#E11D48'
                          : entry.RemainingPct < 60
                          ? '#F59E0B'
                          : '#0284C7'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>
      </div>

      {/* Secondary Charts + Alerts Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Daily Water Consumption Chart */}
        <SurfaceCard className="p-5 xl:col-span-4">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-[#0B1D39]">
              Daily Water Consumption (10-Day)
            </h2>
            <p className="text-xs text-slate-500">
              Measured historical daily municipal demand in megalitres (ML)
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyChartData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit=" ML" />
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#CBD5E1', fontSize: 12 }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Supplied" name="Supplied (ML)" fill="#0B1D39" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Demand" name="Demand (ML)" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>

        {/* Supply Zone Performance Chart */}
        <SurfaceCard className="p-5 xl:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1D39]">
                Supply Zone Performance
              </h2>
              <p className="text-xs text-slate-500">
                Zone-wise current supply vs demand (ML/day)
              </p>
            </div>
            <button
              onClick={() => onNavigate('allocation')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900"
            >
              Allocate <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zonePerformanceData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="zone" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit=" ML" />
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#CBD5E1', fontSize: 12 }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="SupplyML" name="Supply (ML)" fill="#0284C7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="DemandML" name="Demand (ML)" fill="#0F172A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>

        {/* Recent Alerts & Notifications */}
        <SurfaceCard className="flex flex-col justify-between p-5 xl:col-span-4">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-[#0B1D39]">
                  Recent Alerts &amp; Notifications
                </h2>
                <p className="text-xs text-slate-500">
                  Explainable anomaly &amp; threshold events
                </p>
              </div>
              <button
                onClick={() => onNavigate('alerts')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900"
              >
                All alerts <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {recentAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition hover:border-sky-200"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            alert.severity === 'critical'
                              ? 'bg-rose-500'
                              : alert.severity === 'warning'
                              ? 'bg-amber-500'
                              : 'bg-sky-500'
                          }`}
                        />
                        <p className="truncate text-xs font-semibold text-[#0B1D39]">
                          {alert.title}
                        </p>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                        {alert.message}
                      </p>
                    </div>
                    {!alert.acknowledged ? (
                      <button
                        onClick={() => acknowledgeAlert(alert.id)}
                        className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-sky-300 hover:text-sky-800"
                      >
                        Ack
                      </button>
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                    <span>{alert.zoneName ?? 'City-Wide'}</span>
                    <span className="font-mono-data">{formatTimeShort(alert.timestamp)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-sky-600" />
              {state.zones.filter((z) => z.status === 'healthy' || z.status === 'normal').length}/
              {state.zones.length} zones nominal
            </span>
            <StatusPill
              status={state.simulationActive ? 'critical' : 'healthy'}
              label={state.simulationActive ? 'Stress Mode' : 'Balanced'}
            />
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
};

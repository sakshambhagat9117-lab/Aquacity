import React from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight, Clock, Database, Droplets, AlertTriangle } from 'lucide-react';
import { useAquaCity } from '../context/AquaCityContext';
import { formatLiters, formatMld } from '../lib/formatters';
import { AnimatedNumber, DemoBadge, StatusPill, SurfaceCard } from '../components/ui/MotionPrimitives';

export const ReservoirPage: React.FC = () => {
  const { state, kpis } = useAquaCity();

  return (
    <div className="space-y-6">
      {/* City Reservoir Summary Strip */}
      <SurfaceCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                Municipal Reservoir &amp; Storage Telemetry
              </h2>
              <DemoBadge label="DEMO DATA" />
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Live storage levels, inflow/outflow balance, and estimated days of supply across
              Butibori&apos;s intake barrage and elevated tanks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2">
              <div className="text-[11px] font-medium text-slate-500">Total Stored Volume</div>
              <div className="font-mono-data text-base font-bold text-[#0284C7]">
                <AnimatedNumber
                  value={kpis.totalReservoirAvailableLiters}
                  formatter={(v) => `${formatMld(v)} (${kpis.reservoirRemainingPct.toFixed(1)}%)`}
                />
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2">
              <div className="text-[11px] font-medium text-slate-500">Total Design Capacity</div>
              <div className="font-mono-data text-base font-bold text-[#0B1D39]">
                {formatMld(kpis.totalReservoirCapacityLiters)}
              </div>
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Animated Reservoir Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {state.reservoirs.map((res, idx) => {
          const pct = Math.min(100, Math.max(0, (res.currentLevelLiters / res.totalCapacityLiters) * 100));
          const isLow = pct <= state.thresholds.lowReservoirPct;
          const isCaution = !isLow && pct < 60;

          // Estimate days of supply based on gross daily outflow or net depletion
          const dailyOutflowLiters = res.outflowLpm * 60 * 24;
          const netDailyDrain = Math.max(
            dailyOutflowLiters * 0.35, // conservative reserve horizon even with partial inflow
            (res.outflowLpm - res.inflowLpm * 0.65) * 60 * 24
          );
          const estimatedDays = Math.max(
            0.4,
            res.currentLevelLiters / Math.max(1, netDailyDrain)
          );

          const waterGradient = isLow
            ? 'from-rose-600 via-rose-500 to-amber-400'
            : isCaution
            ? 'from-amber-600 via-amber-500 to-cyan-500'
            : 'from-[#0B1D39] via-[#0284C7] to-[#06B6D4]';

          return (
            <SurfaceCard key={res.id} className="p-5" delay={idx * 0.05}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-data text-xs font-bold text-sky-700">{res.id}</span>
                    <span className="text-xs text-slate-400">• {res.type}</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-[#0B1D39]">
                    {res.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Elevation {res.elevationMeters}m ASL • Serves {res.servingZoneIds.join(', ')}
                  </p>
                </div>
                <StatusPill
                  status={isLow ? 'critical' : isCaution ? 'low' : 'healthy'}
                  label={isLow ? 'Low Reserve' : isCaution ? 'Watch' : 'Optimal'}
                />
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-12">
                {/* Animated Tank Level Cutaway */}
                <div className="sm:col-span-5">
                  <div className="relative h-52 w-full overflow-hidden rounded-2xl border-2 border-slate-200/90 bg-gradient-to-b from-slate-100 to-slate-50 shadow-inner">
                    {/* Scale Ticks */}
                    <div className="pointer-events-none absolute inset-y-3 left-2.5 z-20 flex flex-col justify-between font-mono-data text-[10px] font-semibold text-slate-500">
                      <span>100%</span>
                      <span>75%</span>
                      <span>50%</span>
                      <span>25%</span>
                      <span>0%</span>
                    </div>

                    {/* Low threshold dashed line */}
                    <div
                      className="pointer-events-none absolute right-0 left-0 z-20 border-t border-dashed border-rose-500/70"
                      style={{ bottom: `${state.thresholds.lowReservoirPct}%` }}
                    >
                      <span className="absolute right-2 -top-4 rounded bg-rose-50/90 px-1 text-[9px] font-semibold text-rose-700">
                        Alert {state.thresholds.lowReservoirPct}%
                      </span>
                    </div>

                    {/* Animated Water Column */}
                    <motion.div
                      className={`absolute right-0 bottom-0 left-0 bg-gradient-to-t ${waterGradient}`}
                      initial={{ height: 0 }}
                      animate={{ height: `${pct}%` }}
                      transition={{ type: 'spring', stiffness: 70, damping: 18 }}
                    >
                      {/* Animated SVG Wave Crest */}
                      <div className="absolute -top-3 left-0 h-4 w-[200%] overflow-hidden opacity-85">
                        <svg
                          className="animate-water-wave h-full w-full"
                          viewBox="0 0 1200 40"
                          preserveAspectRatio="none"
                        >
                          <path
                            d="M0,20 C150,40 300,0 450,20 C600,40 750,0 900,20 C1050,40 1200,0 1200,20 L1200,40 L0,40 Z"
                            fill="rgba(255,255,255,0.28)"
                          />
                        </svg>
                      </div>
                    </motion.div>

                    {/* Center Percentage Readout */}
                    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
                      <div className="rounded-xl border border-white/40 bg-white/85 px-3 py-1.5 text-center shadow-sm backdrop-blur-xs">
                        <div className="font-display text-xl font-bold text-[#0B1D39]">
                          <AnimatedNumber value={pct} formatter={(v) => `${v.toFixed(1)}%`} />
                        </div>
                        <div className="text-[10px] font-medium text-slate-500">Remaining</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Telemetry Stats Column */}
                <div className="flex flex-col justify-between space-y-3 sm:col-span-7">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
                      <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <Droplets className="h-3.5 w-3.5 text-sky-600" />
                        Current Level
                      </div>
                      <div className="mt-1 font-mono-data text-sm font-bold text-[#0B1D39]">
                        <AnimatedNumber
                          value={res.currentLevelLiters}
                          formatter={(v) => formatLiters(v, true)}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
                      <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <Database className="h-3.5 w-3.5 text-slate-600" />
                        Total Capacity
                      </div>
                      <div className="mt-1 font-mono-data text-sm font-bold text-[#0B1D39]">
                        {formatLiters(res.totalCapacityLiters, true)}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                      <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <ArrowDownRight className="h-3.5 w-3.5 text-emerald-600" />
                        Inflow Rate
                      </div>
                      <div className="mt-1 font-mono-data text-sm font-bold text-emerald-700">
                        <AnimatedNumber
                          value={res.inflowLpm}
                          formatter={(v) => `${Math.round(v).toLocaleString('en-IN')} L/min`}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                      <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <ArrowUpRight className="h-3.5 w-3.5 text-sky-600" />
                        Outflow Rate
                      </div>
                      <div className="mt-1 font-mono-data text-sm font-bold text-[#0284C7]">
                        <AnimatedNumber
                          value={res.outflowLpm}
                          formatter={(v) => `${Math.round(v).toLocaleString('en-IN')} L/min`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Estimated Days of Supply */}
                  <div
                    className={`rounded-xl border p-3.5 ${
                      isLow
                        ? 'border-rose-200 bg-rose-50/80 text-rose-900'
                        : 'border-sky-200/80 bg-sky-50/60 text-[#0B1D39]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                        {isLow ? (
                          <AlertTriangle className="h-4 w-4 text-rose-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-sky-600" />
                        )}
                        Estimated Days of Supply
                      </span>
                      <span className="font-mono-data text-base font-bold">
                        {estimatedDays.toFixed(1)} days
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] opacity-80">
                      Net balance: {res.inflowLpm >= res.outflowLpm ? '+' : ''}
                      {(res.inflowLpm - res.outflowLpm).toLocaleString('en-IN')} L/min{' '}
                      {res.inflowLpm >= res.outflowLpm
                        ? '(recharging reserve)'
                        : '(net drawdown active)'}
                    </p>
                  </div>
                </div>
              </div>
            </SurfaceCard>
          );
        })}
      </div>
    </div>
  );
};

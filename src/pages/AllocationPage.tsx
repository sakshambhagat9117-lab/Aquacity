import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, ShieldAlert, Sliders, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAquaCity } from '../context/AquaCityContext';
import { formatLiters, formatMld } from '../lib/formatters';
import { DemoBadge, SurfaceCard } from '../components/ui/MotionPrimitives';

export const AllocationPage: React.FC = () => {
  const {
    state,
    kpis,
    allocations,
    updateZonePriority,
    setManualZoneAllocation,
    clearAllManualAllocations,
    runWaterShortageSimulation,
    resetSimulation,
  } = useAquaCity();

  const [proposalApprovedNotice, setProposalApprovedNotice] = useState(false);

  const totalEffectiveAllocated = allocations.reduce(
    (acc, a) => acc + a.effectiveAllocationLiters,
    0
  );
  const overallGap = kpis.totalSuppliedLiters - kpis.totalDemandLiters;

  const chartData = allocations.map((a) => ({
    zone: a.zoneName.split('—')[0].trim(),
    DemandML: Number((a.demandLiters / 1_000_000).toFixed(2)),
    CurrentML: Number((a.currentSupplyLiters / 1_000_000).toFixed(2)),
    ProposedML: Number((a.effectiveAllocationLiters / 1_000_000).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      {/* Advisory Notice & Quick Simulation Trigger */}
      <SurfaceCard className="border-amber-200/80 bg-amber-50/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-950">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <strong>Advisory Decision-Support Only:</strong> AquaCity AI computes proposed
              priority-weighted allocations for municipal engineers. Recommendations are{' '}
              <strong>never automatically executed</strong> on physical valves or municipal pumps.
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!state.simulationActive ? (
              <button
                onClick={runWaterShortageSimulation}
                className="rounded-xl bg-[#0B1D39] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#132c52]"
              >
                Test Shortage Reallocation
              </button>
            ) : (
              <button
                onClick={resetSimulation}
                className="rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
              >
                Reset Simulation
              </button>
            )}
          </div>
        </div>
      </SurfaceCard>

      {/* Allocation Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SurfaceCard className="p-4">
          <div className="text-xs font-medium text-slate-500">Available Supply Pool</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#0284C7]">
            {formatMld(kpis.totalSuppliedLiters)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {formatLiters(kpis.totalSuppliedLiters)}/day
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="text-xs font-medium text-slate-500">Aggregated City Demand</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#0B1D39]">
            {formatMld(kpis.totalDemandLiters)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {formatLiters(kpis.totalDemandLiters)}/day
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="text-xs font-medium text-slate-500">City Supply-Demand Gap</div>
          <div
            className={`mt-1 font-display text-2xl font-bold ${
              overallGap < 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {overallGap >= 0 ? '+' : '-'}
            {formatMld(Math.abs(overallGap))}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {overallGap < 0 ? 'Scarcity optimization active' : 'Balanced distribution'}
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="text-xs font-medium text-slate-500">Proposed Allocation Total</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#0B1D39]">
            {formatMld(totalEffectiveAllocated)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {allocations.filter((a) => a.manualOverrideLiters !== null).length} manual override(s)
          </div>
        </SurfaceCard>
      </div>

      {/* Allocation Comparison Chart */}
      <SurfaceCard className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base font-bold text-[#0B1D39]">
                Demand vs Current Supply vs AI-Proposed Allocation
              </h2>
              <DemoBadge />
            </div>
            <p className="text-xs text-slate-500">
              Adjust priority weights or manual sliders below to observe live reallocation across zones
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={clearAllManualAllocations}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-sky-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Auto-Optimize All
            </button>
            <button
              onClick={() => {
                setProposalApprovedNotice(true);
                window.setTimeout(() => setProposalApprovedNotice(false), 4000);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0284C7] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Export Operator Schedule
            </button>
          </div>
        </div>

        {proposalApprovedNotice && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Advisory allocation schedule staged for engineer sign-off (Simulation log recorded; no physical valves altered).
          </div>
        )}

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="zone" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit=" ML" />
              <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#CBD5E1', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="DemandML" name="Zone Demand (ML)" fill="#0B1D39" radius={[4, 4, 0, 0]} />
              <Bar dataKey="CurrentML" name="Current Supply (ML)" fill="#94A3B8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="ProposedML" name="Proposed Allocation (ML)" fill="#06B6D4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SurfaceCard>

      {/* Interactive Priority & Manual Override Table */}
      <SurfaceCard className="p-5">
        <div className="mb-4 flex items-center gap-2">
          <Sliders className="h-4 w-4 text-sky-700" />
          <h2 className="font-display text-base font-bold text-[#0B1D39]">
            Zone Priority Weights &amp; Manual Allocation Controls
          </h2>
        </div>

        <div className="space-y-4">
          {allocations.map((item) => {
            const isManual = item.manualOverrideLiters !== null;
            const maxSlider = Math.round(item.demandLiters * 1.25);

            return (
              <div
                key={item.zoneId}
                className="rounded-2xl border border-slate-200/90 bg-white/80 p-4 transition hover:border-sky-300/80"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-[#0B1D39]">
                        {item.zoneName}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {item.dominantCategory}
                      </span>
                      {isManual && (
                        <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                          Manual Override
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{item.rationale}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-right font-mono-data text-xs">
                    <div>
                      <div className="text-[10px] text-slate-400">Demand</div>
                      <div className="font-semibold text-[#0B1D39]">
                        {formatLiters(item.demandLiters, true)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Proposed</div>
                      <div className="font-bold text-[#0284C7]">
                        {formatLiters(item.effectiveAllocationLiters, true)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Coverage</div>
                      <div
                        className={`font-bold ${
                          item.coveragePct < 80
                            ? 'text-rose-600'
                            : item.coveragePct < 95
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {item.coveragePct.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-3 md:grid-cols-2">
                  {/* Priority Weight Slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">Priority Weight</span>
                      <span className="font-mono-data font-bold text-[#0B1D39]">
                        {item.priorityWeight} / 100
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={2}
                      value={item.priorityWeight}
                      onChange={(e) =>
                        updateZonePriority(item.zoneId, Number(e.target.value))
                      }
                      className="mt-2 w-full accent-[#0B1D39]"
                    />
                  </div>

                  {/* Manual Allocation Override Slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">
                        Manual Allocation Adjustment
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-data font-bold text-[#0284C7]">
                          {formatLiters(item.effectiveAllocationLiters, true)}
                        </span>
                        {isManual && (
                          <button
                            onClick={() => setManualZoneAllocation(item.zoneId, null)}
                            className="text-[11px] font-semibold text-rose-600 hover:underline"
                          >
                            Reset Auto
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={Math.round(item.demandLiters * 0.4)}
                      max={maxSlider}
                      step={25000}
                      value={item.effectiveAllocationLiters}
                      onChange={(e) =>
                        setManualZoneAllocation(item.zoneId, Number(e.target.value))
                      }
                      className="mt-2 w-full accent-[#0284C7]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </SurfaceCard>
    </div>
  );
};

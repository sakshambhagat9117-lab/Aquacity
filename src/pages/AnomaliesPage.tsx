import React from 'react';
import { Activity, AlertTriangle, CheckCircle2, Droplet, Gauge, ShieldAlert } from 'lucide-react';
import { useAquaCity } from '../context/AquaCityContext';
import { DemoBadge, StatusPill, SurfaceCard } from '../components/ui/MotionPrimitives';

export const AnomaliesPage: React.FC = () => {
  const { state, anomalies, runWaterShortageSimulation, resetSimulation } = useAquaCity();

  const criticalCount = anomalies.filter((a) => a.severity === 'critical').length;
  const warningCount = anomalies.filter((a) => a.severity === 'warning').length;

  return (
    <div className="space-y-6">
      {/* Header & Rule Engine Summary */}
      <SurfaceCard className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                Explainable Leakage &amp; Anomaly Detection
              </h2>
              <DemoBadge label="RULE-BASED ENGINE" />
            </div>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600">
              Continuously audits flow spikes, unexpected flow drops, hydraulic pressure drops, and
              supplied-vs-accounted non-revenue water (NRW) gaps against configurable municipal
              thresholds.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!state.simulationActive ? (
              <button
                onClick={runWaterShortageSimulation}
                className="rounded-xl bg-[#0B1D39] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#132c52]"
              >
                Trigger Line 03 &amp; Zone B Anomaly
              </button>
            ) : (
              <button
                onClick={resetSimulation}
                className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                Clear Stress Simulation
              </button>
            )}
          </div>
        </div>

        {/* Active Rule Thresholds Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200/70 pt-4 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Flow Spike Rule</div>
            <div className="font-mono-data text-sm font-bold text-[#0B1D39]">
              &gt; +{state.thresholds.flowSpikePct}% baseline
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Flow Reduction Rule</div>
            <div className="font-mono-data text-sm font-bold text-[#0B1D39]">
              &lt; -{state.thresholds.flowDropPct}% baseline
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Pressure Drop Rule</div>
            <div className="font-mono-data text-sm font-bold text-[#0B1D39]">
              &gt; -{state.thresholds.pressureDropPct}% nominal bar
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Water Loss (NRW) Rule</div>
            <div className="font-mono-data text-sm font-bold text-[#0B1D39]">
              &gt; {state.thresholds.unaccountedLossPct}% unaccounted
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Diagnostic Counts */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Critical Anomalies</span>
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-rose-600">
            {criticalCount}
          </div>
          <div className="text-xs text-slate-500">Immediate field inspection advised</div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Warning Observations</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-amber-700">
            {warningCount}
          </div>
          <div className="text-xs text-slate-500">Secondary flow or link drift</div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Sensors Passing Audit</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-emerald-700">
            {Math.max(0, state.sensors.length - anomalies.length)} / {state.sensors.length}
          </div>
          <div className="text-xs text-slate-500">Within nominal hydraulic envelope</div>
        </SurfaceCard>
      </div>

      {/* Diagnostic Findings List */}
      <div className="space-y-3">
        {anomalies.length === 0 ? (
          <SurfaceCard className="p-8 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
            <h3 className="mt-2 font-display text-base font-bold text-[#0B1D39]">
              No Active Hydraulic Anomalies
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              All connected flow meters are operating within configured thresholds. Run the Water
              Shortage Simulation to test Zone B &amp; Distribution Line 03 anomaly alerts.
            </p>
          </SurfaceCard>
        ) : (
          anomalies.map((diag) => (
            <SurfaceCard
              key={diag.id}
              className={`p-5 ${
                diag.severity === 'critical'
                  ? 'border-rose-300 bg-rose-50/40'
                  : 'border-amber-200 bg-amber-50/30'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill
                      status={diag.severity === 'critical' ? 'critical' : 'low'}
                      label={diag.category}
                    />
                    <span className="font-mono-data text-xs font-semibold text-sky-800">
                      {diag.sensorId}
                    </span>
                    <span className="text-xs text-slate-500">• {diag.zoneName}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0B1D39]">
                    {diag.headline}
                  </h3>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-right">
                  <div className="text-[10px] font-medium text-slate-500">Observed Reading</div>
                  <div className="font-mono-data text-sm font-bold text-rose-700">
                    {diag.metricValue}
                  </div>
                  <div className="text-[10px] text-slate-400">Expected: {diag.expectedRange}</div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200/70 pt-3 md:grid-cols-2">
                <div className="flex items-start gap-2 text-xs text-slate-700">
                  <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                  <div>
                    <strong className="text-[#0B1D39]">Rule Explanation:</strong>{' '}
                    {diag.explanation}
                  </div>
                </div>
                <div className="flex items-start gap-2 text-xs text-slate-700">
                  <Droplet className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700" />
                  <div>
                    <strong className="text-[#0B1D39]">Recommended Action:</strong>{' '}
                    {diag.recommendedAction}
                  </div>
                </div>
              </div>
            </SurfaceCard>
          ))
        )}
      </div>

      {/* Supplied vs Accounted Water Audit Table */}
      <SurfaceCard className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <Activity className="h-4 w-4 text-sky-700" />
          <h3 className="font-display text-sm font-bold text-[#0B1D39]">
            Metered Supply vs Accounted Consumer Balance (Non-Revenue Water Audit)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2.5 font-semibold">Sensor</th>
                <th className="pb-2.5 font-semibold">Zone</th>
                <th className="pb-2.5 font-semibold">Total Supplied</th>
                <th className="pb-2.5 font-semibold">Accounted Draw</th>
                <th className="pb-2.5 font-semibold">Unaccounted Loss</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.sensors.map((s) => {
                const diff = Math.max(0, s.totalSuppliedLiters - s.accountedConsumerLiters);
                const pct =
                  s.totalSuppliedLiters > 0 ? (diff / s.totalSuppliedLiters) * 100 : 0;
                const highLoss = pct >= state.thresholds.unaccountedLossPct;
                return (
                  <tr key={s.sensorId} className="hover:bg-slate-50/70">
                    <td className="py-2.5 font-mono-data font-semibold text-sky-700">
                      {s.sensorId}
                    </td>
                    <td className="py-2.5 text-slate-700">{s.zoneName}</td>
                    <td className="py-2.5 font-mono-data">
                      {Math.round(s.totalSuppliedLiters / 1000).toLocaleString('en-IN')} kL
                    </td>
                    <td className="py-2.5 font-mono-data">
                      {Math.round(s.accountedConsumerLiters / 1000).toLocaleString('en-IN')} kL
                    </td>
                    <td
                      className={`py-2.5 font-mono-data font-semibold ${
                        highLoss ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {pct.toFixed(1)}% ({Math.round(diff / 1000)} kL)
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

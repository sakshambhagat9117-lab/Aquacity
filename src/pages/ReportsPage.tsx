import React from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAquaCity } from '../context/AquaCityContext';
import { formatLiters, formatMld } from '../lib/formatters';
import { DemoBadge, SurfaceCard } from '../components/ui/MotionPrimitives';

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const csvContent = rows
    .map((row) =>
      row
        .map((cell) => {
          const s = String(cell ?? '');
          return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(',')
    )
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const ReportsPage: React.FC = () => {
  const { state, kpis, forecast, allocations } = useAquaCity();

  const handleExportZoneCsv = () => {
    const header = [
      'Zone ID',
      'Zone Name',
      'Category',
      'Current Supply (L)',
      'Estimated Demand (L)',
      'Supply-Demand Gap (L)',
      'Proposed Allocation (L)',
      'Distribution Loss (%)',
      'Pressure (bar)',
      'Status',
    ];
    const rows = state.zones.map((z) => {
      const alloc = allocations.find((a) => a.zoneId === z.id);
      return [
        z.id,
        z.name,
        z.dominantCategory,
        z.currentSupplyLiters,
        z.currentDemandLiters,
        z.currentSupplyLiters - z.currentDemandLiters,
        alloc?.effectiveAllocationLiters ?? z.proposedAllocationLiters,
        z.distributionLossPct,
        z.pressureBar,
        z.status,
      ];
    });
    downloadCsv('aquacity-butibori-zone-distribution-report.csv', [header, ...rows]);
  };

  const handleExportDailyCsv = () => {
    const header = [
      'Date',
      'Day',
      'Supplied (L)',
      'Measured Demand (L)',
      'Avg Temp (C)',
      'Estimated Loss (%)',
    ];
    const rows = state.historicalDays.map((d) => [
      d.date,
      d.dayLabel,
      d.suppliedLiters,
      d.demandLiters,
      d.avgTempC,
      d.lossPct,
    ]);
    downloadCsv('aquacity-butibori-daily-supply-report.csv', [header, ...rows]);
  };

  const monthlyProjectedByZone = state.zones.map((z) => ({
    zone: z.code,
    MonthlySupplyML: Number(((z.currentSupplyLiters * 30) / 1_000_000).toFixed(1)),
    MonthlyDemandML: Number(((z.currentDemandLiters * 30) / 1_000_000).toFixed(1)),
    EstimatedLossML: Number(
      (((z.currentSupplyLiters * (z.distributionLossPct / 100)) * 30) / 1_000_000).toFixed(2)
    ),
  }));

  const accuracyTrend = state.historicalDays.slice(-7).map((d, idx) => ({
    day: d.dayLabel,
    AccuracyPct: Number((94.6 + Math.sin(idx * 1.1) * 1.4).toFixed(1)),
    LossPct: d.lossPct,
  }));

  return (
    <div className="space-y-6">
      {/* Export & Print Toolbar */}
      <SurfaceCard className="no-print p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                Municipal Reports &amp; Water Audit Analytics
              </h2>
              <DemoBadge />
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Daily supply logs, 30-day consumption projections, NRW loss estimates, and forecast
              accuracy tracking for Butibori Nagar Parishad.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportDailyCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:text-sky-800"
            >
              <FileSpreadsheet className="h-4 w-4 text-sky-700" />
              Export Daily CSV
            </button>
            <button
              onClick={handleExportZoneCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:text-sky-800"
            >
              <Download className="h-4 w-4 text-sky-700" />
              Export Zone CSV
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1D39] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#132c52]"
            >
              <Printer className="h-4 w-4" />
              Print Report
            </button>
          </div>
        </div>
      </SurfaceCard>

      {/* Printable Report Header */}
      <div className="hidden print:block">
        <h1 className="text-xl font-bold text-[#0B1D39]">
          AquaCity AI — Butibori Nagar Parishad Water Supply &amp; Demand Report (DEMO DATA)
        </h1>
        <p className="text-xs text-slate-500">
          Generated on {new Date().toLocaleString('en-IN')} • Total Daily Supply:{' '}
          {formatMld(kpis.totalSuppliedLiters)} • Demand: {formatMld(kpis.totalDemandLiters)}
        </p>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <SurfaceCard className="p-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-[#0B1D39]">
              Monthly Zone-Wise Supply vs Consumption (30-Day Projection)
            </h3>
            <p className="text-xs text-slate-500">
              Projected monthly megalitres (ML) by distribution zone
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyProjectedByZone} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="zone" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit=" ML" />
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#CBD5E1', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="MonthlySupplyML" name="30d Supply (ML)" fill="#0284C7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="MonthlyDemandML" name="30d Demand (ML)" fill="#0B1D39" radius={[4, 4, 0, 0]} />
                <Bar dataKey="EstimatedLossML" name="Est. Water Loss (ML)" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#0B1D39]">
                Forecast Accuracy &amp; Non-Revenue Water Loss Trend
              </h3>
              <p className="text-xs text-slate-500">
                7-day rolling forecast backtest accuracy ({forecast.modelAccuracyPct}% avg) vs water loss %
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={accuracyTrend} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#CBD5E1', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="AccuracyPct"
                  name="Forecast Accuracy (%)"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="LossPct"
                  name="Water Loss (%)"
                  stroke="#E11D48"
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>
      </div>

      {/* Zone-wise Detailed Audit Table */}
      <SurfaceCard className="p-5">
        <h3 className="mb-3 font-display text-base font-bold text-[#0B1D39]">
          Zone-Wise Supply-Demand &amp; Water Loss Summary
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2.5 font-semibold">Zone</th>
                <th className="pb-2.5 font-semibold">Daily Supply</th>
                <th className="pb-2.5 font-semibold">Daily Demand</th>
                <th className="pb-2.5 font-semibold">Monthly Est. (30d)</th>
                <th className="pb-2.5 font-semibold">Est. Water Loss</th>
                <th className="pb-2.5 font-semibold">Gap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.zones.map((z) => {
                const gap = z.currentSupplyLiters - z.currentDemandLiters;
                const estLossLiters = Math.round(
                  z.currentSupplyLiters * (z.distributionLossPct / 100)
                );
                return (
                  <tr key={z.id} className="hover:bg-slate-50/75">
                    <td className="py-2.5 font-semibold text-[#0B1D39]">{z.name}</td>
                    <td className="py-2.5 font-mono-data">{formatLiters(z.currentSupplyLiters, true)}</td>
                    <td className="py-2.5 font-mono-data">{formatLiters(z.currentDemandLiters, true)}</td>
                    <td className="py-2.5 font-mono-data">
                      {formatLiters(z.currentDemandLiters * 30, true)}
                    </td>
                    <td className="py-2.5 font-mono-data text-amber-700">
                      {z.distributionLossPct}% ({formatLiters(estLossLiters, true)})
                    </td>
                    <td
                      className={`py-2.5 font-mono-data font-semibold ${
                        gap < 0 ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {gap >= 0 ? '+' : '-'}
                      {formatLiters(Math.abs(gap), true)}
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

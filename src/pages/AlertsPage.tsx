import React, { useMemo, useState } from 'react';
import { AlertOctagon, AlertTriangle, Bell, CheckCheck, CheckCircle2, Info } from 'lucide-react';
import { useAquaCity } from '../context/AquaCityContext';
import { formatDateTimeShort } from '../lib/formatters';
import type { AlertSeverity, AlertType } from '../types/water';
import { DemoBadge, SurfaceCard } from '../components/ui/MotionPrimitives';

const TYPE_LABELS: Record<AlertType, string> = {
  abnormal_flow: 'Abnormal Water Flow',
  possible_leakage: 'Possible Leakage',
  low_reservoir: 'Low Reservoir Level',
  supply_shortage: 'Supply Shortage',
  high_demand: 'High Consumer Demand',
  sensor_disconnected: 'Sensor Disconnection',
};

export const AlertsPage: React.FC = () => {
  const { state, acknowledgeAlert, acknowledgeAllAlerts } = useAquaCity();

  const [severityFilter, setSeverityFilter] = useState<'ALL' | AlertSeverity>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | AlertType>('ALL');
  const [onlyUnacknowledged, setOnlyUnacknowledged] = useState(false);

  const filteredAlerts = useMemo(() => {
    return state.alerts.filter((a) => {
      if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
      if (typeFilter !== 'ALL' && a.type !== typeFilter) return false;
      if (onlyUnacknowledged && a.acknowledged) return false;
      return true;
    });
  }, [state.alerts, severityFilter, typeFilter, onlyUnacknowledged]);

  const unackCount = state.alerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="space-y-6">
      <SurfaceCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                Municipal Alert &amp; Notification Centre
              </h2>
              <DemoBadge />
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Centralized triage for abnormal flow, leakage indicators, low reservoir reserves,
              demand surges, and sensor disconnections.
            </p>
          </div>

          <button
            onClick={acknowledgeAllAlerts}
            disabled={unackCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1D39] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#132c52] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <CheckCheck className="h-4 w-4" />
            Acknowledge All ({unackCount})
          </button>
        </div>

        {/* Filters */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200/70 pt-4 sm:grid-cols-3">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | AlertSeverity)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-sky-400"
          >
            <option value="ALL">All Severity Levels</option>
            <option value="critical">Critical Only</option>
            <option value="warning">Warning Only</option>
            <option value="info">Information Only</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | AlertType)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-sky-400"
          >
            <option value="ALL">All Alert Categories</option>
            {Object.entries(TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={onlyUnacknowledged}
              onChange={(e) => setOnlyUnacknowledged(e.target.checked)}
              className="accent-[#0284C7]"
            />
            Show unacknowledged alerts only
          </label>
        </div>
      </SurfaceCard>

      {/* Alerts Stream */}
      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <SurfaceCard className="p-8 text-center">
            <Bell className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-medium text-slate-500">
              No notifications match your current filter selection.
            </p>
          </SurfaceCard>
        ) : (
          filteredAlerts.map((alert) => {
            const Icon =
              alert.severity === 'critical'
                ? AlertOctagon
                : alert.severity === 'warning'
                ? AlertTriangle
                : Info;

            const badgeStyles =
              alert.severity === 'critical'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : alert.severity === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-sky-200 bg-sky-50 text-sky-800';

            return (
              <SurfaceCard
                key={alert.id}
                className={`p-4 transition ${
                  alert.acknowledged ? 'opacity-75' : 'border-l-4 border-l-[#0284C7]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 rounded-xl border p-2 ${badgeStyles}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${badgeStyles}`}
                        >
                          {alert.severity === 'info' ? 'Information' : alert.severity}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {TYPE_LABELS[alert.type]}
                        </span>
                        {alert.zoneName && (
                          <span className="text-xs text-slate-500">• {alert.zoneName}</span>
                        )}
                      </div>

                      <h3 className="mt-1 font-display text-sm font-bold text-[#0B1D39]">
                        {alert.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {alert.message}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span className="rounded bg-slate-50 px-2 py-0.5 font-mono-data">
                          {alert.ruleExplanation}
                        </span>
                        <span className="font-mono-data">
                          {formatDateTimeShort(alert.timestamp)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {!alert.acknowledged ? (
                      <button
                        onClick={() => acknowledgeAlert(alert.id)}
                        className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 transition hover:bg-sky-100"
                      >
                        Acknowledge
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Acknowledged
                      </span>
                    )}
                  </div>
                </div>
              </SurfaceCard>
            );
          })
        )}
      </div>
    </div>
  );
};

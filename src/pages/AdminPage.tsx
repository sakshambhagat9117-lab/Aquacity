import React, { useState } from 'react';
import { PlusCircle, RotateCcw, Settings, ShieldAlert, Sliders, Wifi } from 'lucide-react';
import { useAquaCity } from '../context/AquaCityContext';
import { formatLiters } from '../lib/formatters';
import { DemoBadge, StatusPill, SurfaceCard } from '../components/ui/MotionPrimitives';

export const AdminPage: React.FC = () => {
  const {
    state,
    updateZonePriority,
    updateZoneBaseDemand,
    updateThresholds,
    updateForecastSettings,
    toggleSensorStatus,
    addSimulatedSensor,
    resetAllDemoData,
  } = useAquaCity();

  const [newSensorId, setNewSensorId] = useState('FM-BTB-03');
  const [newSensorLabel, setNewSensorLabel] = useState('Civic Sub-Trunk Check Meter');
  const [newSensorZoneId, setNewSensorZoneId] = useState('SEC-BUTIBORI');
  const [newSensorFlow, setNewSensorFlow] = useState(640);
  const [resetNotice, setResetNotice] = useState(false);

  const handleAddSensor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSensorId.trim() || !newSensorLabel.trim()) return;
    const zone = state.zones.find((z) => z.id === newSensorZoneId) ?? state.zones[0];
    addSimulatedSensor({
      sensorId: newSensorId.trim().toUpperCase(),
      label: newSensorLabel.trim(),
      zoneId: zone.id,
      zoneName: zone.name.split('—')[0].trim(),
      pipelineId: 'PIPE-01',
      flowRateLpm: Number(newSensorFlow) || 600,
      baselineFlowLpm: Number(newSensorFlow) || 600,
      totalSuppliedLiters: 185000,
      accountedConsumerLiters: 174000,
      pressureBar: 3.45,
      baselinePressureBar: 3.45,
      connectionStatus: 'online',
      coordinates: [zone.center[0] + 0.0012, zone.center[1] - 0.0012],
      protocol: 'MQTT / LoRaWAN Ready (Demo)',
    });
    setNewSensorId(`FM-CUSTOM-${state.sensors.length + 1}`);
    setNewSensorLabel('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Global Reset */}
      <SurfaceCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                System Administration &amp; Threshold Governance
              </h2>
              <DemoBadge label="LOCALSTORAGE PERSISTENCE" />
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Configure supply zone demands, allocation priority weights, anomaly rule thresholds,
              forecast horizons, and simulated IoT flow meters.
            </p>
          </div>

          <button
            onClick={() => {
              resetAllDemoData();
              setResetNotice(true);
              window.setTimeout(() => setResetNotice(false), 3500);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <RotateCcw className="h-4 w-4" />
            Reset All Demo Data
          </button>
        </div>

        {resetNotice && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
            All zones, sensors, alerts, thresholds, and LocalStorage state have been restored to
            baseline demo defaults.
          </div>
        )}
      </SurfaceCard>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Alert Thresholds & Forecast Settings */}
        <SurfaceCard className="space-y-5 p-5 xl:col-span-5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-sky-700" />
            <h3 className="font-display text-base font-bold text-[#0B1D39]">
              Alert Thresholds &amp; Forecast Horizon
            </h3>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Flow Spike Alert Threshold</span>
                <span className="font-mono-data font-bold text-[#0284C7]">
                  +{state.thresholds.flowSpikePct}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={45}
                value={state.thresholds.flowSpikePct}
                onChange={(e) => updateThresholds({ flowSpikePct: Number(e.target.value) })}
                className="mt-1.5 w-full accent-[#0284C7]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Flow Drop Alert Threshold</span>
                <span className="font-mono-data font-bold text-[#0284C7]">
                  -{state.thresholds.flowDropPct}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={45}
                value={state.thresholds.flowDropPct}
                onChange={(e) => updateThresholds({ flowDropPct: Number(e.target.value) })}
                className="mt-1.5 w-full accent-[#0284C7]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Pressure Drop Threshold</span>
                <span className="font-mono-data font-bold text-[#0284C7]">
                  -{state.thresholds.pressureDropPct}%
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={40}
                value={state.thresholds.pressureDropPct}
                onChange={(e) => updateThresholds({ pressureDropPct: Number(e.target.value) })}
                className="mt-1.5 w-full accent-[#0284C7]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Unaccounted Water Loss (NRW) Limit</span>
                <span className="font-mono-data font-bold text-[#0284C7]">
                  {state.thresholds.unaccountedLossPct}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={25}
                value={state.thresholds.unaccountedLossPct}
                onChange={(e) =>
                  updateThresholds({ unaccountedLossPct: Number(e.target.value) })
                }
                className="mt-1.5 w-full accent-[#0284C7]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Low Reservoir Reserve Alert</span>
                <span className="font-mono-data font-bold text-[#0284C7]">
                  {state.thresholds.lowReservoirPct}%
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={65}
                value={state.thresholds.lowReservoirPct}
                onChange={(e) =>
                  updateThresholds({ lowReservoirPct: Number(e.target.value) })
                }
                className="mt-1.5 w-full accent-[#0284C7]"
              />
            </div>

            <div className="border-t border-slate-200 pt-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#0B1D39]">
                <Settings className="h-3.5 w-3.5 text-sky-700" />
                Default Forecast Period
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([3, 7, 14] as const).map((days) => (
                  <button
                    key={days}
                    onClick={() => updateForecastSettings({ horizonDays: days })}
                    className={`rounded-xl py-2 font-mono-data text-xs font-semibold transition ${
                      state.forecastSettings.horizonDays === days
                        ? 'bg-[#0B1D39] text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                    }`}
                  >
                    {days} Days
                  </button>
                ))}
              </div>
            </div>
          </div>
        </SurfaceCard>

        {/* Supply Zone Configuration */}
        <SurfaceCard className="p-5 xl:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <Sliders className="h-4 w-4 text-sky-700" />
            <h3 className="font-display text-base font-bold text-[#0B1D39]">
              Configure Supply Zones &amp; Allocation Priorities
            </h3>
          </div>

          <div className="space-y-3">
            {state.zones.map((z) => (
              <div
                key={z.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#0B1D39]">{z.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {z.wardRange} • {z.dominantCategory}
                    </div>
                  </div>
                  <div className="font-mono-data text-xs font-semibold text-[#0284C7]">
                    Base Demand: {formatLiters(z.baseDemandLiters, true)}/day
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-600">
                      <span>Base Daily Demand</span>
                      <span className="font-mono-data">{formatLiters(z.baseDemandLiters, true)}</span>
                    </div>
                    <input
                      type="range"
                      min={600000}
                      max={4500000}
                      step={50000}
                      value={z.baseDemandLiters}
                      onChange={(e) => updateZoneBaseDemand(z.id, Number(e.target.value))}
                      className="mt-1 w-full accent-[#0284C7]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-600">
                      <span>Allocation Priority Weight</span>
                      <span className="font-mono-data">{z.priorityWeight}/100</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={2}
                      value={z.priorityWeight}
                      onChange={(e) => updateZonePriority(z.id, Number(e.target.value))}
                      className="mt-1 w-full accent-[#0B1D39]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      </div>

      {/* Simulated Sensors Management */}
      <SurfaceCard className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wifi className="h-4 w-4 text-sky-700" />
            <h3 className="font-display text-base font-bold text-[#0B1D39]">
              Manage Simulated Flow Sensors ({state.sensors.length})
            </h3>
          </div>
        </div>

        <form
          onSubmit={handleAddSensor}
          className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-sky-200/70 bg-sky-50/50 p-4 md:grid-cols-5"
        >
          <input
            type="text"
            value={newSensorId}
            onChange={(e) => setNewSensorId(e.target.value)}
            placeholder="Sensor ID (e.g. FM-Z1-03)"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono-data text-xs outline-none focus:border-sky-400"
          />
          <input
            type="text"
            value={newSensorLabel}
            onChange={(e) => setNewSensorLabel(e.target.value)}
            placeholder="Location label"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-400 md:col-span-2"
          />
          <div className="flex gap-2">
            <select
              value={newSensorZoneId}
              onChange={(e) => setNewSensorZoneId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-sky-400"
            >
              {state.zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.code}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={100}
              max={4000}
              value={newSensorFlow}
              onChange={(e) => setNewSensorFlow(Number(e.target.value))}
              className="w-24 rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-mono-data text-xs outline-none focus:border-sky-400"
              title="Baseline L/min"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0284C7] px-3 py-2 text-xs font-semibold text-white transition hover:bg-sky-700"
          >
            <PlusCircle className="h-4 w-4" />
            Add Demo Sensor
          </button>
        </form>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {state.sensors.map((s) => (
            <div
              key={s.sensorId}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-xs"
            >
              <div className="min-w-0 pr-2">
                <div className="font-mono-data font-bold text-[#0284C7]">{s.sensorId}</div>
                <div className="truncate font-medium text-[#0B1D39]">{s.label}</div>
                <div className="text-[11px] text-slate-500">
                  {s.zoneName} • {s.baselineFlowLpm} L/min
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <StatusPill status={s.connectionStatus} />
                <button
                  onClick={() => toggleSensorStatus(s.sensorId)}
                  className="text-[11px] font-medium text-sky-700 hover:underline"
                >
                  {s.connectionStatus === 'disconnected' ? 'Set Online' : 'Simulate Offline'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
};

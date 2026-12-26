import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, Cpu, Filter, Gauge, Radio, Search, Wifi, WifiOff } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAquaCity } from '../context/AquaCityContext';
import { SimulatedDemoTelemetryAdapter } from '../lib/iotAdapter';
import { formatLiters, formatTimeShort } from '../lib/formatters';
import { AnimatedNumber, DemoBadge, StatusPill, SurfaceCard } from '../components/ui/MotionPrimitives';

export const LiveFlowPage: React.FC = () => {
  const { state, toggleSensorStatus } = useAquaCity();

  const [selectedZoneId, setSelectedZoneId] = useState<string>('ALL');
  const [selectedSensorId, setSelectedSensorId] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [flowHistory, setFlowHistory] = useState<
    Array<{ time: string; totalFlowLpm: number; avgPressureBar: number }>
  >([]);

  // Append rolling aggregate telemetry point on every live tick
  useEffect(() => {
    const activeSensors = state.sensors.filter((s) => s.connectionStatus !== 'disconnected');
    const totalFlowLpm = Math.round(
      activeSensors.reduce((acc, s) => acc + s.flowRateLpm, 0)
    );
    const avgPressureBar =
      activeSensors.length > 0
        ? Number(
            (
              activeSensors.reduce((acc, s) => acc + s.pressureBar, 0) / activeSensors.length
            ).toFixed(2)
          )
        : 0;

    setFlowHistory((prev) => {
      const next = [
        ...prev,
        {
          time: formatTimeShort(state.lastTickAt),
          totalFlowLpm,
          avgPressureBar,
        },
      ];
      return next.slice(-18);
    });
  }, [state.tickCount, state.lastTickAt, state.sensors]);

  const filteredSensors = useMemo(() => {
    return state.sensors.filter((s) => {
      if (selectedZoneId !== 'ALL' && s.zoneId !== selectedZoneId) return false;
      if (selectedSensorId !== 'ALL' && s.sensorId !== selectedSensorId) return false;
      if (statusFilter !== 'ALL' && s.connectionStatus !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          s.sensorId.toLowerCase().includes(q) ||
          s.label.toLowerCase().includes(q) ||
          s.zoneName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.sensors, selectedZoneId, selectedSensorId, statusFilter, searchQuery]);

  const onlineCount = state.sensors.filter((s) => s.connectionStatus === 'online').length;
  const totalLiveFlowLpm = state.sensors.reduce((acc, s) => acc + s.flowRateLpm, 0);

  return (
    <div className="space-y-6">
      {/* Header Telemetry & Future IoT Adapter Banner */}
      <SurfaceCard className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                Live Municipal Flow Meter Telemetry
              </h2>
              <DemoBadge label="DEMO DATA — SIMULATED SENSORS" />
            </div>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-600">
              Real-time flow velocity, cumulative volume, and hydraulic line pressure across
              Butibori Nagar Parishad. Built on a decoupled{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono-data text-[11px] text-[#0B1D39]">
                SensorTelemetryAdapter
              </code>{' '}
              interface so physical ultrasonic/electromagnetic IoT meters (MQTT / LoRaWAN /
              Modbus SCADA) can replace the demo simulator without UI changes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right">
              <div className="text-[11px] font-medium text-slate-500">Aggregate Live Flow</div>
              <div className="font-mono-data text-base font-bold text-[#0284C7]">
                <AnimatedNumber
                  value={totalLiveFlowLpm}
                  formatter={(v) => `${Math.round(v).toLocaleString('en-IN')} L/min`}
                />
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right">
              <div className="text-[11px] font-medium text-slate-500">Active Nodes</div>
              <div className="font-mono-data text-base font-bold text-[#0B1D39]">
                {onlineCount} / {state.sensors.length}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 text-xs text-slate-500">
          <span className="flex items-center gap-2">
            <Cpu className="h-3.5 w-3.5 text-sky-600" />
            Adapter: <strong className="text-slate-700">{SimulatedDemoTelemetryAdapter.protocolLabel}</strong>
          </span>
          <span className="flex items-center gap-1.5 font-mono-data">
            <Radio className="h-3.5 w-3.5 text-emerald-600" />
            Tick #{state.tickCount} • Updated {formatTimeShort(state.lastTickAt)}
          </span>
        </div>
      </SurfaceCard>

      {/* Live Rolling Aggregate Sparkline */}
      <SurfaceCard className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-[#0B1D39]">
              Live Aggregate Flow Rate Stream (DEMO DATA)
            </h3>
            <p className="text-xs text-slate-500">
              Rolling 3-second telemetry window across active distribution meters
            </p>
          </div>
          <StatusPill
            status={state.liveTelemetryRunning ? 'online' : 'intermittent'}
            label={state.liveTelemetryRunning ? 'Streaming Live (3s)' : 'Stream Paused'}
          />
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={flowHistory} margin={{ top: 6, right: 12, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="liveFlowGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis
                domain={['auto', 'auto']}
                tick={{ fontSize: 10, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                unit=" L/m"
              />
              <Tooltip
                contentStyle={{ borderRadius: 12, borderColor: '#CBD5E1', fontSize: 12 }}
                formatter={(v: number) => [`${v.toLocaleString('en-IN')} L/min`, 'Total Flow']}
              />
              <Area
                type="monotone"
                dataKey="totalFlowLpm"
                stroke="#0284C7"
                strokeWidth={2.5}
                fill="url(#liveFlowGrad)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </SurfaceCard>

      {/* Filter Bar */}
      <SurfaceCard className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sensor ID or label..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-sky-400"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 shrink-0 text-slate-400" />
            <select
              value={selectedZoneId}
              onChange={(e) => {
                setSelectedZoneId(e.target.value);
                setSelectedSensorId('ALL');
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-sky-400"
            >
              <option value="ALL">All Supply Zones ({state.zones.length})</option>
              {state.zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          <select
            value={selectedSensorId}
            onChange={(e) => setSelectedSensorId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-sky-400"
          >
            <option value="ALL">All Flow Sensors ({state.sensors.length})</option>
            {state.sensors
              .filter((s) => selectedZoneId === 'ALL' || s.zoneId === selectedZoneId)
              .map((s) => (
                <option key={s.sensorId} value={s.sensorId}>
                  {s.sensorId} — {s.label}
                </option>
              ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-sky-400"
          >
            <option value="ALL">All Connection States</option>
            <option value="online">Online Only</option>
            <option value="intermittent">Intermittent</option>
            <option value="disconnected">Disconnected</option>
          </select>
        </div>
      </SurfaceCard>

      {/* Sensor Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredSensors.map((sensor, idx) => {
          const deviationPct =
            sensor.baselineFlowLpm > 0
              ? ((sensor.flowRateLpm - sensor.baselineFlowLpm) / sensor.baselineFlowLpm) * 100
              : 0;
          const isAbnormal =
            sensor.connectionStatus !== 'disconnected' &&
            (Math.abs(deviationPct) >= state.thresholds.flowSpikePct ||
              sensor.pressureBar < sensor.baselinePressureBar * 0.82);

          const flowBarPct = Math.min(
            100,
            Math.max(0, (sensor.flowRateLpm / Math.max(1, sensor.baselineFlowLpm * 1.4)) * 100)
          );

          return (
            <motion.div
              key={sensor.sensorId}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
              className={`glass-panel rounded-2xl p-4 transition ${
                isAbnormal
                  ? 'border-rose-300 bg-rose-50/35'
                  : 'hover:border-sky-300/80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-data text-xs font-bold text-[#0284C7]">
                      {sensor.sensorId}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      DEMO DATA
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-sm font-bold text-[#0B1D39]">
                    {sensor.label}
                  </h3>
                  <p className="text-xs text-slate-500">{sensor.zoneName}</p>
                </div>
                <StatusPill status={sensor.connectionStatus} />
              </div>

              {/* Primary Live Metrics */}
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-200/70 bg-white/80 p-3">
                <div>
                  <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500">
                    <Activity className="h-3 w-3 text-sky-600" />
                    Flow Rate
                  </div>
                  <div className="mt-0.5 font-mono-data text-sm font-bold text-[#0B1D39]">
                    <AnimatedNumber
                      value={sensor.flowRateLpm}
                      formatter={(v) => `${Math.round(v)} L/m`}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500">
                    <Gauge className="h-3 w-3 text-cyan-600" />
                    Pressure
                  </div>
                  <div
                    className={`mt-0.5 font-mono-data text-sm font-bold ${
                      sensor.pressureBar > 0 && sensor.pressureBar < 2.7
                        ? 'text-rose-600'
                        : 'text-[#0B1D39]'
                    }`}
                  >
                    <AnimatedNumber
                      value={sensor.pressureBar}
                      formatter={(v) => `${v.toFixed(2)} bar`}
                    />
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-medium text-slate-500">Total Supplied</div>
                  <div className="mt-0.5 font-mono-data text-sm font-bold text-[#0B1D39]">
                    {formatLiters(sensor.totalSuppliedLiters, true)}
                  </div>
                </div>
              </div>

              {/* Animated Hydraulic Flow Meter Bar */}
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">
                    Baseline: <span className="font-mono-data">{sensor.baselineFlowLpm} L/min</span>
                  </span>
                  <span
                    className={`font-mono-data font-semibold ${
                      deviationPct > 15
                        ? 'text-rose-600'
                        : deviationPct < -15
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {sensor.connectionStatus === 'disconnected'
                      ? 'Offline'
                      : `${deviationPct >= 0 ? '+' : ''}${deviationPct.toFixed(1)}% vs nominal`}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <motion.div
                    className={`h-full rounded-full ${
                      sensor.connectionStatus === 'disconnected'
                        ? 'bg-slate-400'
                        : isAbnormal
                        ? 'bg-rose-500'
                        : 'bg-gradient-to-r from-sky-500 to-cyan-400'
                    }`}
                    animate={{ width: `${flowBarPct}%` }}
                    transition={{ type: 'spring', stiffness: 110, damping: 20 }}
                  />
                </div>
              </div>

              {/* Card Footer */}
              <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-2.5 text-[11px] text-slate-500">
                <span className="font-mono-data">Updated {formatTimeShort(sensor.lastUpdated)}</span>
                <button
                  onClick={() => toggleSensorStatus(sensor.sensorId)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 transition hover:border-sky-300 hover:text-sky-800"
                >
                  {sensor.connectionStatus === 'disconnected' ? (
                    <>
                      <Wifi className="h-3 w-3 text-emerald-600" />
                      Reconnect
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-3 w-3 text-slate-500" />
                      Test Drop
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

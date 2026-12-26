import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Database,
  Droplets,
  Factory,
  Info,
  Layers,
  Radio,
} from 'lucide-react';
import { useAquaCity } from '../context/AquaCityContext';
import { formatLiters, formatMld } from '../lib/formatters';
import type { NavSection, ZoneStatus } from '../types/water';
import { DemoBadge, StatusPill, SurfaceCard } from '../components/ui/MotionPrimitives';

const ZONE_COLOR_MAP: Record<ZoneStatus, { stroke: string; fill: string; label: string }> = {
  healthy: { stroke: '#059669', fill: '#10B981', label: 'Healthy Distribution Zone' },
  normal: { stroke: '#0284C7', fill: '#0EA5E9', label: 'Normal Water Supply' },
  low: { stroke: '#EA580C', fill: '#F97316', label: 'Low Supply' },
  critical: { stroke: '#E11D48', fill: '#F43F5E', label: 'Critical / Abnormal Flow' },
};

interface DistributionMapPageProps {
  onNavigate: (section: NavSection) => void;
}

export const DistributionMapPage: React.FC<DistributionMapPageProps> = ({ onNavigate }) => {
  const { state } = useAquaCity();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [selectedZoneId, setSelectedZoneId] = useState<string>('Z-B');
  const [showPipelines, setShowPipelines] = useState(true);
  const [showSensors, setShowSensors] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);

  const selectedZone =
    state.zones.find((z) => z.id === selectedZoneId) ?? state.zones[0];
  const zoneSensors = state.sensors.filter((s) => s.zoneId === selectedZone.id);
  const gapLiters = selectedZone.currentSupplyLiters - selectedZone.currentDemandLiters;

  // Initialize Leaflet map centered on Butibori Nagar Parishad
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [20.922, 78.997],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors | Illustrative Demo Overlay',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-render vector overlays whenever live telemetry, selection, or toggles update
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. Supply Zone Polygons
    state.zones.forEach((zone) => {
      const colors = ZONE_COLOR_MAP[zone.status];
      const isSelected = zone.id === selectedZoneId;

      const poly = L.polygon(zone.polygon, {
        color: colors.stroke,
        weight: isSelected ? 3.5 : 2,
        fillColor: colors.fill,
        fillOpacity: isSelected ? 0.34 : 0.2,
      });

      poly.on('click', () => {
        setSelectedZoneId(zone.id);
      });

      poly.bindTooltip(
        `<div style="font-family:Inter,sans-serif;font-size:12px;">
          <strong>${zone.code}</strong><br/>
          Supply: ${formatMld(zone.currentSupplyLiters)}<br/>
          Demand: ${formatMld(zone.currentDemandLiters)}
        </div>`,
        { sticky: true }
      );
      poly.addTo(group);

      // Zone label marker
      L.marker(zone.center, {
        interactive: false,
        icon: L.divIcon({
          className: '',
          html: `<div style="transform:translate(-50%,-50%);background:rgba(11,29,57,0.86);color:#fff;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700;white-space:nowrap;border:1px solid rgba(255,255,255,0.3);box-shadow:0 2px 6px rgba(0,0,0,0.2);">${zone.code}</div>`,
        }),
      }).addTo(group);
    });

    // 2. Distribution Pipelines
    if (showPipelines) {
      state.pipelines.forEach((pipe) => {
        const pipeColor =
          pipe.status === 'critical'
            ? '#E11D48'
            : pipe.status === 'low'
            ? '#EA580C'
            : '#0284C7';
        const line = L.polyline(pipe.path, {
          color: pipeColor,
          weight: pipe.status === 'critical' ? 5 : 3.5,
          dashArray: pipe.status === 'critical' ? '8 6' : undefined,
          opacity: 0.9,
        });
        line.bindPopup(
          `<div style="font-family:Inter,sans-serif;font-size:12px;min-width:190px;">
            <div style="font-weight:700;color:#0B1D39;">${pipe.name}</div>
            <div style="color:#64748B;font-size:11px;margin-bottom:6px;">Illustrative Demo Pipeline • Ø${pipe.diameterMm}mm</div>
            <div>Flow: <strong>${pipe.flowLpm} L/min</strong></div>
            <div>Pressure: <strong>${pipe.pressureBar} bar</strong></div>
          </div>`
        );
        line.addTo(group);
      });
    }

    // 3. Reservoirs & Water Treatment Plants
    if (showFacilities) {
      state.reservoirs.forEach((res) => {
        const pct = Math.round((res.currentLevelLiters / res.totalCapacityLiters) * 100);
        const marker = L.marker(res.coordinates, {
          icon: L.divIcon({
            className: '',
            html: `<div style="transform:translate(-50%,-50%);display:flex;align-items:center;gap:4px;background:#0B1D39;color:#fff;padding:4px 8px;border-radius:8px;font-size:10px;font-weight:600;border:2px solid ${
              pct < state.thresholds.lowReservoirPct ? '#F43F5E' : '#38BDF8'
            };box-shadow:0 4px 12px rgba(6,19,38,0.35);white-space:nowrap;">
              <span style="width:7px;height:7px;border-radius:999px;background:${
                pct < state.thresholds.lowReservoirPct ? '#F43F5E' : '#22D3EE'
              };"></span>
              ${res.shortName} (${pct}%)
            </div>`,
          }),
        });
        marker.bindPopup(
          `<div style="font-family:Inter,sans-serif;font-size:12px;">
            <strong>${res.name}</strong><br/>
            <span style="color:#64748B;">${res.type} (Demo Location)</span><br/>
            Storage: <strong>${formatLiters(res.currentLevelLiters, true)} / ${formatLiters(
            res.totalCapacityLiters,
            true
          )} (${pct}%)</strong><br/>
            Inflow: ${res.inflowLpm} L/min • Outflow: ${res.outflowLpm} L/min
          </div>`
        );
        marker.addTo(group);
      });

      state.treatmentFacilities.forEach((wtp) => {
        const marker = L.marker(wtp.coordinates, {
          icon: L.divIcon({
            className: '',
            html: `<div style="transform:translate(-50%,-50%);background:#0284C7;color:#fff;padding:4px 8px;border-radius:8px;font-size:10px;font-weight:700;border:2px solid #fff;box-shadow:0 4px 10px rgba(2,132,199,0.35);white-space:nowrap;">WTP • ${wtp.id}</div>`,
          }),
        });
        marker.bindPopup(
          `<div style="font-family:Inter,sans-serif;font-size:12px;">
            <strong>${wtp.name}</strong><br/>
            Output: <strong>${formatMld(wtp.currentOutputLitersPerDay)}</strong><br/>
            Turbidity: ${wtp.turbidityNtu} NTU • Chlorine: ${wtp.residualChlorineMgL} mg/L
          </div>`
        );
        marker.addTo(group);
      });
    }

    // 4. Flow Monitoring Sensors
    if (showSensors) {
      state.sensors.forEach((sensor) => {
        const isOffline = sensor.connectionStatus === 'disconnected';
        const isAlert =
          !isOffline &&
          (sensor.flowRateLpm > sensor.baselineFlowLpm * 1.2 ||
            sensor.pressureBar < sensor.baselinePressureBar * 0.82);

        const dot = L.circleMarker(sensor.coordinates, {
          radius: isAlert ? 8 : 6,
          color: '#ffffff',
          weight: 2,
          fillColor: isOffline ? '#64748B' : isAlert ? '#E11D48' : '#06B6D4',
          fillOpacity: 1,
        });
        dot.bindPopup(
          `<div style="font-family:Inter,sans-serif;font-size:12px;">
            <strong>${sensor.sensorId}</strong> — ${sensor.label}<br/>
            <span style="color:#64748B;">DEMO DATA • ${sensor.zoneName}</span><br/>
            Flow: <strong>${sensor.flowRateLpm} L/min</strong><br/>
            Pressure: <strong>${sensor.pressureBar} bar</strong><br/>
            Status: <strong>${sensor.connectionStatus}</strong>
          </div>`
        );
        dot.on('click', () => {
          setSelectedZoneId(sensor.zoneId);
        });
        dot.addTo(group);
      });
    }
  }, [
    state.zones,
    state.pipelines,
    state.reservoirs,
    state.treatmentFacilities,
    state.sensors,
    state.thresholds.lowReservoirPct,
    selectedZoneId,
    showPipelines,
    showSensors,
    showFacilities,
  ]);

  return (
    <div className="space-y-5">
      {/* Top Disclaimer & Layer Bar */}
      <SurfaceCard className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <DemoBadge label="ILLUSTRATIVE DEMO MAP" />
            <span className="flex items-center gap-1.5 text-xs text-slate-600">
              <Info className="h-3.5 w-3.5 text-sky-600" />
              Centered on Butibori Nagar Parishad (~20.92°N, 79.00°E). Zone boundaries, pipelines, and facility coordinates are illustrative demo representations.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="mr-1 flex items-center gap-1 font-medium text-slate-500">
              <Layers className="h-3.5 w-3.5" /> Layers:
            </span>
            <button
              onClick={() => setShowPipelines((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-medium transition ${
                showPipelines
                  ? 'border-sky-300 bg-sky-50 text-sky-800'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              Pipelines
            </button>
            <button
              onClick={() => setShowFacilities((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-medium transition ${
                showFacilities
                  ? 'border-sky-300 bg-sky-50 text-sky-800'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              Reservoirs &amp; WTP
            </button>
            <button
              onClick={() => setShowSensors((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-medium transition ${
                showSensors
                  ? 'border-sky-300 bg-sky-50 text-sky-800'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              Flow Sensors
            </button>
          </div>
        </div>
      </SurfaceCard>

      {/* Main Split View: Map + Zone Inspector */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Map Canvas */}
        <SurfaceCard className="overflow-hidden p-3 xl:col-span-8">
          {/* Quick Zone Selector Strip */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {state.zones.map((z) => {
                const active = z.id === selectedZoneId;
                const colors = ZONE_COLOR_MAP[z.status];
                return (
                  <button
                    key={z.id}
                    onClick={() => {
                      setSelectedZoneId(z.id);
                      mapRef.current?.panTo(z.center, { animate: true });
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-[#0B1D39] bg-[#0B1D39] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: colors.fill }}
                    />
                    {z.code}
                  </button>
                );
              })}
            </div>

            {/* Color Status Legend */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" /> Healthy
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0EA5E9]" /> Normal
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F97316]" /> Low Supply
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F43F5E]" /> Critical
              </span>
            </div>
          </div>

          <div
            ref={mapContainerRef}
            className="h-[480px] w-full rounded-xl border border-slate-200 sm:h-[560px]"
          />
        </SurfaceCard>

        {/* Zone Telemetry Inspector */}
        <motion.div
          key={selectedZone.id}
          initial={{ opacity: 0.7, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel flex flex-col justify-between rounded-2xl p-5 xl:col-span-4"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-200/80 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-data text-xs font-bold text-sky-700">
                    {selectedZone.code}
                  </span>
                  <span className="text-xs text-slate-400">• {selectedZone.wardRange}</span>
                </div>
                <h2 className="mt-1 font-display text-base font-bold text-[#0B1D39]">
                  {selectedZone.name}
                </h2>
                <p className="text-xs text-slate-500">
                  Dominant profile: {selectedZone.dominantCategory} • Est. Pop:{' '}
                  {selectedZone.population.toLocaleString('en-IN')}
                </p>
              </div>
              <StatusPill status={selectedZone.status} />
            </div>

            {/* Supply vs Demand vs Gap */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
                <div className="text-[11px] font-medium text-slate-500">Current Water Supply</div>
                <div className="mt-1 font-mono-data text-base font-bold text-[#0284C7]">
                  {formatLiters(selectedZone.currentSupplyLiters, true)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {formatLiters(selectedZone.currentSupplyLiters)}/day
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
                <div className="text-[11px] font-medium text-slate-500">Estimated Demand</div>
                <div className="mt-1 font-mono-data text-base font-bold text-[#0B1D39]">
                  {formatLiters(selectedZone.currentDemandLiters, true)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {formatLiters(selectedZone.currentDemandLiters)}/day
                </div>
              </div>
            </div>

            <div
              className={`rounded-xl border p-3 ${
                gapLiters >= 0
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                  : 'border-rose-200 bg-rose-50/80 text-rose-900'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5">
                  {gapLiters >= 0 ? (
                    <Droplets className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-rose-600" />
                  )}
                  Supply-Demand Gap
                </span>
                <span className="font-mono-data text-sm">
                  {gapLiters >= 0 ? '+' : '-'}
                  {formatLiters(Math.abs(gapLiters), true)}
                </span>
              </div>
              <p className="mt-1 text-[11px] opacity-85">
                {gapLiters >= 0
                  ? 'Current supply covers zone demand with positive operational buffer.'
                  : 'Active supply deficit detected. Review Smart Allocation proposal to rebalance.'}
              </p>
            </div>

            {/* Flow Sensor Information */}
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#0B1D39]">
                <Radio className="h-3.5 w-3.5 text-sky-600" />
                Zone Flow Sensors ({zoneSensors.length})
              </h3>
              <div className="space-y-2">
                {zoneSensors.map((sensor) => (
                  <div
                    key={sensor.sensorId}
                    className="rounded-xl border border-slate-200/80 bg-white p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-data font-bold text-sky-700">
                        {sensor.sensorId}
                      </span>
                      <StatusPill status={sensor.connectionStatus} />
                    </div>
                    <div className="mt-0.5 font-medium text-slate-800">{sensor.label}</div>
                    <div className="mt-2 flex items-center justify-between font-mono-data text-[11px] text-slate-600">
                      <span className="flex items-center gap-1">
                        <Activity className="h-3 w-3 text-sky-600" />
                        {sensor.flowRateLpm} L/min
                      </span>
                      <span>{sensor.pressureBar} bar</span>
                      <span>Loss {selectedZone.distributionLossPct}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Infrastructure Summary */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <Database className="h-3.5 w-3.5 text-sky-700" />
                  Priority Weight
                </span>
                <span className="font-mono-data font-bold text-[#0B1D39]">
                  {selectedZone.priorityWeight} / 100
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <Factory className="h-3.5 w-3.5 text-sky-700" />
                  Distribution Pressure
                </span>
                <span className="font-mono-data font-bold text-[#0B1D39]">
                  {selectedZone.pressureBar.toFixed(2)} bar
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex gap-2 border-t border-slate-200/70 pt-3">
            <button
              onClick={() => onNavigate('allocation')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B1D39] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#132c52]"
            >
              Adjust Allocation <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => onNavigate('flow')}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-sky-300"
            >
              Live Meters
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

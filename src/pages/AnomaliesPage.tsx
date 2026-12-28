import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Droplet,
  ExternalLink,
  Gauge,
  MapPin,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useAquaCity } from '../context/AquaCityContext';
import { INDIA_WATER_HOTSPOTS } from '../data/indiaGeo3d';
import {
  NWDP_INDIA_WATER_SECTOR,
  NWDP_WATER_SECTOR_URL,
} from '../data/indiaWaterWealth';
import { fetchNwdpDatasets, type NwdpDatasetSummary } from '../lib/realIndiaWaterService';
import { DemoBadge, StatusPill, SurfaceCard } from '../components/ui/MotionPrimitives';

export const AnomaliesPage: React.FC = () => {
  const {
    state,
    anomalies,
    liveWeather,
    nearbyVillages,
    searchAndSetWeatherLocation,
    selectWeatherCoords,
  } = useAquaCity();

  const [cityQuery, setCityQuery] = useState('');
  const [indiaFilter, setIndiaFilter] = useState('');
  const [qualityDatasets, setQualityDatasets] = useState<NwdpDatasetSummary[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchNwdpDatasets('surface water quality cpcb', 4)
      .then((rows) => {
        if (!cancelled) setQualityDatasets(rows);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const criticalCount = anomalies.filter((a) => a.severity === 'critical').length;
  const warningCount = anomalies.filter((a) => a.severity === 'warning').length;

  const wastageIndicators = NWDP_INDIA_WATER_SECTOR.filter(
    (item) => item.category === 'Wastage & Loss' || item.category === 'Usage'
  );

  // Live hydrological anomaly diagnostics for the user's selected Indian city or village
  const liveHydrologyAnomalies = useMemo(() => {
    if (!liveWeather) return [];
    const list: Array<{ title: string; severity: 'critical' | 'low' | 'healthy'; detail: string }> =
      [];

    if (
      liveWeather.riverDischargeM3s > 0 &&
      liveWeather.riverDischargeMeanM3s > 0 &&
      liveWeather.riverDischargeM3s >= liveWeather.riverDischargeMeanM3s * 1.8
    ) {
      list.push({
        title: `High Flood Spill & Runoff Anomaly in ${liveWeather.locationName}`,
        severity: 'critical',
        detail: `Live GloFAS river discharge (${liveWeather.riverDischargeM3s} m³/s) exceeds climatological mean (${liveWeather.riverDischargeMeanM3s} m³/s). Check spillway capture to prevent monsoon wastage.`,
      });
    } else if (
      liveWeather.riverDischargeMeanM3s > 1 &&
      liveWeather.riverDischargeM3s < liveWeather.riverDischargeMeanM3s * 0.45
    ) {
      list.push({
        title: `Low River Inflow Deficit in ${liveWeather.locationName}`,
        severity: 'low',
        detail: `Observed river discharge (${liveWeather.riverDischargeM3s} m³/s) is below 45% of seasonal mean (${liveWeather.riverDischargeMeanM3s} m³/s). Tighten distribution NRW loss controls.`,
      });
    }

    if (liveWeather.temperatureC >= 35 || liveWeather.evapotranspirationMm >= 0.45) {
      list.push({
        title: `Elevated Evaporative Loss Risk (${liveWeather.evapotranspirationMm} mm/hr ET₀)`,
        severity: 'low',
        detail: `Ambient temperature ${liveWeather.temperatureC}°C raises open-canal & reservoir evaporation loss in ${liveWeather.locationName}.`,
      });
    }

    if (liveWeather.soilMoisturePct <= 18) {
      list.push({
        title: `Dry Catchment Soil Moisture (${liveWeather.soilMoisturePct}%)`,
        severity: 'low',
        detail: `Low topsoil moisture indicates higher agricultural irrigation withdrawal pressure around ${liveWeather.locationName} and nearby villages.`,
      });
    }

    if (list.length === 0) {
      list.push({
        title: `Nominal Catchment Hydrology in ${liveWeather.locationName}`,
        severity: 'healthy',
        detail: `River discharge (${liveWeather.riverDischargeM3s} m³/s), soil moisture (${liveWeather.soilMoisturePct}%), and rainfall (${liveWeather.rainMm} mm) are within balanced thresholds.`,
      });
    }
    return list;
  }, [liveWeather]);

  const filteredIndiaCities = useMemo(() => {
    const q = indiaFilter.trim().toLowerCase();
    if (!q) return INDIA_WATER_HOTSPOTS;
    return INDIA_WATER_HOTSPOTS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.state.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.villages.some((v) => v.name.toLowerCase().includes(q))
    );
  }, [indiaFilter]);

  return (
    <div className="space-y-6">
      {/* NWDP National Water Wastage, Pollution & All-India City/Village Audit */}
      <SurfaceCard className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                All-India Leakage, Wastage &amp; Anomaly Surveillance
              </h2>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                NWDP WASTAGE + LIVE HYDROLOGY
              </span>
              <a
                href={NWDP_WATER_SECTOR_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
              >
                nwdp.nwic.gov.in/about/indiawatersector <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600">
              Combines NWDP national wastage &amp; untreated effluent risk factors with real-time
              catchment runoff/evaporation anomaly checks across every Indian city and village, plus
              Butibori municipal rule-based pipe &amp; NRW auditing.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (cityQuery.trim()) void searchAndSetWeatherLocation(cityQuery.trim());
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Audit any Indian city or village..."
                className="w-60 rounded-xl border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs font-medium text-[#0B1D39] outline-none focus:border-sky-400"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0B1D39] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              Audit Location
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {wastageIndicators.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-amber-200/80 bg-amber-50/55 p-3.5 text-xs"
            >
              <div className="text-[10px] font-bold tracking-wider uppercase text-amber-800">
                NWDP • {item.category}
              </div>
              <div className="mt-0.5 font-display text-base font-bold text-[#0B1D39]">
                {item.headlineMetric}
              </div>
              <p className="mt-1 leading-relaxed text-slate-700">{item.detail}</p>
            </div>
          ))}
        </div>

        {/* Live Catchment Anomalies for Active Indian City/Village */}
        {liveWeather && (
          <div className="space-y-2 border-t border-slate-200/70 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#0B1D39]">
                Live Catchment Wastage &amp; Anomaly Diagnostics — {liveWeather.locationName}
                {liveWeather.adminRegion ? `, ${liveWeather.adminRegion}` : ''}
              </span>
              <span className="font-mono-data text-[11px] text-slate-500">
                River: {liveWeather.riverDischargeM3s} m³/s • ET₀: {liveWeather.evapotranspirationMm}{' '}
                mm/hr • Soil: {liveWeather.soilMoisturePct}%
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {liveHydrologyAnomalies.map((item) => (
                <div
                  key={item.title}
                  className={`rounded-xl border p-3 text-xs ${
                    item.severity === 'critical'
                      ? 'border-rose-200 bg-rose-50/70'
                      : item.severity === 'low'
                      ? 'border-amber-200 bg-amber-50/70'
                      : 'border-emerald-200 bg-emerald-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0B1D39]">{item.title}</span>
                    <StatusPill status={item.severity} />
                  </div>
                  <p className="mt-1 text-slate-700">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {qualityDatasets.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 text-[11px]">
            <span className="font-semibold text-[#0B1D39]">NWDP Pollution/Quality Feeds:</span>
            {qualityDatasets.map((d) => (
              <a
                key={d.id}
                href={d.portalUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-sky-800 hover:bg-sky-50"
              >
                {d.title.slice(0, 42)}…
              </a>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* Pan-India Cities & Villages Leakage / Stress Registry */}
      <SurfaceCard className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1D39]">
              All-India Cities &amp; Villages Anomaly / Stress Registry (
              {filteredIndiaCities.length} Cities &amp; Surrounding Villages)
            </h3>
            <p className="text-xs text-slate-500">
              Click any city or village to audit live runoff anomalies, evaporation loss, and
              surrounding village catchments.
            </p>
          </div>
          <input
            type="text"
            value={indiaFilter}
            onChange={(e) => setIndiaFilter(e.target.value)}
            placeholder="Filter city, state, or village..."
            className="w-60 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-sky-400"
          />
        </div>

        {nearbyVillages.length > 0 && liveWeather && (
          <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50/55 p-3 text-xs">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-[#0B1D39]">
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              Live Overpass Villages Around {liveWeather.locationName} ({nearbyVillages.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {nearbyVillages.map((v) => (
                <button
                  key={`${v.name}-${v.lat}`}
                  onClick={() =>
                    void selectWeatherCoords({
                      locationName: v.name,
                      adminRegion: liveWeather.adminRegion,
                      country: 'India',
                      lat: v.lat,
                      lng: v.lng,
                    })
                  }
                  className="rounded-lg border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-medium text-emerald-950 hover:bg-emerald-100"
                >
                  {v.name} ({v.distanceKm}km)
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="max-h-96 overflow-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="sticky top-0 bg-white/95 backdrop-blur-xs">
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2">City &amp; State</th>
                <th className="pb-2">Stress / Anomaly Risk</th>
                <th className="pb-2">Primary Loss &amp; Basin Profile</th>
                <th className="pb-2">Villages Covered (Click to Audit)</th>
                <th className="pb-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredIndiaCities.map((spot) => {
                const riskStatus =
                  spot.stressIndex >= 85 ? 'critical' : spot.stressIndex >= 70 ? 'low' : 'normal';
                return (
                  <tr key={spot.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5">
                      <div className="font-semibold text-[#0B1D39]">{spot.name}</div>
                      <div className="text-[11px] text-slate-500">{spot.state}</div>
                    </td>
                    <td className="py-2.5">
                      <StatusPill
                        status={riskStatus}
                        label={`Stress ${spot.stressIndex}/100`}
                      />
                    </td>
                    <td className="py-2.5 text-slate-600">{spot.summary}</td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {spot.villages.map((v) => (
                          <button
                            key={`${spot.id}-${v.name}`}
                            onClick={() =>
                              void selectWeatherCoords({
                                locationName: v.name,
                                adminRegion: spot.state,
                                country: 'India',
                                lat: v.lat,
                                lng: v.lng,
                              })
                            }
                            className="rounded border border-emerald-200 bg-emerald-50/70 px-1.5 py-0.5 text-[10px] font-medium text-emerald-950 hover:bg-emerald-100"
                          >
                            {v.name}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() =>
                          void selectWeatherCoords({
                            locationName: spot.name.split('(')[0].trim(),
                            adminRegion: spot.state,
                            country: 'India',
                            lat: spot.lat,
                            lng: spot.lng,
                          })
                        }
                        className="rounded-lg bg-[#0B1D39] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-700"
                      >
                        Audit City
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SurfaceCard>

      {/* Local Municipal Pipe Rule Engine Summary */}
      <SurfaceCard className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                Municipal Pipe &amp; NRW Rule Engine (Butibori SCADA Model)
              </h2>
              <DemoBadge label="RULE-BASED ENGINE" />
            </div>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600">
              Audits flow spikes, unexpected flow drops, hydraulic pressure drops, and
              supplied-vs-accounted non-revenue water (NRW) gaps against configurable municipal
              thresholds.
            </p>
          </div>

          <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800">
            {liveWeather ? `${liveWeather.locationName} (${liveWeather.backgroundRegime.toUpperCase()})` : 'Synced'}
          </span>
        </div>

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
              All connected flow meters are operating within configured thresholds for the active location&apos;s hydrological state.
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

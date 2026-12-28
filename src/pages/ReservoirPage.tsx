import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Database,
  Droplets,
  ExternalLink,
  MapPin,
  Search,
  Waves,
} from 'lucide-react';
import { useAquaCity } from '../context/AquaCityContext';
import { INDIA_WATER_HOTSPOTS } from '../data/indiaGeo3d';
import {
  CWC_MAJOR_RESERVOIR_BENCHMARKS,
  NWDP_INDIA_WATER_SECTOR,
  NWDP_VERIFIED_RESERVOIR_READINGS,
  NWDP_WATER_SECTOR_URL,
} from '../data/indiaWaterWealth';
import { formatLiters, formatMld } from '../lib/formatters';
import {
  fetchNwdpCsvLatestRow,
  fetchNwdpDatasets,
  type NwdpCsvLatestReading,
  type NwdpDatasetSummary,
} from '../lib/realIndiaWaterService';
import { AnimatedNumber, DemoBadge, StatusPill, SurfaceCard } from '../components/ui/MotionPrimitives';

export const ReservoirPage: React.FC = () => {
  const {
    state,
    kpis,
    liveWeather,
    nearbyReservoirs,
    nearbyVillages,
    villagesLoading,
    searchAndSetWeatherLocation,
    selectWeatherCoords,
  } = useAquaCity();

  const [cityVillageQuery, setCityVillageQuery] = useState('');
  const [tableFilter, setTableFilter] = useState('');
  const [nwdpDatasets, setNwdpDatasets] = useState<NwdpDatasetSummary[]>([]);
  const [nwdpLoading, setNwdpLoading] = useState(false);
  const [nwdpError, setNwdpError] = useState('');
  const [csvPreview, setCsvPreview] = useState<{ title: string; reading: NwdpCsvLatestReading } | null>(
    null
  );

  const activeRegionLabel = liveWeather?.adminRegion || 'Maharashtra';

  useEffect(() => {
    let cancelled = false;
    const loadNwdp = async () => {
      setNwdpLoading(true);
      setNwdpError('');
      try {
        const cleanState = activeRegionLabel.split('(')[0].trim();
        const rows = await fetchNwdpDatasets(`reservoir storage ${cleanState}`, 6);
        const finalRows =
          rows.length > 0 ? rows : await fetchNwdpDatasets('reservoir storage', 6);
        if (!cancelled) setNwdpDatasets(finalRows);
      } catch (err) {
        if (!cancelled) {
          setNwdpError(
            err instanceof Error
              ? `${err.message} (showing NWDP verified baseline below)`
              : 'NWDP live catalog unavailable'
          );
        }
      } finally {
        if (!cancelled) setNwdpLoading(false);
      }
    };
    void loadNwdp();
    return () => {
      cancelled = true;
    };
  }, [activeRegionLabel]);

  const filteredIndiaLocations = useMemo(() => {
    const q = tableFilter.trim().toLowerCase();
    if (!q) return INDIA_WATER_HOTSPOTS;
    return INDIA_WATER_HOTSPOTS.filter(
      (spot) =>
        spot.name.toLowerCase().includes(q) ||
        spot.state.toLowerCase().includes(q) ||
        spot.summary.toLowerCase().includes(q) ||
        spot.villages.some((v) => v.name.toLowerCase().includes(q))
    );
  }, [tableFilter]);

  const storageSectorCards = NWDP_INDIA_WATER_SECTOR.filter(
    (s) => s.category === 'Storage & Variability' || s.category === 'Availability'
  );

  return (
    <div className="space-y-6">
      {/* All-India City & Village Reservoir Search + NWDP Overview */}
      <SurfaceCard className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                All-India Reservoir Storage &amp; Village Catchment Monitor
              </h2>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                NWDP + LIVE OVERPASS + GLOFAS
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
            <p className="mt-1 text-xs text-slate-600">
              Search any city or village in India to inspect nearby real dams/reservoirs, NWDP
              state storage datasets, live river inflow discharge, and soil moisture storage.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (cityVillageQuery.trim()) void searchAndSetWeatherLocation(cityVillageQuery.trim());
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={cityVillageQuery}
                onChange={(e) => setCityVillageQuery(e.target.value)}
                placeholder="Search any Indian city or village..."
                className="w-60 rounded-xl border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs font-medium text-[#0B1D39] outline-none focus:border-sky-400"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0B1D39] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              Sync Storage
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {storageSectorCards.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-sky-200/80 bg-sky-50/55 p-3.5 text-xs"
            >
              <div className="text-[10px] font-bold tracking-wider uppercase text-sky-800">
                NWDP • {item.category}
              </div>
              <div className="mt-0.5 font-display text-lg font-bold text-[#0B1D39]">
                {item.headlineMetric}
              </div>
              <p className="mt-1 leading-relaxed text-slate-700">{item.detail}</p>
            </div>
          ))}
        </div>
      </SurfaceCard>

      {/* Active City/Village Real Nearby Dams + NWDP Live Catalog */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <SurfaceCard className="space-y-3 p-5 xl:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#0B1D39]">
                Real Dams &amp; Reservoirs Near{' '}
                {liveWeather ? liveWeather.locationName : 'Selected Location'}
              </h3>
              <p className="text-xs text-slate-500">
                Discovered live via OpenStreetMap Overpass (40 km radius) + GloFAS inflow runoff
              </p>
            </div>
            {villagesLoading && (
              <span className="text-[11px] font-medium text-sky-700">Scanning OSM...</span>
            )}
          </div>

          {liveWeather && (
            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="text-[10px] text-slate-500">Catchment Soil Moisture</div>
                <div className="font-mono-data text-base font-bold text-emerald-700">
                  {liveWeather.soilMoisturePct}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="text-[10px] text-slate-500">River Inflow Discharge</div>
                <div className="font-mono-data text-base font-bold text-[#0284C7]">
                  {liveWeather.riverDischargeM3s} m³/s
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="text-[10px] text-slate-500">Nearby Villages</div>
                <div className="font-mono-data text-base font-bold text-[#0B1D39]">
                  {nearbyVillages.length}
                </div>
              </div>
            </div>
          )}

          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {nearbyReservoirs.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                No named OSM dams/reservoirs found inside 40 km for this coordinate; check the
                Pan-India CWC &amp; NWDP benchmarks below or try Nagpur, Mumbai, Pune, Bhopal, or
                Hyderabad.
              </div>
            ) : (
              nearbyReservoirs.map((r) => (
                <div
                  key={`${r.name}-${r.lat}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#0B1D39]">{r.name}</div>
                    <div className="font-mono-data text-[10px] text-slate-500">
                      {r.kind.toUpperCase()} • {r.lat.toFixed(3)}°N, {r.lng.toFixed(3)}°E
                    </div>
                  </div>
                  <span className="rounded-full bg-sky-50 px-2 py-0.5 font-mono-data text-[11px] font-semibold text-[#0284C7]">
                    {r.distanceKm} km
                  </span>
                </div>
              ))
            )}
          </div>

          {nearbyVillages.length > 0 && (
            <div className="border-t border-slate-200/70 pt-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#0B1D39]">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                Active Catchment Villages ({nearbyVillages.length}) — click to inspect storage
              </div>
              <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                {nearbyVillages.map((v) => (
                  <button
                    key={`${v.name}-${v.lat}`}
                    onClick={() =>
                      void selectWeatherCoords({
                        locationName: v.name,
                        adminRegion: activeRegionLabel,
                        country: 'India',
                        lat: v.lat,
                        lng: v.lng,
                      })
                    }
                    className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2 py-0.5 text-[11px] font-medium text-emerald-950 hover:bg-emerald-100"
                  >
                    {v.name} ({v.distanceKm}km)
                  </button>
                ))}
              </div>
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="space-y-3 p-5 xl:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-[#0B1D39]">
                <Waves className="h-4 w-4 text-[#0284C7]" />
                NWDP Official Storage Datasets ({activeRegionLabel})
              </h3>
              <p className="text-xs text-slate-500">
                Live CKAN feed from National Water Data Portal (`nwdp.nwic.gov.in`)
              </p>
            </div>
            {nwdpLoading && <span className="text-[11px] text-sky-700">Querying NWDP...</span>}
          </div>

          {nwdpError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
              {nwdpError}
            </div>
          )}

          {/* Verified 2026 Pench / Totladoh NWDP Telemetry */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {NWDP_VERIFIED_RESERVOIR_READINGS.map((rec) => (
              <div
                key={rec.station}
                className="rounded-xl border border-cyan-200 bg-cyan-50/60 p-3 text-xs"
              >
                <div className="flex items-center justify-between font-semibold text-[#0B1D39]">
                  <span>{rec.station}</span>
                  <span className="font-mono-data text-[#0284C7]">{rec.waterLevelMeters} m</span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  {rec.agency} • {rec.district}, {rec.state} ({rec.basin})
                </div>
                <div className="mt-1 font-mono-data text-[10px] text-slate-500">
                  NWDP Observed: {rec.latestObservedAt}
                </div>
              </div>
            ))}
          </div>

          {/* Live NWDP Catalog List */}
          <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
            {nwdpDatasets.map((ds) => (
              <div
                key={ds.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-[#0B1D39]">{ds.title}</div>
                  <div className="text-[10px] text-slate-500">
                    {ds.organization} • {ds.formats.join(', ')}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {ds.csvUrl && (
                    <button
                      onClick={() => {
                        void fetchNwdpCsvLatestRow(ds.csvUrl!).then((reading) => {
                          if (reading) setCsvPreview({ title: ds.title, reading });
                        });
                      }}
                      className="rounded-lg bg-sky-50 px-2 py-1 text-[10px] font-semibold text-sky-800 hover:bg-sky-100"
                    >
                      Read Latest Row
                    </button>
                  )}
                  <a
                    href={ds.portalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-700 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {csvPreview && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-2.5 text-xs text-emerald-950">
              <strong>{csvPreview.reading.station || csvPreview.title}:</strong>{' '}
              {csvPreview.reading.valueLabel} ({csvPreview.reading.state}{' '}
              {csvPreview.reading.district}) @ {csvPreview.reading.timestamp}
            </div>
          )}
        </SurfaceCard>
      </div>

      {/* All-India Cities & Surrounding Villages Storage Matrix */}
      <SurfaceCard className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1D39]">
              Pan-India Cities &amp; Villages Reservoir / Storage Directory (
              {filteredIndiaLocations.length} Cities •{' '}
              {filteredIndiaLocations.reduce((acc, s) => acc + s.villages.length, 0)} Mapped
              Villages)
            </h3>
            <p className="text-xs text-slate-500">
              Filter by any Indian city, state, or village name, or click Sync to load real-time
              OpenStreetMap reservoirs and NWDP datasets.
            </p>
          </div>
          <input
            type="text"
            value={tableFilter}
            onChange={(e) => setTableFilter(e.target.value)}
            placeholder="Filter city, state or village..."
            className="w-60 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-sky-400"
          />
        </div>

        <div className="max-h-96 overflow-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="sticky top-0 bg-white/95 backdrop-blur-xs">
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2">City &amp; State</th>
                <th className="pb-2">Basin / Storage Profile</th>
                <th className="pb-2">Est. Demand</th>
                <th className="pb-2">Surrounding Villages (Click to Sync)</th>
                <th className="pb-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredIndiaLocations.map((spot) => (
                <tr key={spot.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5">
                    <div className="font-semibold text-[#0B1D39]">{spot.name}</div>
                    <div className="text-[11px] text-slate-500">{spot.state}</div>
                  </td>
                  <td className="py-2.5 text-slate-600">{spot.summary}</td>
                  <td className="py-2.5 font-mono-data font-semibold text-[#0284C7]">
                    {spot.demandMld} MLD
                  </td>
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
                      Sync City
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Major CWC National Benchmarks Strip */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {CWC_MAJOR_RESERVOIR_BENCHMARKS.map((b) => (
            <button
              key={b.name}
              onClick={() =>
                void selectWeatherCoords({
                  locationName: b.name,
                  adminRegion: b.state,
                  country: 'India',
                  lat: b.lat,
                  lng: b.lng,
                })
              }
              className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-left transition hover:border-sky-300"
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#0B1D39]">
                <span>{b.name}</span>
                <span className="font-mono-data text-[#0284C7]">{b.liveCapacityBcm} BCM</span>
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {b.river} • {b.state}
              </div>
            </button>
          ))}
        </div>
      </SurfaceCard>

      {/* City Reservoir Summary Strip (Local Municipal SCADA Model) */}
      <SurfaceCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1D39]">
                Municipal Tank &amp; Local Storage SCADA Model (Butibori)
              </h2>
              <DemoBadge label="SCADA MODEL" />
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Simulated municipal tank levels, inflow/outflow balance, and estimated days of supply
              across Butibori&apos;s intake barrage and elevated tanks.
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

          const dailyOutflowLiters = res.outflowLpm * 60 * 24;
          const netDailyDrain = Math.max(
            dailyOutflowLiters * 0.35,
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
                <div className="sm:col-span-5">
                  <div className="relative h-52 w-full overflow-hidden rounded-2xl border-2 border-slate-200/90 bg-gradient-to-b from-slate-100 to-slate-50 shadow-inner">
                    <div className="pointer-events-none absolute inset-y-3 left-2.5 z-20 flex flex-col justify-between font-mono-data text-[10px] font-semibold text-slate-500">
                      <span>100%</span>
                      <span>75%</span>
                      <span>50%</span>
                      <span>25%</span>
                      <span>0%</span>
                    </div>

                    <div
                      className="pointer-events-none absolute right-0 left-0 z-20 border-t border-dashed border-rose-500/70"
                      style={{ bottom: `${state.thresholds.lowReservoirPct}%` }}
                    >
                      <span className="absolute right-2 -top-4 rounded bg-rose-50/90 px-1 text-[9px] font-semibold text-rose-700">
                        Alert {state.thresholds.lowReservoirPct}%
                      </span>
                    </div>

                    <motion.div
                      className={`absolute right-0 bottom-0 left-0 bg-gradient-to-t ${waterGradient}`}
                      initial={{ height: 0 }}
                      animate={{ height: `${pct}%` }}
                      transition={{ type: 'spring', stiffness: 70, damping: 18 }}
                    >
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

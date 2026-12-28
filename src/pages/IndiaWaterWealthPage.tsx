import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CloudRain,
  Database,
  Droplets,
  ExternalLink,
  Globe,
  Info,
  KeyRound,
  MapPin,
  Search,
  Waves,
} from 'lucide-react';
import { useAquaCity } from '../context/AquaCityContext';
import {
  CWC_MAJOR_RESERVOIR_BENCHMARKS,
  INDIA_WRIS_URL,
  NATIONAL_WATER_BUDGET,
  NWDP_INDIA_WATER_SECTOR,
  NWDP_VERIFIED_RESERVOIR_READINGS,
  NWDP_WATER_SECTOR_URL,
  PER_CAPITA_WATER_TREND,
  RIVER_BASIN_WATER_WEALTH,
  SECTORAL_DEMAND_PROJECTIONS,
} from '../data/indiaWaterWealth';
import { SurfaceCard } from '../components/ui/MotionPrimitives';

export const IndiaWaterWealthPage: React.FC = () => {
  const {
    liveWeather,
    nearbyVillages,
    nearbyReservoirs,
    villagesLoading,
    selectWeatherCoords,
    searchAndSetWeatherLocation,
    t,
  } = useAquaCity();

  const [basinQuery, setBasinQuery] = useState('');
  const [citySearch, setCitySearch] = useState('');
  const [ogdResourceId, setOgdResourceId] = useState(
    () => localStorage.getItem('aquacity_ogd_resource_id') || ''
  );
  const [ogdApiKey, setOgdApiKey] = useState(
    () => localStorage.getItem('aquacity_ogd_api_key') || ''
  );
  const [ogdRows, setOgdRows] = useState<Array<Record<string, unknown>>>([]);
  const [ogdStatus, setOgdStatus] = useState<string>('');
  const [ogdLoading, setOgdLoading] = useState(false);

  const filteredBasins = useMemo(() => {
    const q = basinQuery.trim().toLowerCase();
    if (!q) return RIVER_BASIN_WATER_WEALTH;
    return RIVER_BASIN_WATER_WEALTH.filter(
      (b) =>
        b.basin.toLowerCase().includes(q) ||
        b.majorStates.toLowerCase().includes(q) ||
        b.cwcStatus.toLowerCase().includes(q)
    );
  }, [basinQuery]);

  const handleOgdFetch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ogdResourceId.trim() || !ogdApiKey.trim()) {
      setOgdStatus('Enter both a data.gov.in Resource ID and API key to query CWC / OGD JSON records.');
      return;
    }
    setOgdLoading(true);
    setOgdStatus('');
    localStorage.setItem('aquacity_ogd_resource_id', ogdResourceId.trim());
    localStorage.setItem('aquacity_ogd_api_key', ogdApiKey.trim());
    try {
      const url = `https://api.data.gov.in/resource/${encodeURIComponent(
        ogdResourceId.trim()
      )}?api-key=${encodeURIComponent(ogdApiKey.trim())}&format=json&limit=12`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`OGD API returned HTTP ${res.status}`);
      const json = (await res.json()) as {
        records?: Array<Record<string, unknown>>;
        title?: string;
        message?: string;
      };
      if (json.records && json.records.length > 0) {
        setOgdRows(json.records);
        setOgdStatus(
          `Loaded ${json.records.length} live records${json.title ? ` from "${json.title}"` : ''}.`
        );
      } else {
        setOgdRows([]);
        setOgdStatus(json.message || 'Connected, but 0 records returned for that Resource ID.');
      }
    } catch (err) {
      setOgdRows([]);
      setOgdStatus(
        err instanceof Error ? err.message : 'Unable to reach api.data.gov.in from browser.'
      );
    } finally {
      setOgdLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Source Provenance Banner */}
      <SurfaceCard className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <Waves className="h-3 w-3" />
                LIVE HYDROLOGY + INDIA-WRIS BASELINE
              </span>
              <a
                href={INDIA_WRIS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
              >
                India-WRIS: India&apos;s Water Wealth <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <h2 className="mt-2 font-display text-xl font-bold text-[#0B1D39]">
              {t('wris.title')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">{t('wris.subtitle')}</p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (citySearch.trim()) void searchAndSetWeatherLocation(citySearch.trim());
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                placeholder="Any Indian city or village..."
                className="w-56 rounded-xl border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs font-medium text-[#0B1D39] outline-none focus:border-sky-400 sm:w-64"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0B1D39] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              Sync City / Village
            </button>
          </form>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-sky-200/80 bg-sky-50/75 p-3 text-xs text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
          <div>
            <strong>Data Provenance &amp; Real-Time Transparency:</strong> Weather, rainfall, soil
            moisture, evapotranspiration (ET₀), and 7-day river discharge are fetched{' '}
            <strong>live</strong> via Open-Meteo &amp; GloFAS; villages and dams/reservoirs around
            any selected city are fetched <strong>live</strong> via OpenStreetMap Nominatim &amp;
            Overpass. National water wealth &amp; basin statistics below are official published{' '}
            <strong>India-WRIS / CWC / NCIWRD</strong> macro records (the India-WRIS portal itself
            does not expose an open CORS telemetry API without credentials; connect an optional{' '}
            <code>data.gov.in</code> Resource ID below for live OGD reservoir bulletins).
          </div>
        </div>
      </SurfaceCard>

      {/* Live Open-Meteo Hydrology + River Discharge + OSM Nearby Reservoirs/Villages */}
      {liveWeather && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <SurfaceCard className="p-5 xl:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#0B1D39]">
                  Live Catchment Hydrology — {liveWeather.locationName}
                  {liveWeather.adminRegion ? `, ${liveWeather.adminRegion}` : ''}
                </h3>
                <p className="text-xs text-slate-500">
                  Real-time Open-Meteo + GloFAS River Discharge ({liveWeather.lat.toFixed(3)}°N,{' '}
                  {liveWeather.lng.toFixed(3)}°E)
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 px-2.5 py-1 font-mono-data text-xs font-bold text-cyan-900">
                <CloudRain className="h-3.5 w-3.5" />
                {liveWeather.conditionLabel} • {liveWeather.temperatureC}°C
              </span>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">River Discharge (Today)</div>
                <div className="mt-1 font-mono-data text-lg font-bold text-[#0284C7]">
                  {liveWeather.riverDischargeM3s} m³/s
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">Soil Moisture (0–1cm)</div>
                <div className="mt-1 font-mono-data text-lg font-bold text-emerald-700">
                  {liveWeather.soilMoisturePct}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">FAO Evapotranspiration</div>
                <div className="mt-1 font-mono-data text-lg font-bold text-amber-700">
                  {liveWeather.evapotranspirationMm} mm/h
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">Live Rainfall / Rain</div>
                <div className="mt-1 font-mono-data text-lg font-bold text-[#0B1D39]">
                  {liveWeather.rainMm} mm
                </div>
              </div>
            </div>

            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={liveWeather.dailyDischargeSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit=" m³/s" />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area
                    type="monotone"
                    dataKey="maxM3s"
                    name="Max Discharge (m³/s)"
                    stroke="#0284C7"
                    fill="#38bdf8"
                    fillOpacity={0.2}
                  />
                  <Area
                    type="monotone"
                    dataKey="dischargeM3s"
                    name="River Discharge (m³/s)"
                    stroke="#0B1D39"
                    fill="#0ea5e9"
                    fillOpacity={0.35}
                  />
                  <Line
                    type="monotone"
                    dataKey="meanM3s"
                    name="Climatological Mean"
                    stroke="#10b981"
                    strokeDasharray="4 4"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </SurfaceCard>

          <SurfaceCard className="flex flex-col justify-between gap-4 p-5 xl:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#0B1D39]">
                  Real Nearby Dams, Reservoirs &amp; Villages
                </h3>
                {villagesLoading && (
                  <span className="text-[11px] font-medium text-sky-700">Scanning OSM...</span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Discovered around {liveWeather.locationName} via OpenStreetMap Overpass. Click any
                village to sync its live weather &amp; runoff.
              </p>

              <div className="mt-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#0B1D39]">
                  <Database className="h-3.5 w-3.5 text-sky-600" />
                  Nearby Dams &amp; Reservoirs ({nearbyReservoirs.length})
                </div>
                {nearbyReservoirs.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-500">
                    No mapped OSM dams within 40 km radius or Overpass rate-limited; try Mumbai,
                    Pune, Nagpur, or Hyderabad.
                  </div>
                ) : (
                  <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                    {nearbyReservoirs.map((r) => (
                      <div
                        key={`${r.name}-${r.lat}`}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#0B1D39]">{r.name}</span>
                          <span className="ml-1.5 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] uppercase text-sky-800">
                            {r.kind}
                          </span>
                        </div>
                        <span className="font-mono-data text-[11px] text-slate-500">
                          {r.distanceKm} km
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#0B1D39]">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  {t('map.villagesTitle')} ({nearbyVillages.length})
                </div>
                <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">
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
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2 py-1 text-[11px] font-medium text-emerald-950 transition hover:bg-emerald-100"
                      title={`${v.type} • ${v.distanceKm} km • ${v.lat.toFixed(3)}, ${v.lng.toFixed(3)}`}
                    >
                      <span>{v.name}</span>
                      <span className="font-mono-data text-[10px] text-emerald-700">
                        {v.distanceKm}km
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </SurfaceCard>
        </div>
      )}

      {/* India-WRIS Macro National Water Budget Cards */}
      <SurfaceCard className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1D39]">
              India-WRIS: India&apos;s Water Wealth at a Glance
            </h3>
            <p className="text-xs text-slate-500">
              Official Central Water Commission (CWC) / NCIWRD / CGWB national water balance records
            </p>
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono-data text-[11px] text-slate-700">
            Source: indiawris.gov.in
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {NATIONAL_WATER_BUDGET.map((item) => (
            <div
              key={item.metric}
              className="rounded-xl border border-slate-200/80 bg-white/85 p-3.5"
            >
              <div className="text-[11px] font-medium text-slate-500">{item.metric}</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-bold text-[#0B1D39]">
                  {item.value}
                </span>
                <span className="font-mono-data text-xs font-semibold text-[#0284C7]">
                  {item.unit}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{item.notes}</p>
            </div>
          ))}
        </div>
      </SurfaceCard>

      {/* NWDP India Water Sector Usage, Storage & Wastage Breakdown */}
      <SurfaceCard className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1D39]">
              National Water Data Portal (NWIC): Usage, Storage &amp; Wastage Dynamics
            </h3>
            <p className="text-xs text-slate-500">
              Official structural records from Ministry of Jal Shakti (nwdp.nwic.gov.in/about/indiawatersector)
            </p>
          </div>
          <a
            href={NWDP_WATER_SECTOR_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-800 hover:bg-sky-100"
          >
            nwdp.nwic.gov.in <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {NWDP_INDIA_WATER_SECTOR.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-slate-200/80 bg-white/85 p-3.5 text-xs"
            >
              <div className="text-[10px] font-bold tracking-wider uppercase text-sky-700">
                {item.category}
              </div>
              <div className="mt-0.5 font-display text-base font-bold text-[#0B1D39]">
                {item.headlineMetric}
              </div>
              <div className="mt-0.5 font-semibold text-slate-800">{item.title}</div>
              <p className="mt-1 leading-relaxed text-slate-600">{item.detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200/70 pt-3 sm:grid-cols-2">
          {NWDP_VERIFIED_RESERVOIR_READINGS.map((rec) => (
            <div
              key={rec.station}
              className="flex items-center justify-between rounded-xl border border-cyan-200 bg-cyan-50/60 px-3.5 py-2.5 text-xs"
            >
              <div>
                <div className="font-semibold text-[#0B1D39]">{rec.station}</div>
                <div className="text-[11px] text-slate-600">
                  {rec.agency} • {rec.district}, {rec.state} ({rec.basin}) • {rec.latestObservedAt}
                </div>
              </div>
              <span className="font-mono-data text-sm font-bold text-[#0284C7]">
                {rec.waterLevelMeters} m
              </span>
            </div>
          ))}
        </div>
      </SurfaceCard>

      {/* Per-Capita Availability + Sectoral Water Usage Charts */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <SurfaceCard className="p-5 xl:col-span-6">
          <h3 className="font-display text-base font-bold text-[#0B1D39]">
            Per Capita Water Availability Decline (m³ / year)
          </h3>
          <p className="mb-3 text-xs text-slate-500">
            Falkenmark water-stress threshold (&lt;1,700 m³) &amp; scarcity threshold (&lt;1,000 m³)
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={PER_CAPITA_WATER_TREND}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} unit=" m³" />
                <Tooltip />
                <ReferenceLine
                  y={1700}
                  stroke="#f59e0b"
                  strokeDasharray="4 4"
                  label={{ value: 'Stress 1,700 m³', position: 'insideTopRight', fontSize: 10 }}
                />
                <ReferenceLine
                  y={1000}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                  label={{ value: 'Scarcity 1,000 m³', position: 'insideTopRight', fontSize: 10 }}
                />
                <Line
                  type="monotone"
                  dataKey="perCapitaM3"
                  name="Per Capita Availability (m³)"
                  stroke="#0284C7"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-5 xl:col-span-6">
          <h3 className="font-display text-base font-bold text-[#0B1D39]">
            Sectoral Water Usage &amp; Demand Projections (NCIWRD • BCM)
          </h3>
          <p className="mb-3 text-xs text-slate-500">
            High-demand national water requirement across Irrigation, Drinking, Industry &amp; Power
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SECTORAL_DEMAND_PROJECTIONS}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="sector" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} unit=" BCM" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="y2010HighBcm" name="2010 (BCM)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="y2025HighBcm" name="2025 (BCM)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="y2050HighBcm" name="2050 (BCM)" fill="#0B1D39" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>
      </div>

      {/* River Basins Table & Major CWC Reservoirs */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <SurfaceCard className="p-5 xl:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#0B1D39]">
                India River Basin-Wise Water Wealth (BCM)
              </h3>
              <p className="text-xs text-slate-500">
                Average annual surface water potential &amp; replenishable groundwater (India-WRIS / CWC)
              </p>
            </div>
            <input
              type="text"
              value={basinQuery}
              onChange={(e) => setBasinQuery(e.target.value)}
              placeholder="Filter basin or state..."
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-sky-400"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-2">River Basin</th>
                  <th className="pb-2">Surface Runoff (BCM)</th>
                  <th className="pb-2">Groundwater (BCM)</th>
                  <th className="pb-2">States Covered</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBasins.map((b) => (
                  <tr key={b.basin} className="hover:bg-slate-50/70">
                    <td className="py-2.5 font-semibold text-[#0B1D39]">{b.basin}</td>
                    <td className="py-2.5 font-mono-data font-bold text-[#0284C7]">
                      {b.avgAnnualSurfaceFlowBcm}
                    </td>
                    <td className="py-2.5 font-mono-data text-slate-700">
                      {b.replenishableGroundwaterBcm ?? 'Composite / N/A'}
                    </td>
                    <td className="py-2.5 text-slate-600">{b.majorStates}</td>
                    <td className="py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          b.cwcStatus === 'Water Rich'
                            ? 'bg-emerald-50 text-emerald-800'
                            : b.cwcStatus === 'Deficit'
                            ? 'bg-rose-50 text-rose-700'
                            : b.cwcStatus === 'Stressed'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-sky-50 text-sky-800'
                        }`}
                      >
                        {b.cwcStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SurfaceCard>

        <SurfaceCard className="space-y-3 p-5 xl:col-span-4">
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-[#0284C7]" />
            <h3 className="font-display text-base font-bold text-[#0B1D39]">
              CWC Benchmark Major Reservoirs
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Click any landmark reservoir to sync live Open-Meteo catchment weather &amp; discharge.
          </p>
          <div className="space-y-2.5">
            {CWC_MAJOR_RESERVOIR_BENCHMARKS.map((r) => (
              <button
                key={r.name}
                onClick={() =>
                  void selectWeatherCoords({
                    locationName: r.name,
                    adminRegion: r.state,
                    country: 'India',
                    lat: r.lat,
                    lng: r.lng,
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-sky-300 hover:bg-sky-50/40"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#0B1D39]">{r.name}</span>
                  <span className="font-mono-data text-xs font-bold text-[#0284C7]">
                    {r.liveCapacityBcm} BCM
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {r.river} River ({r.basin} Basin) • {r.state}
                </div>
                <div className="mt-1 text-[11px] text-slate-600">{r.purpose}</div>
              </button>
            ))}
          </div>
        </SurfaceCard>
      </div>

      {/* Optional Official OGD (data.gov.in) CWC Live Connector */}
      <SurfaceCard className="space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1D39]">
              <Globe className="h-4 w-4 text-sky-600" />
              Connect Official Open Government Data (data.gov.in / CWC API)
            </h3>
            <p className="text-xs text-slate-600">
              Fetch live CWC daily reservoir storage or rainfall JSON bulletins directly using your
              OGD India API key &amp; Resource ID.
            </p>
          </div>
        </div>

        <form onSubmit={handleOgdFetch} className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={ogdResourceId}
            onChange={(e) => setOgdResourceId(e.target.value)}
            placeholder="OGD Resource ID (UUID)..."
            className="w-64 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono-data outline-none focus:border-sky-400"
          />
          <div className="relative">
            <KeyRound className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="password"
              value={ogdApiKey}
              onChange={(e) => setOgdApiKey(e.target.value)}
              placeholder="data.gov.in API Key..."
              className="w-56 rounded-xl border border-slate-200 bg-white py-1.5 pr-3 pl-8 font-mono-data outline-none focus:border-sky-400"
            />
          </div>
          <button
            type="submit"
            disabled={ogdLoading}
            className="rounded-xl bg-[#0284C7] px-3.5 py-1.5 font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
          >
            {ogdLoading ? 'Querying OGD...' : 'Fetch Live OGD Records'}
          </button>
        </form>

        {ogdStatus && <p className="text-xs font-medium text-slate-700">{ogdStatus}</p>}

        {ogdRows.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-2">
            <pre className="max-h-64 overflow-auto font-mono-data text-[11px] text-slate-700">
              {JSON.stringify(ogdRows, null, 2)}
            </pre>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
};

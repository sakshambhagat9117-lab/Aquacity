import type { SimulationLevel } from '../types/water';

export interface GeocodedPlace {
  locationName: string;
  adminRegion: string;
  country: string;
  lat: number;
  lng: number;
  placeType?: string;
}

export interface NearbyVillage {
  name: string;
  type: string;
  lat: number;
  lng: number;
  distanceKm: number;
  source: 'osm_overpass' | 'curated_baseline';
}

export interface NearbyReservoirFeature {
  name: string;
  kind: 'reservoir' | 'dam';
  lat: number;
  lng: number;
  distanceKm: number;
  source: 'osm_overpass';
}

export interface LiveHydrologyData {
  locationName: string;
  adminRegion: string;
  country: string;
  lat: number;
  lng: number;
  temperatureC: number;
  humidityPct: number;
  precipitationMm: number;
  rainMm: number;
  windKmh: number;
  soilMoisturePct: number;
  evapotranspirationMm: number;
  riverDischargeM3s: number;
  riverDischargeMeanM3s: number;
  riverDischargeMaxM3s: number;
  dailyDischargeSeries: Array<{
    date: string;
    dischargeM3s: number;
    meanM3s: number;
    maxM3s: number;
  }>;
  weatherCode: number;
  conditionLabel: string;
  backgroundRegime: SimulationLevel;
  fetchedAt: string;
  source: string;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export function describeWmoCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog / Mist';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow / Hail';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 85 && code <= 86) return 'Heavy Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Fair Weather';
}

export function deriveRegimeFromHydrology(params: {
  temperatureC: number;
  humidityPct: number;
  precipitationMm: number;
  rainMm: number;
  weatherCode: number;
  soilMoisturePct?: number;
  riverDischargeM3s?: number;
  riverDischargeMeanM3s?: number;
}): SimulationLevel {
  const highRunoff =
    (params.riverDischargeM3s ?? 0) > 0 &&
    (params.riverDischargeMeanM3s ?? 0) > 0 &&
    (params.riverDischargeM3s ?? 0) >= Math.max(25, (params.riverDischargeMeanM3s ?? 0) * 1.8);

  const saturatedCatchment = (params.soilMoisturePct ?? 25) >= 42;

  const isRainOrFlood =
    params.rainMm > 0.1 ||
    params.precipitationMm > 0.1 ||
    (params.weatherCode >= 51 && params.weatherCode <= 67) ||
    (params.weatherCode >= 80 && params.weatherCode <= 82) ||
    params.weatherCode >= 95 ||
    highRunoff ||
    saturatedCatchment;

  if (isRainOrFlood) return 'high';

  const lowRiverInflow =
    (params.riverDischargeMeanM3s ?? 0) > 1 &&
    (params.riverDischargeM3s ?? 0) < (params.riverDischargeMeanM3s ?? 0) * 0.45;
  const depletedSoil = (params.soilMoisturePct ?? 25) <= 16;

  if (params.temperatureC >= 35 || params.humidityPct <= 28 || lowRiverInflow || depletedSoil) {
    return 'low';
  }
  return 'moderate';
}

/**
 * Searches ALL Indian cities, towns, and villages using OpenStreetMap Nominatim
 * first (covers small Indian towns/villages like Butibori, Gumgaon, Hingna),
 * with Open-Meteo Geocoding fallback.
 */
export async function searchIndiaPlaces(query: string): Promise<GeocodedPlace[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      trimmed
    )}&countrycodes=in&format=jsonv2&addressdetails=1&limit=8`;
    const res = await fetch(nomUrl, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const rows = (await res.json()) as Array<{
        name?: string;
        display_name: string;
        lat: string;
        lon: string;
        type?: string;
        addresstype?: string;
        address?: {
          village?: string;
          town?: string;
          city?: string;
          suburb?: string;
          state_district?: string;
          state?: string;
          country?: string;
        };
      }>;
      if (Array.isArray(rows) && rows.length > 0) {
        return rows.map((r) => {
          const shortName =
            r.name ||
            r.address?.village ||
            r.address?.town ||
            r.address?.city ||
            r.address?.suburb ||
            r.display_name.split(',')[0].trim();
          const admin =
            r.address?.state || r.address?.state_district || 'India';
          return {
            locationName: shortName,
            adminRegion: admin,
            country: r.address?.country || 'India',
            lat: Number(r.lat),
            lng: Number(r.lon),
            placeType: r.addresstype || r.type || 'place',
          };
        });
      }
    }
  } catch {
    // Fallback to Open-Meteo geocoding below
  }

  try {
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      trimmed
    )}&count=6&language=en&format=json`;
    const res = await fetch(omUrl);
    if (res.ok) {
      const data = (await res.json()) as {
        results?: Array<{
          name: string;
          admin1?: string;
          country?: string;
          latitude: number;
          longitude: number;
        }>;
      };
      if (data.results?.length) {
        return data.results.map((hit) => ({
          locationName: hit.name,
          adminRegion: hit.admin1 ?? '',
          country: hit.country ?? 'India',
          lat: hit.latitude,
          lng: hit.longitude,
          placeType: 'city',
        }));
      }
    }
  } catch {
    // Handled by caller fallback
  }

  return [];
}

/**
 * Queries OpenStreetMap Overpass API for real villages, hamlets, and towns
 * within radiusKm of any Indian city or village coordinate.
 */
export async function fetchNearbyVillagesLive(
  lat: number,
  lng: number,
  radiusMeters = 20000
): Promise<NearbyVillage[]> {
  const query = `[out:json][timeout:10];node["place"~"village|hamlet|town|suburb"](around:${radiusMeters},${lat},${lng});out 24;`;
  const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Overpass API returned ${res.status}`);
  const data = (await res.json()) as {
    elements?: Array<{
      lat: number;
      lon: number;
      tags?: { name?: string; 'name:en'?: string; place?: string };
    }>;
  };
  const seen = new Set<string>();
  const list: NearbyVillage[] = [];
  for (const el of data.elements || []) {
    const rawName = el.tags?.['name:en'] || el.tags?.name;
    if (!rawName) continue;
    const key = rawName.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({
      name: rawName,
      type: el.tags?.place || 'village',
      lat: el.lat,
      lng: el.lon,
      distanceKm: haversineKm(lat, lng, el.lat, el.lon),
      source: 'osm_overpass',
    });
  }
  return list.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 18);
}

/**
 * Queries OpenStreetMap Overpass API for real nearby dams and reservoirs
 * around any searched city/village.
 */
export async function fetchNearbyReservoirsLive(
  lat: number,
  lng: number,
  radiusMeters = 40000
): Promise<NearbyReservoirFeature[]> {
  const query = `[out:json][timeout:10];(node["waterway"="dam"](around:${radiusMeters},${lat},${lng});way["water"="reservoir"](around:${radiusMeters},${lat},${lng}););out center 14;`;
  const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Overpass reservoirs error ${res.status}`);
  const data = (await res.json()) as {
    elements?: Array<{
      lat?: number;
      lon?: number;
      center?: { lat: number; lon: number };
      tags?: { name?: string; 'name:en'?: string; waterway?: string; water?: string };
    }>;
  };
  const seen = new Set<string>();
  const out: NearbyReservoirFeature[] = [];
  for (const el of data.elements || []) {
    const name = el.tags?.['name:en'] || el.tags?.name;
    const rLat = el.lat ?? el.center?.lat;
    const rLng = el.lon ?? el.center?.lon;
    if (!name || rLat == null || rLng == null) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      name,
      kind: el.tags?.waterway === 'dam' ? 'dam' : 'reservoir',
      lat: rLat,
      lng: rLng,
      distanceKm: haversineKm(lat, lng, rLat, rLng),
      source: 'osm_overpass',
    });
  }
  return out.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 10);
}

/**
 * Fetches live Open-Meteo meteorology + soil moisture + evapotranspiration +
 * GloFAS real-time river discharge for any coordinates in India.
 */
export async function fetchRealtimeHydrology(place: GeocodedPlace): Promise<LiveHydrologyData> {
  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lng}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m` +
    `&hourly=soil_moisture_0_to_1cm,et0_fao_evapotranspiration&forecast_days=1&timezone=auto`;

  const floodUrl =
    `https://flood-api.open-meteo.com/v1/flood?latitude=${place.lat}&longitude=${place.lng}` +
    `&daily=river_discharge,river_discharge_mean,river_discharge_max&forecast_days=7`;

  const [weatherRes, floodRes] = await Promise.all([
    fetch(weatherUrl),
    fetch(floodUrl).catch(() => null),
  ]);

  if (!weatherRes.ok) {
    throw new Error(`Open-Meteo weather request failed (${weatherRes.status})`);
  }

  const weatherJson = (await weatherRes.json()) as {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      precipitation?: number;
      rain?: number;
      weather_code?: number;
      wind_speed_10m?: number;
    };
    hourly?: {
      soil_moisture_0_to_1cm?: number[];
      et0_fao_evapotranspiration?: number[];
    };
  };

  const cur = weatherJson.current || {};
  const temperatureC = Number((cur.temperature_2m ?? 28).toFixed(1));
  const humidityPct = Math.round(cur.relative_humidity_2m ?? 50);
  const precipitationMm = Number((cur.precipitation ?? 0).toFixed(2));
  const rainMm = Number((cur.rain ?? 0).toFixed(2));
  const weatherCode = Number(cur.weather_code ?? 0);
  const windKmh = Number((cur.wind_speed_10m ?? 0).toFixed(1));

  const hourIdx = Math.min(new Date().getHours(), (weatherJson.hourly?.soil_moisture_0_to_1cm?.length ?? 1) - 1);
  const rawSoil = weatherJson.hourly?.soil_moisture_0_to_1cm?.[hourIdx] ?? 0.22;
  const soilMoisturePct = Number((rawSoil * 100).toFixed(1));
  const evapotranspirationMm = Number(
    (weatherJson.hourly?.et0_fao_evapotranspiration?.[hourIdx] ?? 0.15).toFixed(2)
  );

  let riverDischargeM3s = 0;
  let riverDischargeMeanM3s = 0;
  let riverDischargeMaxM3s = 0;
  const dailyDischargeSeries: LiveHydrologyData['dailyDischargeSeries'] = [];

  if (floodRes && floodRes.ok) {
    const floodJson = (await floodRes.json()) as {
      daily?: {
        time?: string[];
        river_discharge?: Array<number | null>;
        river_discharge_mean?: Array<number | null>;
        river_discharge_max?: Array<number | null>;
      };
    };
    const d = floodJson.daily;
    if (d?.time?.length) {
      riverDischargeM3s = Number((d.river_discharge?.[0] ?? 0).toFixed(2));
      riverDischargeMeanM3s = Number((d.river_discharge_mean?.[0] ?? 0).toFixed(2));
      riverDischargeMaxM3s = Number((d.river_discharge_max?.[0] ?? 0).toFixed(2));
      d.time.forEach((date, i) => {
        dailyDischargeSeries.push({
          date,
          dischargeM3s: Number((d.river_discharge?.[i] ?? 0).toFixed(2)),
          meanM3s: Number((d.river_discharge_mean?.[i] ?? 0).toFixed(2)),
          maxM3s: Number((d.river_discharge_max?.[i] ?? 0).toFixed(2)),
        });
      });
    }
  }

  return {
    locationName: place.locationName,
    adminRegion: place.adminRegion,
    country: place.country,
    lat: place.lat,
    lng: place.lng,
    temperatureC,
    humidityPct,
    precipitationMm,
    rainMm,
    windKmh,
    soilMoisturePct,
    evapotranspirationMm,
    riverDischargeM3s,
    riverDischargeMeanM3s,
    riverDischargeMaxM3s,
    dailyDischargeSeries,
    weatherCode,
    conditionLabel: describeWmoCode(weatherCode),
    backgroundRegime: deriveRegimeFromHydrology({
      temperatureC,
      humidityPct,
      precipitationMm,
      rainMm,
      weatherCode,
      soilMoisturePct,
      riverDischargeM3s,
      riverDischargeMeanM3s,
    }),
    fetchedAt: new Date().toISOString(),
    source: 'Open-Meteo Weather + GloFAS River Discharge',
  };
}

export interface NwdpDatasetSummary {
  id: string;
  title: string;
  organization: string;
  formats: string[];
  csvUrl: string | null;
  portalUrl: string;
}

/**
 * Queries NWDP CKAN API via the local `/nwdp-api` proxy (when running on Vite / local Node server)
 * to retrieve official CWC / State Water Dept reservoir storage, discharge, and water quality datasets.
 */
export async function fetchNwdpDatasets(query: string, rows = 8): Promise<NwdpDatasetSummary[]> {
  const endpoint = `/nwdp-api/api/3/action/package_search?q=${encodeURIComponent(query)}&rows=${rows}`;
  const res = await fetch(endpoint, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`NWDP catalog returned ${res.status}`);
  const payload = (await res.json()) as {
    success?: boolean;
    result?: {
      results?: Array<{
        name: string;
        title: string;
        organization?: { title?: string };
        resources?: Array<{ format?: string; url?: string }>;
      }>;
    };
  };
  const items = payload.result?.results ?? [];
  return items.map((item) => {
    const csvRes = item.resources?.find(
      (r) => (r.format || '').toUpperCase() === 'CSV' && r.url
    );
    return {
      id: item.name,
      title: item.title,
      organization: item.organization?.title || 'NWIC / Ministry of Jal Shakti',
      formats: Array.from(
        new Set((item.resources || []).map((r) => (r.format || '').toUpperCase()).filter(Boolean))
      ),
      csvUrl: csvRes?.url ? csvRes.url.replace(/^https:\/\/nwdp\.nwic\.gov\.in/, '/nwdp-api') : null,
      portalUrl: `https://nwdp.nwic.gov.in/dataset/${item.name}`,
    };
  });
}

export interface NwdpCsvLatestReading {
  station: string;
  state: string;
  district: string;
  basin: string;
  timestamp: string;
  valueLabel: string;
}

/**
 * Reads the latest observation row from an NWDP CSV telemetry resource via `/nwdp-api`.
 */
export async function fetchNwdpCsvLatestRow(proxiedCsvUrl: string): Promise<NwdpCsvLatestReading | null> {
  const res = await fetch(proxiedCsvUrl);
  if (!res.ok) return null;
  const text = await res.text();
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return null;
  const headers = lines[0].replace(/^\uFEFF/, '').split(',').map((h) => h.trim());
  const lastRow = lines[lines.length - 1].split(',').map((v) => v.trim());
  if (lastRow.length < 3) return null;
  const getCol = (names: string[]) => {
    const idx = headers.findIndex((h) => names.some((n) => h.toLowerCase().includes(n.toLowerCase())));
    return idx >= 0 ? lastRow[idx] || '' : '';
  };
  return {
    station: getCol(['Station']),
    state: getCol(['State']),
    district: getCol(['District']),
    basin: getCol(['Basin']),
    timestamp: getCol(['Data Acquisition Time', 'Time', 'Date']),
    valueLabel: lastRow[lastRow.length - 1] ? `${lastRow[lastRow.length - 1]} (${headers[headers.length - 1]})` : 'Recorded',
  };
}

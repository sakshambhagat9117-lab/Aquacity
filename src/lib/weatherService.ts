import type { SimulationLevel } from '../types/water';

export interface LiveWeatherData {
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
  weatherCode: number;
  conditionLabel: string;
  backgroundRegime: SimulationLevel; // derived automatically: 'high' (flooded), 'moderate' (greenery), 'low' (disaster)
  fetchedAt: string;
  source: 'open-meteo-live' | 'fallback';
}

export function describeWmoCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code === 45 || code === 48) return 'Fog / Mist';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow / Hail';
  if (code >= 80 && code <= 82) return 'Heavy Rain Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Moderate Weather';
}

/**
 * Derive atmospheric background & water-stress regime automatically
 * from real-time meteorological telemetry (no manual user toggle).
 */
export function deriveRegimeFromWeather(params: {
  weatherCode: number;
  precipitationMm: number;
  rainMm: number;
  temperatureC: number;
  humidityPct: number;
}): SimulationLevel {
  const { weatherCode, precipitationMm, rainMm, temperatureC, humidityPct } = params;
  const isRainyCode =
    (weatherCode >= 51 && weatherCode <= 67) ||
    (weatherCode >= 80 && weatherCode <= 82) ||
    weatherCode >= 95;

  if (rainMm > 0.1 || precipitationMm > 0.1 || isRainyCode) {
    return 'high'; // Flooded / Rain animation
  }
  if (temperatureC >= 36 || humidityPct <= 26) {
    return 'low'; // Heatwave / Drought disaster animation
  }
  return 'moderate'; // Balanced greenery animation
}

export async function geocodeLocation(query: string): Promise<{
  name: string;
  adminRegion: string;
  country: string;
  lat: number;
  lng: number;
}> {
  const trimmed = query.trim();
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed
  )}&count=5&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Geocoding failed (${res.status})`);
  const data = (await res.json()) as {
    results?: Array<{
      name: string;
      admin1?: string;
      country?: string;
      country_code?: string;
      latitude: number;
      longitude: number;
    }>;
  };
  const results = data.results ?? [];
  if (results.length === 0) {
    throw new Error(`No location found for "${trimmed}".`);
  }
  // Prefer Indian cities when matching India-relevant searches
  const preferred =
    results.find((r) => r.country_code === 'IN') ?? results[0];
  return {
    name: preferred.name,
    adminRegion: preferred.admin1 ?? '',
    country: preferred.country ?? 'India',
    lat: preferred.latitude,
    lng: preferred.longitude,
  };
}

export async function fetchRealtimeWeather(params: {
  locationName: string;
  adminRegion?: string;
  country?: string;
  lat: number;
  lng: number;
}): Promise<LiveWeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${params.lat}&longitude=${params.lng}&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Weather API error (${res.status})`);
  }
  const json = (await res.json()) as {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      precipitation?: number;
      rain?: number;
      weather_code?: number;
      wind_speed_10m?: number;
    };
  };

  const c = json.current ?? {};
  const temperatureC = Number((c.temperature_2m ?? 28).toFixed(1));
  const humidityPct = Math.round(c.relative_humidity_2m ?? 52);
  const precipitationMm = Number((c.precipitation ?? 0).toFixed(2));
  const rainMm = Number((c.rain ?? 0).toFixed(2));
  const windKmh = Number((c.wind_speed_10m ?? 9).toFixed(1));
  const weatherCode = c.weather_code ?? 0;

  return {
    locationName: params.locationName,
    adminRegion: params.adminRegion ?? '',
    country: params.country ?? 'India',
    lat: params.lat,
    lng: params.lng,
    temperatureC,
    humidityPct,
    precipitationMm,
    rainMm,
    windKmh,
    weatherCode,
    conditionLabel: describeWmoCode(weatherCode),
    backgroundRegime: deriveRegimeFromWeather({
      weatherCode,
      precipitationMm,
      rainMm,
      temperatureC,
      humidityPct,
    }),
    fetchedAt: new Date().toISOString(),
    source: 'open-meteo-live',
  };
}

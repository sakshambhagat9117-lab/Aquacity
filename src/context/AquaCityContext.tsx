import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildHourlySeries,
  createInitialAquaCityState,
} from '../data/demoData';
import { INDIA_WATER_HOTSPOTS } from '../data/indiaGeo3d';
import {
  getLanguageMeta,
  translate,
  type IndianLanguageCode,
  type IndianLanguageMeta,
  type TranslationKey,
} from '../i18n/indiaLanguages';
import { computeSmartAllocations } from '../lib/allocationEngine';
import { evaluateAnomalies } from '../lib/anomalyEngine';
import { computeCityForecast } from '../lib/forecastEngine';
import { SimulatedDemoTelemetryAdapter } from '../lib/iotAdapter';
import {
  fetchNearbyReservoirsLive,
  fetchNearbyVillagesLive,
  fetchRealtimeHydrology,
  haversineKm,
  searchIndiaPlaces,
  type LiveHydrologyData,
  type NearbyReservoirFeature,
  type NearbyVillage,
} from '../lib/realIndiaWaterService';
import type {
  AlertThresholds,
  AllocationRecommendation,
  AnomalyDiagnostic,
  AquaCityState,
  FlowSensor,
  ForecastSettings,
  Zone,
  ZoneStatus,
} from '../types/water';

const STORAGE_KEY = 'aquacity_ai_state_v2';

interface DashboardKPIs {
  totalSuppliedLiters: number;
  totalDemandLiters: number;
  totalReservoirAvailableLiters: number;
  totalReservoirCapacityLiters: number;
  reservoirRemainingPct: number;
  distributionEfficiencyPct: number;
  monitoredZonesCount: number;
  abnormalFlowAlertsCount: number;
  activeUnacknowledgedAlerts: number;
}

interface AquaCityContextValue {
  state: AquaCityState;
  kpis: DashboardKPIs;
  allocations: AllocationRecommendation[];
  anomalies: AnomalyDiagnostic[];
  forecast: ReturnType<typeof computeCityForecast>;
  liveWeather: LiveHydrologyData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  nearbyVillages: NearbyVillage[];
  nearbyReservoirs: NearbyReservoirFeature[];
  villagesLoading: boolean;
  language: IndianLanguageCode;
  languageMeta: IndianLanguageMeta;
  setLanguage: (code: IndianLanguageCode) => void;
  t: (key: TranslationKey) => string;
  searchAndSetWeatherLocation: (query: string) => Promise<void>;
  selectWeatherCoords: (params: {
    locationName: string;
    adminRegion?: string;
    country?: string;
    lat: number;
    lng: number;
  }) => Promise<void>;
  refreshLiveWeather: () => Promise<void>;
  resetAllDemoData: () => void;
  toggleLiveTelemetry: () => void;
  updateZonePriority: (zoneId: string, priorityWeight: number) => void;
  updateZoneBaseDemand: (zoneId: string, baseDemandLiters: number) => void;
  setManualZoneAllocation: (zoneId: string, liters: number | null) => void;
  clearAllManualAllocations: () => void;
  acknowledgeAlert: (alertId: string) => void;
  acknowledgeAllAlerts: () => void;
  updateForecastSettings: (patch: Partial<ForecastSettings>) => void;
  updateThresholds: (patch: Partial<AlertThresholds>) => void;
  toggleSensorStatus: (sensorId: string) => void;
  addSimulatedSensor: (sensor: Omit<FlowSensor, 'id' | 'lastUpdated'>) => void;
}

const AquaCityContext = createContext<AquaCityContextValue | null>(null);

function deriveZoneStatus(zone: Zone, activeCriticalSensor: boolean): ZoneStatus {
  if (activeCriticalSensor) return 'critical';
  const ratio = zone.currentDemandLiters > 0 ? zone.currentSupplyLiters / zone.currentDemandLiters : 1;
  if (ratio < 0.78) return 'critical';
  if (ratio < 0.92) return 'low';
  if (ratio >= 0.985) return 'healthy';
  return 'normal';
}

function loadInitialState(): AquaCityState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAquaCityState();
    const parsed = JSON.parse(raw) as AquaCityState;
    if (
      !parsed ||
      !Array.isArray(parsed.zones) ||
      !Array.isArray(parsed.sensors) ||
      !Array.isArray(parsed.reservoirs) ||
      !Array.isArray(parsed.pipelines) ||
      !parsed.thresholds ||
      !parsed.forecastSettings
    ) {
      return createInitialAquaCityState();
    }
    return {
      ...parsed,
      simulationLevel:
        parsed.simulationLevel ?? (parsed.simulationActive ? 'low' : 'moderate'),
    };
  } catch {
    return createInitialAquaCityState();
  }
}

export const AquaCityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AquaCityState>(loadInitialState);
  const [liveWeather, setLiveWeather] = useState<LiveHydrologyData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [nearbyVillages, setNearbyVillages] = useState<NearbyVillage[]>([]);
  const [nearbyReservoirs, setNearbyReservoirs] = useState<NearbyReservoirFeature[]>([]);
  const [villagesLoading, setVillagesLoading] = useState<boolean>(false);
  const [language, setLanguageState] = useState<IndianLanguageCode>(() => {
    const saved = localStorage.getItem('aquacity_language');
    return (saved as IndianLanguageCode) || 'en';
  });

  const setLanguage = useCallback((code: IndianLanguageCode) => {
    setLanguageState(code);
    try {
      localStorage.setItem('aquacity_language', code);
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback((key: TranslationKey) => translate(language, key), [language]);
  const languageMeta = useMemo(() => getLanguageMeta(language), [language]);

  const applyWeatherToState = useCallback((weather: LiveHydrologyData) => {
    setLiveWeather(weather);
    setWeatherError(null);
    setState((prev) => {
      const nextLevel = weather.backgroundRegime;
      const isDryStress = nextLevel === 'low';
      const nextSeason =
        nextLevel === 'high' ? 'monsoon' : weather.temperatureC >= 30 ? 'summer' : 'winter';
      return {
        ...prev,
        simulationActive: isDryStress,
        simulationLevel: nextLevel,
        hourlySeries: buildHourlySeries(isDryStress),
        forecastSettings: {
          ...prev.forecastSettings,
          season: nextSeason,
          ambientTempC: Math.min(45, Math.max(20, Math.round(weather.temperatureC))),
        },
      };
    });
  }, []);

  const loadBaselineVillages = useCallback((lat: number, lng: number): NearbyVillage[] => {
    let bestSpot = INDIA_WATER_HOTSPOTS[0];
    let bestDist = Infinity;
    for (const spot of INDIA_WATER_HOTSPOTS) {
      const d = haversineKm(lat, lng, spot.lat, spot.lng);
      if (d < bestDist) {
        bestDist = d;
        bestSpot = spot;
      }
    }
    return bestSpot.villages.map((v) => ({
      name: v.name,
      type: 'village',
      lat: v.lat,
      lng: v.lng,
      distanceKm: haversineKm(lat, lng, v.lat, v.lng),
      source: 'curated_baseline',
    }));
  }, []);

  const selectWeatherCoords = useCallback(
    async (params: {
      locationName: string;
      adminRegion?: string;
      country?: string;
      lat: number;
      lng: number;
    }) => {
      setWeatherLoading(true);
      setWeatherError(null);
      setVillagesLoading(true);
      setNearbyVillages(loadBaselineVillages(params.lat, params.lng));

      const hydrologyPromise = fetchRealtimeHydrology({
        locationName: params.locationName,
        adminRegion: params.adminRegion ?? '',
        country: params.country ?? 'India',
        lat: params.lat,
        lng: params.lng,
      });

      const villagesPromise = fetchNearbyVillagesLive(params.lat, params.lng).catch(() => null);
      const reservoirsPromise = fetchNearbyReservoirsLive(params.lat, params.lng).catch(() => null);

      try {
        const w = await hydrologyPromise;
        try {
          localStorage.setItem(
            'aquacity_weather_location',
            JSON.stringify({
              locationName: w.locationName,
              adminRegion: w.adminRegion,
              country: w.country,
              lat: w.lat,
              lng: w.lng,
            })
          );
        } catch {
          // ignore
        }
        applyWeatherToState(w);
      } catch (err) {
        setWeatherError(err instanceof Error ? err.message : 'Unable to fetch live hydrology.');
      } finally {
        setWeatherLoading(false);
      }

      const [liveVils, liveRes] = await Promise.all([villagesPromise, reservoirsPromise]);
      if (liveVils && liveVils.length > 0) {
        setNearbyVillages(liveVils);
      }
      if (liveRes) {
        setNearbyReservoirs(liveRes);
      }
      setVillagesLoading(false);
    },
    [applyWeatherToState, loadBaselineVillages]
  );

  const searchAndSetWeatherLocation = useCallback(
    async (query: string) => {
      if (!query.trim()) return;
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const hits = await searchIndiaPlaces(query);
        if (hits.length > 0) {
          await selectWeatherCoords(hits[0]);
          return;
        }
        const localHit = INDIA_WATER_HOTSPOTS.find(
          (h) =>
            h.name.toLowerCase().includes(query.toLowerCase()) ||
            h.villages.some((v) => v.name.toLowerCase().includes(query.toLowerCase()))
        );
        if (localHit) {
          await selectWeatherCoords({
            locationName: localHit.name.split('(')[0].trim(),
            adminRegion: localHit.state,
            country: 'India',
            lat: localHit.lat,
            lng: localHit.lng,
          });
          return;
        }
        throw new Error(`No city or village found matching "${query}".`);
      } catch (err) {
        setWeatherError(err instanceof Error ? err.message : 'Location lookup failed.');
        setWeatherLoading(false);
      }
    },
    [selectWeatherCoords]
  );

  const refreshLiveWeather = useCallback(async () => {
    const target = liveWeather
      ? {
          locationName: liveWeather.locationName,
          adminRegion: liveWeather.adminRegion,
          country: liveWeather.country,
          lat: liveWeather.lat,
          lng: liveWeather.lng,
        }
      : {
          locationName: 'Butibori',
          adminRegion: 'Maharashtra',
          country: 'India',
          lat: 20.922,
          lng: 78.997,
        };
    await selectWeatherCoords(target);
  }, [liveWeather, selectWeatherCoords]);

  // Fetch live real-time weather on mount and every 5 minutes
  useEffect(() => {
    let initialTarget = {
      locationName: 'Butibori',
      adminRegion: 'Maharashtra',
      country: 'India',
      lat: 20.922,
      lng: 78.997,
    };
    try {
      const saved = localStorage.getItem('aquacity_weather_location');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
          initialTarget = parsed;
        }
      }
    } catch {
      // ignore
    }
    void selectWeatherCoords(initialTarget);
    const id = window.setInterval(() => {
      void selectWeatherCoords(initialTarget);
    }, 5 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [selectWeatherCoords]);

  // Persist demo state to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in private mode
    }
  }, [state]);

  // Live simulated IoT telemetry tick (every 3 seconds when enabled)
  useEffect(() => {
    if (!state.liveTelemetryRunning) return;
    const timer = window.setInterval(() => {
      setState((prev) => {
        const nextTick = prev.tickCount + 1;
        const readings = SimulatedDemoTelemetryAdapter.sampleTick(prev.sensors, {
          simulationActive: prev.simulationActive,
          simulationLevel: prev.simulationLevel,
          tickIndex: nextTick,
        });
        const readingById = new Map(readings.map((r) => [r.sensorId, r]));

        const updatedSensors = prev.sensors.map((s) => {
          const r = readingById.get(s.sensorId);
          if (!r) return s;
          return {
            ...s,
            flowRateLpm: r.flowRateLpm,
            pressureBar: r.pressureBar,
            totalSuppliedLiters: s.totalSuppliedLiters + r.totalizerDeltaLiters,
            accountedConsumerLiters: s.accountedConsumerLiters + r.accountedDeltaLiters,
            connectionStatus: r.connectionStatus,
            lastUpdated: r.timestamp,
          };
        });

        // Subtle live reservoir inflow/outflow drift
        const updatedReservoirs = prev.reservoirs.map((res, idx) => {
          const wave = Math.round(Math.sin((nextTick + idx) * 0.5) * 28);
          const inflow = Math.max(400, res.inflowLpm + wave);
          const outflow = Math.max(400, res.outflowLpm - Math.round(wave * 0.6));
          const netDelta = Math.round((inflow - outflow) * 0.2);
          const nextLevel = Math.min(
            res.totalCapacityLiters,
            Math.max(Math.round(res.totalCapacityLiters * 0.12), res.currentLevelLiters + netDelta)
          );
          return {
            ...res,
            inflowLpm: inflow,
            outflowLpm: outflow,
            currentLevelLiters: nextLevel,
          };
        });

        // Keep zone pressure and slight live flow fluctuation synchronized
        const updatedZones = prev.zones.map((z) => {
          const zoneSensors = updatedSensors.filter(
            (s) => s.zoneId === z.id && s.connectionStatus !== 'disconnected'
          );
          const avgPres =
            zoneSensors.length > 0
              ? Number(
                  (
                    zoneSensors.reduce((acc, s) => acc + s.pressureBar, 0) / zoneSensors.length
                  ).toFixed(2)
                )
              : z.pressureBar;
          return {
            ...z,
            pressureBar: avgPres,
          };
        });

        const updatedPipelines = prev.pipelines.map((p) => {
          const pipeSensors = updatedSensors.filter(
            (s) => s.pipelineId === p.id && s.connectionStatus !== 'disconnected'
          );
          if (pipeSensors.length === 0) return p;
          const avgPres = Number(
            (pipeSensors.reduce((a, s) => a + s.pressureBar, 0) / pipeSensors.length).toFixed(2)
          );
          const leadFlow = pipeSensors[0].flowRateLpm;
          const status: 'normal' | 'low' | 'critical' =
            prev.simulationActive && p.id === 'PIPE-03'
              ? 'critical'
              : avgPres < 2.85
              ? 'low'
              : 'normal';
          return {
            ...p,
            flowLpm: Math.round(leadFlow),
            pressureBar: avgPres,
            status,
          };
        });

        return {
          ...prev,
          tickCount: nextTick,
          lastTickAt: new Date().toISOString(),
          sensors: updatedSensors,
          reservoirs: updatedReservoirs,
          zones: updatedZones,
          pipelines: updatedPipelines,
        };
      });
    }, 3000);

    return () => window.clearInterval(timer);
  }, [state.liveTelemetryRunning]);

  const resetAllDemoData = useCallback(() => {
    const fresh = createInitialAquaCityState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  const toggleLiveTelemetry = useCallback(() => {
    setState((prev) => ({ ...prev, liveTelemetryRunning: !prev.liveTelemetryRunning }));
  }, []);

  const updateZonePriority = useCallback((zoneId: string, priorityWeight: number) => {
    setState((prev) => ({
      ...prev,
      zones: prev.zones.map((z) =>
        z.id === zoneId ? { ...z, priorityWeight: Math.min(100, Math.max(10, priorityWeight)) } : z
      ),
    }));
  }, []);

  const updateZoneBaseDemand = useCallback((zoneId: string, baseDemandLiters: number) => {
    setState((prev) => ({
      ...prev,
      zones: prev.zones.map((z) => {
        if (z.id !== zoneId) return z;
        const safeDemand = Math.max(200000, baseDemandLiters);
        const currentDemand =
          prev.simulationActive && z.id === 'SEC-GUMGAON' ? Math.round(safeDemand * 1.32) : safeDemand;
        return {
          ...z,
          baseDemandLiters: safeDemand,
          currentDemandLiters: currentDemand,
          status: deriveZoneStatus(
            { ...z, currentDemandLiters: currentDemand },
            prev.simulationActive && z.id === 'SEC-GUMGAON'
          ),
        };
      }),
    }));
  }, []);

  const setManualZoneAllocation = useCallback((zoneId: string, liters: number | null) => {
    setState((prev) => ({
      ...prev,
      zones: prev.zones.map((z) =>
        z.id === zoneId ? { ...z, manualAllocationLiters: liters } : z
      ),
    }));
  }, []);

  const clearAllManualAllocations = useCallback(() => {
    setState((prev) => ({
      ...prev,
      zones: prev.zones.map((z) => ({ ...z, manualAllocationLiters: null })),
    }));
  }, []);

  const acknowledgeAlert = useCallback((alertId: string) => {
    setState((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)),
    }));
  }, []);

  const acknowledgeAllAlerts = useCallback(() => {
    setState((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) => ({ ...a, acknowledged: true })),
    }));
  }, []);

  const updateForecastSettings = useCallback((patch: Partial<ForecastSettings>) => {
    setState((prev) => ({
      ...prev,
      forecastSettings: { ...prev.forecastSettings, ...patch },
    }));
  }, []);

  const updateThresholds = useCallback((patch: Partial<AlertThresholds>) => {
    setState((prev) => ({
      ...prev,
      thresholds: { ...prev.thresholds, ...patch },
    }));
  }, []);

  const toggleSensorStatus = useCallback((sensorId: string) => {
    setState((prev) => ({
      ...prev,
      sensors: prev.sensors.map((s) => {
        if (s.sensorId !== sensorId) return s;
        const nextStatus = s.connectionStatus === 'disconnected' ? 'online' : 'disconnected';
        return {
          ...s,
          connectionStatus: nextStatus,
          flowRateLpm: nextStatus === 'online' ? s.baselineFlowLpm : 0,
          pressureBar: nextStatus === 'online' ? s.baselinePressureBar : 0,
          lastUpdated: new Date().toISOString(),
        };
      }),
    }));
  }, []);

  const addSimulatedSensor = useCallback(
    (sensor: Omit<FlowSensor, 'id' | 'lastUpdated'>) => {
      setState((prev) => ({
        ...prev,
        sensors: [
          ...prev.sensors,
          {
            ...sensor,
            id: `S-${Date.now()}`,
            lastUpdated: new Date().toISOString(),
          },
        ],
      }));
    },
    []
  );

  // Derived synchronized calculations from the common dataset
  const anomalies = useMemo(
    () =>
      evaluateAnomalies(
        state.sensors,
        state.zones,
        state.reservoirs,
        state.thresholds,
        state.simulationActive
      ),
    [state.sensors, state.zones, state.reservoirs, state.thresholds, state.simulationActive]
  );

  const allocations = useMemo(() => {
    const totalAvailableSupply = state.zones.reduce((acc, z) => acc + z.currentSupplyLiters, 0);
    return computeSmartAllocations(state.zones, totalAvailableSupply);
  }, [state.zones]);

  const forecast = useMemo(
    () =>
      computeCityForecast(
        state.historicalDays,
        state.zones,
        state.reservoirs,
        state.forecastSettings,
        state.simulationActive
      ),
    [
      state.historicalDays,
      state.zones,
      state.reservoirs,
      state.forecastSettings,
      state.simulationActive,
    ]
  );

  const kpis: DashboardKPIs = useMemo(() => {
    const totalSuppliedLiters = state.zones.reduce((acc, z) => acc + z.currentSupplyLiters, 0);
    const totalDemandLiters = state.zones.reduce((acc, z) => acc + z.currentDemandLiters, 0);
    const totalReservoirAvailableLiters = state.reservoirs.reduce(
      (acc, r) => acc + r.currentLevelLiters,
      0
    );
    const totalReservoirCapacityLiters = state.reservoirs.reduce(
      (acc, r) => acc + r.totalCapacityLiters,
      0
    );
    const reservoirRemainingPct =
      totalReservoirCapacityLiters > 0
        ? (totalReservoirAvailableLiters / totalReservoirCapacityLiters) * 100
        : 0;

    // Distribution efficiency = 100 - weighted average non-revenue water loss
    const avgLoss =
      state.zones.reduce((acc, z) => acc + z.distributionLossPct * z.currentSupplyLiters, 0) /
      Math.max(1, totalSuppliedLiters);
    const distributionEfficiencyPct = Math.max(0, 100 - avgLoss);

    const activeUnacknowledgedAlerts = state.alerts.filter((a) => !a.acknowledged).length;
    const abnormalFlowAlertsCount = Math.max(
      anomalies.filter((a) => a.severity === 'critical' || a.severity === 'warning').length,
      state.alerts.filter((a) => !a.acknowledged && a.severity !== 'info').length
    );

    return {
      totalSuppliedLiters,
      totalDemandLiters,
      totalReservoirAvailableLiters,
      totalReservoirCapacityLiters,
      reservoirRemainingPct,
      distributionEfficiencyPct,
      monitoredZonesCount: state.zones.length,
      abnormalFlowAlertsCount,
      activeUnacknowledgedAlerts,
    };
  }, [state.zones, state.reservoirs, state.alerts, anomalies]);

  const value: AquaCityContextValue = {
    state,
    kpis,
    allocations,
    anomalies,
    forecast,
    liveWeather,
    weatherLoading,
    weatherError,
    nearbyVillages,
    nearbyReservoirs,
    villagesLoading,
    language,
    languageMeta,
    setLanguage,
    t,
    searchAndSetWeatherLocation,
    selectWeatherCoords,
    refreshLiveWeather,
    resetAllDemoData,
    toggleLiveTelemetry,
    updateZonePriority,
    updateZoneBaseDemand,
    setManualZoneAllocation,
    clearAllManualAllocations,
    acknowledgeAlert,
    acknowledgeAllAlerts,
    updateForecastSettings,
    updateThresholds,
    toggleSensorStatus,
    addSimulatedSensor,
  };

  return <AquaCityContext.Provider value={value}>{children}</AquaCityContext.Provider>;
};

export function useAquaCity(): AquaCityContextValue {
  const ctx = useContext(AquaCityContext);
  if (!ctx) throw new Error('useAquaCity must be used inside AquaCityProvider');
  return ctx;
}

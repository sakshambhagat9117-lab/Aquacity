import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildHourlySeries,
  createInitialAquaCityState,
  DEMO_RESERVOIRS,
  DEMO_SENSORS,
  DEMO_ZONES,
} from '../data/demoData';
import { computeSmartAllocations } from '../lib/allocationEngine';
import { buildShortageSimulationAlerts, evaluateAnomalies } from '../lib/anomalyEngine';
import { computeCityForecast } from '../lib/forecastEngine';
import { SimulatedDemoTelemetryAdapter } from '../lib/iotAdapter';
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

const STORAGE_KEY = 'aquacity_ai_state_v1';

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
  runWaterShortageSimulation: () => void;
  resetSimulation: () => void;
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
    return parsed;
  } catch {
    return createInitialAquaCityState();
  }
}

export const AquaCityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AquaCityState>(loadInitialState);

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

  const runWaterShortageSimulation = useCallback(() => {
    setState((prev) => {
      const nowIso = new Date().toISOString();

      // 1. Reduce available reservoir water sharply into shortage condition
      const resMultipliers: Record<string, number> = {
        'RES-01': 0.36,
        'RES-02': 0.32,
        'RES-03': 0.41,
        'RES-04': 0.38,
      };
      const updatedReservoirs = prev.reservoirs.map((res) => {
        const targetPct = resMultipliers[res.id] ?? 0.37;
        return {
          ...res,
          currentLevelLiters: Math.round(res.totalCapacityLiters * targetPct),
          inflowLpm: Math.round(res.inflowLpm * 0.62),
          outflowLpm: Math.round(res.outflowLpm * 1.15),
        };
      });

      // 2. Increase demand in Zone B (+32%) and constrain municipal supply across zones
      const supplyFactorByZone: Record<string, number> = {
        'Z-A': 0.86,
        'Z-B': 0.68, // Zone B faces simultaneous surge + supply deficit
        'Z-C': 0.72,
        'Z-D': 0.82,
        'Z-E': 0.92,
        'Z-F': 0.76,
      };

      const stressedZonesTemp = prev.zones.map((z) => {
        const demand =
          z.id === 'Z-B' ? Math.round(z.baseDemandLiters * 1.32) : z.baseDemandLiters;
        const supply = Math.round(z.baseDemandLiters * (supplyFactorByZone[z.id] ?? 0.8));
        const lossPct = z.id === 'Z-B' ? 17.8 : Number((z.distributionLossPct + 1.4).toFixed(1));
        return {
          ...z,
          currentDemandLiters: demand,
          currentSupplyLiters: supply,
          distributionLossPct: lossPct,
          pressureBar: z.id === 'Z-B' ? 2.31 : Number((z.pressureBar * 0.86).toFixed(2)),
        };
      });

      // 3. Run allocation recommendation engine immediately
      const totalConstrainedSupply = stressedZonesTemp.reduce(
        (acc, z) => acc + z.currentSupplyLiters,
        0
      );
      const recs = computeSmartAllocations(stressedZonesTemp, totalConstrainedSupply);
      const recMap = new Map(recs.map((r) => [r.zoneId, r.proposedAllocationLiters]));

      const updatedZones = stressedZonesTemp.map((z) => ({
        ...z,
        proposedAllocationLiters: recMap.get(z.id) ?? z.currentSupplyLiters,
        status: deriveZoneStatus(z, z.id === 'Z-B'),
      }));

      // 4. Update sensors to reflect Zone B surge + Line 03 pressure drop
      const updatedSensors = prev.sensors.map((s) => {
        if (s.connectionStatus === 'disconnected') return s;
        if (s.zoneId === 'Z-B' || s.pipelineId === 'PIPE-03') {
          return {
            ...s,
            flowRateLpm: Math.round(s.baselineFlowLpm * 1.31),
            pressureBar: Number((s.baselinePressureBar * 0.68).toFixed(2)),
            accountedConsumerLiters: Math.round(s.totalSuppliedLiters * 0.81),
            lastUpdated: nowIso,
          };
        }
        return {
          ...s,
          flowRateLpm: Math.round(s.baselineFlowLpm * 0.79),
          pressureBar: Number((s.baselinePressureBar * 0.84).toFixed(2)),
          lastUpdated: nowIso,
        };
      });

      const updatedPipelines = prev.pipelines.map((p) =>
        p.id === 'PIPE-03'
          ? { ...p, pressureBar: 2.31, flowLpm: 2340, status: 'critical' as const }
          : p.toZoneId === 'Z-C' || p.toZoneId === 'Z-F'
          ? { ...p, pressureBar: Number((p.pressureBar * 0.82).toFixed(2)), status: 'low' as const }
          : p
      );

      // 5. Generate abnormal supply & shortage alerts
      const newAlerts = buildShortageSimulationAlerts(nowIso);

      return {
        ...prev,
        simulationActive: true,
        lastTickAt: nowIso,
        reservoirs: updatedReservoirs,
        zones: updatedZones,
        sensors: updatedSensors,
        pipelines: updatedPipelines,
        hourlySeries: buildHourlySeries(true),
        alerts: [...newAlerts, ...prev.alerts.filter((a) => !a.id.startsWith('ALT-SIM-'))],
      };
    });
  }, []);

  const resetSimulation = useCallback(() => {
    setState((prev) => {
      const freshReservoirs = structuredClone(DEMO_RESERVOIRS);
      const freshSensors = structuredClone(DEMO_SENSORS).map((s) => ({
        ...s,
        lastUpdated: s.connectionStatus === 'disconnected' ? s.lastUpdated : new Date().toISOString(),
      }));
      const restoredZones = structuredClone(DEMO_ZONES).map((z) => {
        const existing = prev.zones.find((ez) => ez.id === z.id);
        return {
          ...z,
          priorityWeight: existing?.priorityWeight ?? z.priorityWeight,
          manualAllocationLiters: null,
        };
      });
      return {
        ...prev,
        simulationActive: false,
        lastTickAt: new Date().toISOString(),
        zones: restoredZones,
        reservoirs: freshReservoirs,
        sensors: freshSensors,
        pipelines: createInitialAquaCityState().pipelines,
        hourlySeries: buildHourlySeries(false),
        alerts: prev.alerts.filter((a) => !a.id.startsWith('ALT-SIM-')),
      };
    });
  }, []);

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
          prev.simulationActive && z.id === 'Z-B' ? Math.round(safeDemand * 1.32) : safeDemand;
        return {
          ...z,
          baseDemandLiters: safeDemand,
          currentDemandLiters: currentDemand,
          status: deriveZoneStatus(
            { ...z, currentDemandLiters: currentDemand },
            prev.simulationActive && z.id === 'Z-B'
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
    runWaterShortageSimulation,
    resetSimulation,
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

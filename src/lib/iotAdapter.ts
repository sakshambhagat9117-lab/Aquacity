import type { FlowSensor } from '../types/water';

/**
 * Hardware-agnostic telemetry ingestion contract.
 * Replace SimulatedDemoTelemetryAdapter with an MQTT / LoRaWAN / Modbus SCADA
 * adapter when physical ultrasonic flow meters are commissioned in Butibori.
 */
export interface SensorTelemetryReading {
  sensorId: string;
  flowRateLpm: number;
  pressureBar: number;
  totalizerDeltaLiters: number;
  accountedDeltaLiters: number;
  connectionStatus: FlowSensor['connectionStatus'];
  timestamp: string;
}

export interface SensorTelemetryAdapter {
  readonly mode: 'DEMO_SIMULATOR' | 'LIVE_IOT_GATEWAY';
  readonly protocolLabel: string;
  sampleTick(
    sensors: FlowSensor[],
    options: { simulationActive: boolean; tickIndex: number }
  ): SensorTelemetryReading[];
}

/**
 * Deterministic-with-microjitter simulator for Hackathon DEMO MODE.
 */
export const SimulatedDemoTelemetryAdapter: SensorTelemetryAdapter = {
  mode: 'DEMO_SIMULATOR',
  protocolLabel: 'Simulated IoT Stream (MQTT / LoRaWAN Ready)',
  sampleTick(sensors, { simulationActive, tickIndex }) {
    const now = new Date().toISOString();
    return sensors.map((sensor, idx) => {
      if (sensor.connectionStatus === 'disconnected') {
        return {
          sensorId: sensor.sensorId,
          flowRateLpm: 0,
          pressureBar: 0,
          totalizerDeltaLiters: 0,
          accountedDeltaLiters: 0,
          connectionStatus: 'disconnected',
          timestamp: sensor.lastUpdated,
        };
      }

      // Smooth wave + deterministic pseudo-jitter so live charts move naturally
      const phase = Math.sin((tickIndex + idx * 1.7) * 0.65);
      const microNoise = Math.cos((tickIndex * 1.3 + idx * 2.1)) * 0.015;
      const isZoneB = sensor.zoneId === 'Z-B';
      const isLine03 = sensor.pipelineId === 'PIPE-03';

      let targetFlow = sensor.baselineFlowLpm;
      let targetPressure = sensor.baselinePressureBar;

      if (simulationActive) {
        if (isZoneB || isLine03) {
          // Surge + pressure drop in Zone B / Distribution Line 03 during shortage scenario
          targetFlow = sensor.baselineFlowLpm * 1.29;
          targetPressure = sensor.baselinePressureBar * 0.68;
        } else if (sensor.zoneId === 'Z-C' || sensor.zoneId === 'Z-F') {
          // Constrained supply zones
          targetFlow = sensor.baselineFlowLpm * 0.74;
          targetPressure = sensor.baselinePressureBar * 0.81;
        } else {
          targetFlow = sensor.baselineFlowLpm * 0.91;
          targetPressure = sensor.baselinePressureBar * 0.92;
        }
      }

      const flowRateLpm = Math.max(
        0,
        Number((targetFlow * (1 + phase * 0.025 + microNoise)).toFixed(1))
      );
      const pressureBar = Math.max(
        0.4,
        Number((targetPressure * (1 + phase * 0.018)).toFixed(2))
      );

      // 3-second tick equivalent scaled for readable demo totalizer progress
      const intervalMinutes = 0.25;
      const totalizerDeltaLiters = Math.round(flowRateLpm * intervalMinutes);
      const lossRatio = simulationActive && (isZoneB || isLine03) ? 0.19 : 0.065;
      const accountedDeltaLiters = Math.round(totalizerDeltaLiters * (1 - lossRatio));

      return {
        sensorId: sensor.sensorId,
        flowRateLpm,
        pressureBar,
        totalizerDeltaLiters,
        accountedDeltaLiters,
        connectionStatus: sensor.connectionStatus,
        timestamp: now,
      };
    });
  },
};

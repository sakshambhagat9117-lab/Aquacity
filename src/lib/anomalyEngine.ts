import type {
  AlertThresholds,
  AnomalyDiagnostic,
  FlowSensor,
  Reservoir,
  WaterAlert,
  Zone,
} from '../types/water';

/**
 * Explainable Rule-Based Anomaly & Leakage Detection Engine.
 * Evaluates flow spikes, flow drops, pressure irregularities,
 * supplied-vs-accounted water discrepancies, and sensor connectivity.
 */
export function evaluateAnomalies(
  sensors: FlowSensor[],
  zones: Zone[],
  reservoirs: Reservoir[],
  thresholds: AlertThresholds,
  simulationActive: boolean
): AnomalyDiagnostic[] {
  const diagnostics: AnomalyDiagnostic[] = [];

  for (const sensor of sensors) {
    if (sensor.connectionStatus === 'disconnected') {
      diagnostics.push({
        id: `DIAG-OFF-${sensor.sensorId}`,
        sensorId: sensor.sensorId,
        zoneId: sensor.zoneId,
        zoneName: sensor.zoneName,
        category: 'Sensor Offline',
        severity: 'warning',
        headline: `Telemetry offline on ${sensor.sensorId} (${sensor.zoneName})`,
        metricValue: '0 L/min (No Heartbeat)',
        expectedRange: `${Math.round(sensor.baselineFlowLpm * 0.85)}–${Math.round(
          sensor.baselineFlowLpm * 1.15
        )} L/min`,
        deviationPct: -100,
        explanation:
          'Gateway missed consecutive polling packets; ultrasonic flow meter battery or LoRa link inspection required.',
        recommendedAction: 'Dispatch field technician to inspect telemetry node and verify manual bypass.',
      });
      continue;
    }

    const flowDevPct =
      sensor.baselineFlowLpm > 0
        ? ((sensor.flowRateLpm - sensor.baselineFlowLpm) / sensor.baselineFlowLpm) * 100
        : 0;
    const pressureDropPct =
      sensor.baselinePressureBar > 0
        ? ((sensor.baselinePressureBar - sensor.pressureBar) / sensor.baselinePressureBar) *
          100
        : 0;

    // 1. Unexpected flow increase
    if (flowDevPct >= thresholds.flowSpikePct) {
      diagnostics.push({
        id: `DIAG-SPIKE-${sensor.sensorId}`,
        sensorId: sensor.sensorId,
        zoneId: sensor.zoneId,
        zoneName: sensor.zoneName,
        category: 'Flow Spike',
        severity: flowDevPct >= thresholds.flowSpikePct + 8 ? 'critical' : 'warning',
        headline: `Abnormal flow detected in ${sensor.zoneName.split('—')[0].trim()}.`,
        metricValue: `${sensor.flowRateLpm.toFixed(0)} L/min`,
        expectedRange: `${Math.round(sensor.baselineFlowLpm * 0.9)}–${Math.round(
          sensor.baselineFlowLpm * (1 + thresholds.flowSpikePct / 100)
        )} L/min`,
        deviationPct: Number(flowDevPct.toFixed(1)),
        explanation: `Measured flow exceeds baseline (${sensor.baselineFlowLpm.toFixed(
          0
        )} L/min) by +${flowDevPct.toFixed(1)}% (threshold: +${thresholds.flowSpikePct}%).`,
        recommendedAction:
          'Verify valve schedule and inspect trunk main for downstream burst or unauthorized draw.',
      });
    }

    // 2. Unusual flow reduction
    if (flowDevPct <= -thresholds.flowDropPct) {
      diagnostics.push({
        id: `DIAG-DROP-${sensor.sensorId}`,
        sensorId: sensor.sensorId,
        zoneId: sensor.zoneId,
        zoneName: sensor.zoneName,
        category: 'Flow Drop',
        severity: flowDevPct <= -(thresholds.flowDropPct + 10) ? 'critical' : 'warning',
        headline: `Unusual flow reduction at ${sensor.sensorId} (${sensor.zoneName.split('—')[0].trim()})`,
        metricValue: `${sensor.flowRateLpm.toFixed(0)} L/min`,
        expectedRange: `${Math.round(
          sensor.baselineFlowLpm * (1 - thresholds.flowDropPct / 100)
        )}–${Math.round(sensor.baselineFlowLpm * 1.1)} L/min`,
        deviationPct: Number(flowDevPct.toFixed(1)),
        explanation: `Measured flow dropped ${Math.abs(flowDevPct).toFixed(
          1
        )}% below expected regime (threshold: -${thresholds.flowDropPct}%).`,
        recommendedAction:
          'Check upstream isolation valve throttling, strainer clogging, or supply curtailment.',
      });
    }

    // 3. Pressure irregularities
    if (pressureDropPct >= thresholds.pressureDropPct) {
      const lineName =
        sensor.pipelineId === 'PIPE-03'
          ? 'Distribution Line 03'
          : `${sensor.pipelineId} (${sensor.label})`;
      diagnostics.push({
        id: `DIAG-PRES-${sensor.sensorId}`,
        sensorId: sensor.sensorId,
        zoneId: sensor.zoneId,
        zoneName: sensor.zoneName,
        category: 'Pressure Drop',
        severity: pressureDropPct >= thresholds.pressureDropPct + 10 ? 'critical' : 'warning',
        headline: `Pressure variation observed in ${lineName}.`,
        metricValue: `${sensor.pressureBar.toFixed(2)} bar`,
        expectedRange: `${(
          sensor.baselinePressureBar *
          (1 - thresholds.pressureDropPct / 100)
        ).toFixed(2)}–${(sensor.baselinePressureBar * 1.08).toFixed(2)} bar`,
        deviationPct: Number((-pressureDropPct).toFixed(1)),
        explanation: `Line pressure fell ${pressureDropPct.toFixed(
          1
        )}% below ${sensor.baselinePressureBar.toFixed(
          2
        )} bar nominal head (threshold: -${thresholds.pressureDropPct}%).`,
        recommendedAction:
          'Perform acoustic leak survey along branch header and verify booster pump discharge.',
      });
    }

    // 4. Supplied vs Accounted Non-Revenue Water gap
    if (sensor.totalSuppliedLiters > 0) {
      const lossPct =
        ((sensor.totalSuppliedLiters - sensor.accountedConsumerLiters) /
          sensor.totalSuppliedLiters) *
        100;
      if (lossPct >= thresholds.unaccountedLossPct) {
        diagnostics.push({
          id: `DIAG-NRW-${sensor.sensorId}`,
          sensorId: sensor.sensorId,
          zoneId: sensor.zoneId,
          zoneName: sensor.zoneName,
          category: 'Non-Revenue Water Loss',
          severity: lossPct >= thresholds.unaccountedLossPct + 6 ? 'critical' : 'warning',
          headline: `Possible water loss identified in ${sensor.zoneName.split('—')[0].trim()}. Inspection recommended.`,
          metricValue: `${lossPct.toFixed(1)}% unaccounted`,
          expectedRange: `< ${thresholds.unaccountedLossPct}% NRW threshold`,
          deviationPct: Number(lossPct.toFixed(1)),
          explanation: `Supplied volume (${Math.round(
            sensor.totalSuppliedLiters / 1000
          )} kL) vs metered consumer draw (${Math.round(
            sensor.accountedConsumerLiters / 1000
          )} kL) shows ${lossPct.toFixed(1)}% unexplained loss.`,
          recommendedAction:
            'Schedule night minimum-flow step test and inspect sub-meter calibration.',
        });
      }
    }
  }

  // Ensure simulation showcases clear actionable alerts if reservoirs are low
  if (simulationActive) {
    for (const res of reservoirs) {
      const pct = (res.currentLevelLiters / res.totalCapacityLiters) * 100;
      if (pct <= thresholds.lowReservoirPct) {
        const zone = zones.find((z) => res.servingZoneIds.includes(z.id));
        diagnostics.push({
          id: `DIAG-RES-${res.id}`,
          sensorId: res.id,
          zoneId: zone?.id ?? 'SEC-GUMGAON',
          zoneName: res.shortName,
          category: 'Flow Drop',
          severity: 'critical',
          headline: `Low storage reserve in ${res.name} (${pct.toFixed(0)}%)`,
          metricValue: `${pct.toFixed(1)}% remaining`,
          expectedRange: `> ${thresholds.lowReservoirPct}% reserve floor`,
          deviationPct: Number((pct - thresholds.lowReservoirPct).toFixed(1)),
          explanation: `Storage reserve dropped below the ${thresholds.lowReservoirPct}% municipal threshold during shortage event.`,
          recommendedAction: 'Switch to priority-weighted allocation schedule and throttle industrial draw.',
        });
      }
    }
  }

  return diagnostics;
}

export function buildShortageSimulationAlerts(nowIso: string): WaterAlert[] {
  return [
    {
      id: `ALT-SIM-${Date.now()}-1`,
      title: 'Abnormal flow detected in Gumgaon Residential Belt.',
      message:
        'Demand surge (+32%) and elevated intake draw detected on MIDC Residential & Gumgaon Belt.',
      type: 'high_demand',
      severity: 'critical',
      zoneId: 'SEC-GUMGAON',
      zoneName: 'MIDC Residential & Gumgaon Belt',
      sensorId: 'FM-GUM-01',
      ruleExplanation:
        'Rule: Flow rate exceeded +22% baseline threshold alongside +32% sector demand spike.',
      timestamp: nowIso,
      acknowledged: false,
    },
    {
      id: `ALT-SIM-${Date.now()}-2`,
      title: 'Pressure variation observed in Distribution Line 03.',
      message:
        'Line 03 pressure fell by 32% (from 3.40 bar to 2.31 bar). Possible water loss identified. Inspection recommended.',
      type: 'possible_leakage',
      severity: 'critical',
      zoneId: 'SEC-GUMGAON',
      zoneName: 'MIDC Residential & Gumgaon Belt',
      sensorId: 'FM-LINE-03',
      ruleExplanation:
        'Rule: Pressure drop > 18% combined with > 12% supplied-vs-accounted water discrepancy.',
      timestamp: nowIso,
      acknowledged: false,
    },
    {
      id: `ALT-SIM-${Date.now()}-3`,
      title: 'Low reservoir level & municipal supply shortage.',
      message:
        'Wena Barrage & ESR-North reserves dropped below 38% capacity. Smart Allocation Engine generated revised distribution proposals.',
      type: 'supply_shortage',
      severity: 'warning',
      zoneId: 'SEC-IND-II',
      zoneName: 'MIDC Industrial Corridor (Phase II)',
      ruleExplanation:
        'Rule: Total available supply fell below aggregated municipal demand; allocation weights triggered.',
      timestamp: nowIso,
      acknowledged: false,
    },
  ];
}

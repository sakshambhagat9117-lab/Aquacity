# AquaCity AI — Urban Water Supply & Demand Management System

Intelligent municipal water supply monitoring, demand forecasting, anomaly detection, and advisory allocation platform designed for **Butibori Nagar Parishad** (Problem Statement **PS-1.2**).

> **Note:** This MVP runs in **DEMO MODE** using simulated flow telemetry, fictional consumer records, and illustrative Butibori facility coordinates. All allocation recommendations are advisory decision-support proposals and are never automatically actuated on physical infrastructure.

## Core Modules

- **Overview Dashboard**: Synchronized KPIs (supplied water, consumer demand, reservoir availability, distribution efficiency, monitored zones, abnormal-flow alerts) with 24h supply-demand, 10-day consumption, reservoir capacity, and zone performance charts.
- **Live Flow Monitoring**: Real-time 3-second simulated sensor stream built over a hardware-agnostic `SensorTelemetryAdapter` interface (`MQTT / LoRaWAN / Modbus SCADA` ready).
- **Interactive Distribution Map**: Leaflet topology of Butibori Nagar Parishad showing reservoirs, treatment plants, pipelines, flow sensors, and color-coded supply zones (`Healthy`, `Normal`, `Low Supply`, `Critical`).
- **AI Demand Forecasting**: Transparent Weighted Moving Average + Day-of-Week, Seasonal, Thermal, and Population model with 3/7/14-day horizons clearly separating measured history from predicted demand.
- **Smart Water Allocation**: Priority-weighted deficit allocation optimizer with protected residential/institutional lifeline floors and manual operator overrides.
- **Leakage & Anomaly Detection**: Explainable rule-based diagnostics for flow spikes, flow reductions, line pressure drops, and supplied-vs-accounted non-revenue water (NRW) gaps.
- **Reservoirs, Consumers, Alerts, Reports & Admin**: Animated tank gauges with estimated days of supply, searchable consumer registry, severity-filtered alert acknowledgement, CSV export & print reports, and LocalStorage-backed threshold administration.
- **Water Shortage Simulation**: One-click stress test reducing reservoir reserves, surging Zone B demand (+32%), dropping Line 03 pressure, triggering alerts, and generating revised allocations.

## Tech Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Motion (`motion/react`)
- Recharts & Leaflet
- Lucide Icons & `localStorage` persistence

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

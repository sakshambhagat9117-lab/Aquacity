import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BrainCircuit,
  Database,
  Droplets,
  FileSpreadsheet,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Pause,
  Play,
  RotateCcw,
  Settings,
  ShieldAlert,
  Sliders,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useAquaCity } from '../../context/AquaCityContext';
import { formatTimeShort } from '../../lib/formatters';
import type { NavSection } from '../../types/water';
import { cn, DemoBadge } from '../ui/MotionPrimitives';

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.FC<{ className?: string }>;
  group: 'Operations' | 'Intelligence' | 'Infrastructure' | 'Governance';
  badge?: number;
}

interface AppShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeSection,
  onNavigate,
  children,
}) => {
  const {
    state,
    kpis,
    runWaterShortageSimulation,
    resetSimulation,
    toggleLiveTelemetry,
  } = useAquaCity();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Overview Dashboard', icon: LayoutDashboard, group: 'Operations' },
    { id: 'flow', label: 'Live Flow Monitoring', icon: Activity, group: 'Operations' },
    { id: 'map', label: 'City Distribution Map', icon: MapIcon, group: 'Operations' },
    { id: 'forecast', label: 'AI Demand Forecast', icon: BrainCircuit, group: 'Intelligence' },
    { id: 'allocation', label: 'Smart Allocation', icon: Sliders, group: 'Intelligence' },
    {
      id: 'anomalies',
      label: 'Leakage & Anomalies',
      icon: ShieldAlert,
      group: 'Intelligence',
      badge: kpis.abnormalFlowAlertsCount > 0 ? kpis.abnormalFlowAlertsCount : undefined,
    },
    { id: 'reservoirs', label: 'Reservoir Storage', icon: Database, group: 'Infrastructure' },
    { id: 'consumers', label: 'Consumer Registry', icon: Users, group: 'Infrastructure' },
    {
      id: 'alerts',
      label: 'Alert Centre',
      icon: Bell,
      group: 'Governance',
      badge: kpis.activeUnacknowledgedAlerts > 0 ? kpis.activeUnacknowledgedAlerts : undefined,
    },
    { id: 'reports', label: 'Reports & Exports', icon: FileSpreadsheet, group: 'Governance' },
    { id: 'admin', label: 'Administration', icon: Settings, group: 'Governance' },
  ];

  const groups: NavItem['group'][] = ['Operations', 'Intelligence', 'Infrastructure', 'Governance'];
  const activeItem = navItems.find((n) => n.id === activeSection) ?? navItems[0];

  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between text-slate-200">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-sky-400/15 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-sky-600 text-white shadow-md shadow-sky-950/50">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-bold tracking-tight text-white">
                AquaCity AI
              </div>
              <div className="text-[11px] font-medium text-sky-300/85">
                Butibori Nagar Parishad
              </div>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="mt-4 space-y-5 px-3 pb-6" aria-label="Primary Sidebar">
          {groups.map((group) => {
            const items = navItems.filter((item) => item.group === group);
            return (
              <div key={group}>
                <div className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-sky-300/60">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item.id)}
                        className={cn(
                          'relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-colors',
                          isActive
                            ? 'text-white'
                            : 'text-slate-300 hover:bg-white/6 hover:text-white'
                        )}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="sidebarActivePill"
                            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                            className="absolute inset-0 rounded-xl border border-cyan-400/30 bg-gradient-to-r from-sky-500/25 to-cyan-500/15"
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-2.5">
                          <Icon
                            className={cn(
                              'h-4 w-4 shrink-0',
                              isActive ? 'text-cyan-300' : 'text-slate-400'
                            )}
                          />
                          <span>{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span
                            className={cn(
                              'relative z-10 rounded-full px-1.5 py-0.5 font-mono-data text-[11px] font-semibold',
                              state.simulationActive
                                ? 'bg-rose-500/90 text-white'
                                : 'bg-sky-400/20 text-sky-200'
                            )}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Bottom Status Card */}
      <div className="border-t border-sky-400/15 p-4">
        <div className="rounded-xl border border-sky-400/15 bg-white/5 p-3">
          <div className="flex items-center justify-between text-xs font-medium text-sky-100">
            <span className="flex items-center gap-2">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  state.liveTelemetryRunning ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
                )}
              />
              {state.liveTelemetryRunning ? 'Demo Stream Active' : 'Stream Paused'}
            </span>
            <span className="font-mono-data text-[11px] text-sky-300/80">
              {formatTimeShort(state.lastTickAt)}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
            PS-1.2 Prototype • Simulated municipal telemetry &amp; advisory allocation engine.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F2F7FC] text-[#0B1D39]">
      {/* Desktop Sidebar */}
      <aside className="glass-navy hidden w-68 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="glass-navy fixed inset-y-0 left-0 z-50 w-72 overflow-y-auto lg:hidden"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Control Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/82 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-lg font-bold text-[#0B1D39] sm:text-xl">
                    {activeItem.label}
                  </h1>
                  <DemoBadge label="DEMO MODE" />
                  {state.simulationActive && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                      <AlertTriangle className="h-3 w-3" />
                      Shortage Stress Active
                    </span>
                  )}
                </div>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Butibori Nagar Parishad • Flow Monitoring, AI Demand Forecasting &amp; Advisory Allocation
                </p>
              </div>
            </div>

            {/* Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={toggleLiveTelemetry}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-sky-300 hover:text-sky-800"
                title="Toggle 3-second simulated sensor updates"
              >
                {state.liveTelemetryRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-sky-600" />
                    <span className="hidden sm:inline">Pause Live Feed</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="hidden sm:inline">Resume Live Feed</span>
                  </>
                )}
              </button>

              {!state.simulationActive ? (
                <button
                  onClick={runWaterShortageSimulation}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0B1D39] to-[#0284C7] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.99]"
                >
                  <Zap className="h-3.5 w-3.5 text-cyan-300" />
                  Run Water Shortage Simulation
                </button>
              ) : (
                <button
                  onClick={resetSimulation}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.99]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Simulation
                </button>
              )}

              <button
                onClick={() => onNavigate('alerts')}
                className="relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition hover:border-sky-300 hover:text-sky-700"
                aria-label="Open Alert Centre"
              >
                <Bell className="h-4 w-4" />
                {kpis.activeUnacknowledgedAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 font-mono-data text-[10px] font-bold text-white">
                    {kpis.activeUnacknowledgedAlerts}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Active Shortage Alert Strip */}
        <AnimatePresence>
          {state.simulationActive && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-b border-rose-200 bg-rose-50/90"
            >
              <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-rose-900 sm:px-6 lg:px-8">
                <div className="flex items-center gap-2 font-medium">
                  <BarChart3 className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    <strong>Water Shortage Simulation Active:</strong> Reservoir reserves reduced, Zone B demand surged (+32%), Line 03 pressure drop detected, and Smart Allocation proposals updated.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onNavigate('allocation')}
                    className="rounded-lg bg-rose-700 px-2.5 py-1 font-semibold text-white transition hover:bg-rose-800"
                  >
                    Inspect Proposed Allocation
                  </button>
                  <button
                    onClick={resetSimulation}
                    className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 font-medium text-rose-800 transition hover:bg-rose-100"
                  >
                    Reset Simulation
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200/80 bg-white/60 px-4 py-3 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
            <span>
              AquaCity AI • Smart Urban Water Supply &amp; Demand Management (PS-1.2 Prototype for Butibori Nagar Parishad)
            </span>
            <span>
              All telemetry, consumer records, and facility positions shown are illustrative DEMO DATA; recommendations require human operator approval.
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
};

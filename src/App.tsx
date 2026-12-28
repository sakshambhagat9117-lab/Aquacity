import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AquaCityProvider } from './context/AquaCityContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { LiveFlowPage } from './pages/LiveFlowPage';
import { IndiaMap3DPage } from './pages/IndiaMap3DPage';
import { ForecastPage } from './pages/ForecastPage';
import { AllocationPage } from './pages/AllocationPage';
import { AnomaliesPage } from './pages/AnomaliesPage';
import { ReservoirPage } from './pages/ReservoirPage';
import { ConsumersPage } from './pages/ConsumersPage';
import { AlertsPage } from './pages/AlertsPage';
import { ReportsPage } from './pages/ReportsPage';
import { AdminPage } from './pages/AdminPage';
import { IndiaWaterWealthPage } from './pages/IndiaWaterWealthPage';
import type { NavSection } from './types/water';

const AquaCityWorkspace: React.FC = () => {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardPage onNavigate={setActiveSection} />;
      case 'flow':
        return <LiveFlowPage />;
      case 'map3d':
        return <IndiaMap3DPage onNavigate={setActiveSection} />;
      case 'wris':
        return <IndiaWaterWealthPage />;
      case 'forecast':
        return <ForecastPage />;
      case 'allocation':
        return <AllocationPage />;
      case 'anomalies':
        return <AnomaliesPage />;
      case 'reservoirs':
        return <ReservoirPage />;
      case 'consumers':
        return <ConsumersPage />;
      case 'alerts':
        return <AlertsPage />;
      case 'reports':
        return <ReportsPage />;
      case 'admin':
        return <AdminPage />;
      default:
        return <DashboardPage onNavigate={setActiveSection} />;
    }
  };

  return (
    <AppShell activeSection={activeSection} onNavigate={setActiveSection}>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          {renderSection()}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
};

export function App() {
  return (
    <AquaCityProvider>
      <AquaCityWorkspace />
    </AquaCityProvider>
  );
}

export default App;

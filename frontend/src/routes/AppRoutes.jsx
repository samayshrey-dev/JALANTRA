import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardPage from '../pages/DashboardPage';
import RiskMapPage from '../pages/RiskMapPage';
import GroundwaterPage from '../pages/GroundwaterPage';
import ScarcityPage from '../pages/ScarcityPage';
import FloodingPage from '../pages/FloodingPage';
import ContaminationPage from '../pages/ContaminationPage';
import AlertsPage from '../pages/AlertsPage';
import ReportsPage from '../pages/ReportsPage';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/map" element={<RiskMapPage />} />
      <Route path="/groundwater" element={<GroundwaterPage />} />
      <Route path="/scarcity" element={<ScarcityPage />} />
      <Route path="/flooding" element={<FloodingPage />} />
      <Route path="/contamination" element={<ContaminationPage />} />
      <Route path="/alerts" element={<AlertsPage />} />
      <Route path="/reports" element={<ReportsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

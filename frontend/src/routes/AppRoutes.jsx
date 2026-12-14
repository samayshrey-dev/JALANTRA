import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import { MotionPage } from '../motion/MotionPrimitives';
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/LoginPage';
import DashboardPage from '../pages/DashboardPage';
import RiskMapPage from '../pages/RiskMapPage';
import GroundwaterPage from '../pages/GroundwaterPage';
import ScarcityPage from '../pages/ScarcityPage';
import FloodingPage from '../pages/FloodingPage';
import ContaminationPage from '../pages/ContaminationPage';
import AlertsPage from '../pages/AlertsPage';
import ReportsPage from '../pages/ReportsPage';
import SettingsPage from '../pages/SettingsPage';
import AdminUsersPage from '../pages/AdminUsersPage';
import ComparePage from '../pages/ComparePage';

function ConsoleLayout() {
  const { pathname } = useLocation();
  return (
    <AppShell>
      <MotionPage key={pathname}>
        <Outlet />
      </MotionPage>
    </AppShell>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ConsoleLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/map" element={<RiskMapPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/groundwater" element={<GroundwaterPage />} />
        <Route path="/scarcity" element={<ScarcityPage />} />
        <Route path="/flooding" element={<FloodingPage />} />
        <Route path="/contamination" element={<ContaminationPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

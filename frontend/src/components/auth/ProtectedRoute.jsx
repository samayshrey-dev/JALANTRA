import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { isAuthenticated, role, loadingAuth } = useAuth();
  const location = useLocation();

  if (loadingAuth) {
    return (
      <div className="ocean-panel rounded p-8 text-center text-xs text-[#A8BCD6]">
        Verifying session credentials...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return (
      <div
        role="alert"
        className="ocean-panel mx-auto max-w-lg space-y-3 rounded-lg border border-rose-400/30 p-6 text-center"
      >
        <ShieldAlert className="mx-auto h-8 w-8 text-rose-400" aria-hidden="true" />
        <h1 className="text-lg font-medium text-[#F4F8FF]">403 — Role Access Restricted</h1>
        <p className="text-xs text-[#A8BCD6]">
          Your signed-in role (<span className="font-mono text-[#28D7FF]">{role}</span>) does not permit accessing this route. Required role: <span className="font-mono text-rose-300">{allowedRoles.join(' / ')}</span>.
        </p>
        <div className="pt-2">
          <Link
            to="/dashboard"
            className="inline-flex rounded-full border border-white/15 bg-[#050C1A] px-4 py-1.5 text-xs font-medium text-[#28D7FF] hover:border-[#28D7FF]/50"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
}

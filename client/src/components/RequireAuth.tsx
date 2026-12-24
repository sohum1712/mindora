import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getRole, isLoggedIn, Role } from '@/hooks/useAuth';

/** Redirects to login when signed out, and to the dashboard when the role doesn't match. */
export default function RequireAuth({ role }: { role?: Role }) {
  const location = useLocation();
  if (!isLoggedIn()) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (role && getRole() !== role) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

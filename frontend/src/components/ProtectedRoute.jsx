import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';

export default function ProtectedRoute({ children, requireAdmin = false, requireLeader = false }) {
  const { user, profile, isAdmin, loading } = useAuth();
  const { config, loading: configLoading } = useConfig();
  const location = useLocation();

  if (loading || configLoading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Cargando...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (profile?.disabled === true) {
    return <Navigate to="/disabled" replace />;
  }

  if (config.maintenance && !isAdmin) {
    return <Navigate to="/maintenance" replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to={profile?.role === 'lider' ? '/lider' : '/empleado'} replace />;
  }

  if (requireLeader && profile?.role !== 'lider' && !isAdmin) {
    return <Navigate to="/empleado" replace />;
  }

  // Rutas permitidas para admin además de /admin
  const adminAllowedPaths = ['/ajustes'];
  if (
    !requireAdmin &&
    !requireLeader &&
    isAdmin &&
    !adminAllowedPaths.includes(location.pathname)
  ) {
    return <Navigate to="/admin" replace />;
  }

  return children;
}
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForRole } from '../utils/api';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    const fallbackPath = getDefaultRouteForRole(role);
    return (
      <div className="card">
        <div className="alert alert-error">
          Access denied. Your current role ({role}) is not permitted to view
          this page.
        </div>
        <Link to={fallbackPath} className="btn btn-primary">
          Go to Dashboard
        </Link>
      </div>
    );
  }

  return children;
}

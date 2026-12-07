import { Navigate, Outlet } from 'react-router';
import { PageLoader } from '../../../components/PageLoader';
import { RoutePath } from '../../../constants/routes';
import { useAuth } from '../hooks/useAuth';

/** Renders the nested routes only for a logged-in user; otherwise sends them to /login. */
export function RequireAuth() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <PageLoader />;
  if (!user) return <Navigate to={RoutePath.login} replace />;
  return <Outlet />;
}

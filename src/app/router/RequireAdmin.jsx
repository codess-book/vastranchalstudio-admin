import { Suspense } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAdminAuth, useSessionExpiry } from '@/features/auth/session';

/** Every admin page sits behind this: signed-in team members only. */
export function RequireAdmin() {
  const { isLoggedIn } = useAdminAuth();
  const location = useLocation();
  useSessionExpiry();

  if (!isLoggedIn) {
    const from = location.pathname + location.search;
    return <Navigate to="/login" replace state={{ from }} />;
  }
  // Pages outside the admin frame (packing slips) load their words here.
  return (
    <Suspense fallback={null}>
      <Outlet />
    </Suspense>
  );
}

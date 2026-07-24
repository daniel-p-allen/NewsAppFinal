import { Navigate } from "react-router-dom";
import { useCurrentUser } from "../auth";

// Same shape as PremiumRoute, for administrator-only pages. The server enforces
// the same rule on /api/users; this only keeps a non-admin from reaching a page
// whose every request would be refused anyway.
export default function AdminRoute({ children }) {
  const { user, loading } = useCurrentUser();

  if (loading) {
    return <p className="p-6 text-gray-500">Loading…</p>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!user.isAdmin) {
    return <Navigate to="/" replace />;
  }
  return children;
}

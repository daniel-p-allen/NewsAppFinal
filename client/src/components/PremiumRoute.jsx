import { Navigate } from "react-router-dom";
import { useCurrentUser } from "../auth";

// Gate for premium-only pages. The nav already hides the Premium menu from
// non-premium users, but hiding a link is not access control — the dashboard
// route was reachable by typing its URL. This enforces it: you must be signed
// in and premium, and the same isPremium flag the server holds decides.
export default function PremiumRoute({ children }) {
  const { user, loading } = useCurrentUser();

  if (loading) {
    return <p className="p-6 text-gray-500">Loading…</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.isPremium) {
    // Not an error — send them to the page that sells the upgrade.
    return <Navigate to="/plans" replace />;
  }

  return children;
}

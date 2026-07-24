// src/components/ProtectedRoute.jsx
import { Navigate } from "react-router-dom";
import { useCurrentUser } from "../auth";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useCurrentUser();

  // D12. The previous version read auth.currentUser synchronously and
  // redirected when it was null. Restoring a session takes a round trip, so on
  // every page refresh that check ran before the answer existed and threw a
  // signed-in user back to /login. "Not known yet" is not "not signed in".
  if (loading) {
    return <p className="p-6 text-gray-500">Loading…</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

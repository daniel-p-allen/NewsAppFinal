// src/pages/Login.jsx
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { signIn, signOut, useCurrentUser } from "../auth";

export default function Login() {
  // Local state for form fields and errors
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  const { user, loading } = useCurrentUser();
  const isAdmin = Boolean(user?.isAdmin);

  const navigate = useNavigate();

  // D1 and D2, the two worst defects in this repository, were both here: this
  // page used to fetch the entire users collection on mount — before anyone had
  // signed in — and render every name and email, and it decided admin by
  // comparing an email string in the browser. User management is now its own
  // admin-guarded page at /admin/users, reached from the nav, and the list is
  // an administrators-only endpoint the server enforces.

  // Handle login form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await signIn(email, password);
      navigate("/"); // Redirect to home on success
    } catch {
      setErr("Invalid email or password.");
    }
  };

  // Handle sign-out when the user is already logged in
  const handleSignOut = () => {
    signOut();
    navigate("/login"); // Stay on login page after sign-out
  };

  if (loading) {
    return <p className="p-6 text-gray-500">Loading…</p>;
  }

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded shadow">
      <h1 className="text-2xl font-bold mb-4">Login</h1>

      {/* If a user is logged in, show a sign-out option instead of the login form */}
      {user && (
        <div className="mb-4">
          <p className="mb-2 text-green-600">
            You are already logged in as <strong>{user.email}</strong>.
          </p>
          {isAdmin && (
            <p className="text-blue-600 font-semibold">
              You are logged in as Admin.{" "}
              <Link to="/admin/users" className="underline">
                Manage users
              </Link>
            </p>
          )}
          <button
            onClick={handleSignOut}
            className="w-full bg-red-500 text-white py-2 rounded hover:bg-red-600 mt-2"
          >
            Sign Out
          </button>
          <p className="mt-2 text-sm">
            <Link to="/" className="underline text-blue-600">
              Back to Home
            </Link>
          </p>
        </div>
      )}

      {/* If no user is logged in, show the login form */}
      {!user && (
        <>
          {err && <p className="text-red-600 mb-4">{err}</p>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-semibold mb-1">Enter Email</label>
              <input
                type="email"
                placeholder="user@here.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="w-full border border-gray-300 p-2 rounded"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Enter Password</label>
              <input
                type="password"
                placeholder="Enter at least 6 characters."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="current-password"
                className="w-full border border-gray-300 p-2 rounded"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-gray-300 py-2 rounded hover:bg-gray-400"
            >
              Submit
            </button>
          </form>

          <p className="mt-4 text-sm">
            Don’t have an account?{" "}
            <Link to="/signup" className="underline text-blue-600">
              Create one here
            </Link>
          </p>

          <p className="mt-2 text-sm">
            <Link to="/" className="underline text-blue-600">
              Back to Home
            </Link>
          </p>
        </>
      )}
    </div>
  );
}

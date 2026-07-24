// src/pages/Login.jsx
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api";
import { signIn, signOut, useCurrentUser } from "../auth";

export default function Login() {
  // Local state for form fields and errors
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [users, setUsers] = useState([]);

  const { user, loading } = useCurrentUser();
  const isAdmin = Boolean(user?.isAdmin);

  const navigate = useNavigate();

  // D1 and D2, the two worst defects in this repository, were both here.
  //
  // This effect used to run unconditionally on mount and fetch the entire
  // users collection — so every visitor to /login, signed in or not, received
  // every registered user's name and email address, and the page rendered the
  // names. Administrator status was decided by comparing the signed-in address
  // to the string "admin@admin.com", in the browser.
  //
  // The list is now an administrators-only endpoint. The check below only
  // decides whether to bother asking; a non-administrator who calls it anyway
  // gets a 403 from the server, which is where the decision actually lives.
  useEffect(() => {
    if (!isAdmin) {
      setUsers([]);
      return;
    }

    const fetchUsers = async () => {
      try {
        const { users } = await api.listUsers();
        setUsers(users);
      } catch (e) {
        console.error("Error loading users", e.message);
      }
    };
    fetchUsers();
  }, [isAdmin]);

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

  // Handle user deletion
  const handleDeleteUser = async (userId, firstName) => {
    const confirmed = window.confirm(
      `Do you want to remove ${firstName} and associated data?`
    );
    if (!confirmed) return;

    try {
      // The server checks the caller is an administrator, and the user's posts
      // go with them through a foreign key. The old version logged "Deleted
      // posts for user" without deleting any.
      await api.deleteUser(userId);
      setUsers(users.filter((u) => u.id !== userId));
    } catch (error) {
      console.error("Error deleting user", error.message);
      alert(error.message || "Could not delete user.");
    }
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
              You are logged in as Admin.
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

      {/* User management — administrators only, and only ever rendered for one */}
      {isAdmin && (
        <div className="mt-6">
          <h2 className="text-lg font-bold mb-2">User Mgmt.</h2>
          <ul>
            {users.map((u) => (
              <li key={u.id} className="flex justify-between items-center mb-1">
                <span>{u.firstName}</span>
                <button
                  onClick={() => handleDeleteUser(u.id, u.firstName)}
                  className="text-red-500 hover:text-red-700"
                >
                  X
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

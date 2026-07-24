import { useEffect, useState } from "react";
import { api } from "../api";

// User management, moved off the login page into its own admin-guarded route.
// It used to be a block at the bottom of /login, reachable only by signing in
// as an admin and then navigating back there — no link pointed at it. The nav
// now offers "Manage users" to admins, and AdminRoute gates this page.
export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .listUsers()
      .then(({ users }) => setUsers(users))
      .catch((e) => setError(e.message || "Could not load users."));
  }, []);

  const handleDelete = async (id, firstName) => {
    if (!window.confirm(`Remove ${firstName} and their posts?`)) return;
    try {
      await api.deleteUser(id);
      setUsers((list) => list.filter((u) => u.id !== id));
    } catch (e) {
      alert(e.message || "Could not delete user.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold mb-6">Manage users</h1>

      {error && <p className="text-red-600 mb-4">{error}</p>}

      <ul className="divide-y border rounded">
        {users.map((u) => (
          <li key={u.id} className="flex items-center justify-between px-4 py-3">
            <div>
              <span className="font-medium">
                {u.firstName} {u.lastName}
              </span>{" "}
              <span className="text-sm text-gray-500">{u.email}</span>
              {u.isAdmin && (
                <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                  admin
                </span>
              )}
              {u.isPremium && (
                <span className="ml-2 text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded">
                  premium
                </span>
              )}
            </div>
            <button
              onClick={() => handleDelete(u.id, u.firstName)}
              className="text-red-500 hover:text-red-700 font-bold px-2"
              aria-label={`Delete ${u.firstName}`}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

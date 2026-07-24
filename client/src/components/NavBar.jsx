import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useCurrentUser, signOut } from "../auth";

export default function NavBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [term, setTerm] = useState("");
  const navigate = useNavigate();

  const { user } = useCurrentUser();
  const isPremium = Boolean(user?.isPremium);
  const isAdmin = Boolean(user?.isAdmin);

  // The search box used to have no state and no handler — a dead input (D15).
  // It now navigates to the search results page, which is what the placeholder
  // implied it did all along.
  const handleSearch = (e) => {
    e.preventDefault();
    const q = term.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleSignOut = () => {
    setMenuOpen(false);
    signOut();
    navigate("/");
  };

  const linkClass =
    "px-4 py-2 bg-blue-100 text-black rounded hover:bg-blue-600 hover:text-white";

  return (
    <nav className="flex items-center justify-between bg-gray-100 px-6 py-4 shadow">
      <Link to="/" className="text-xl font-bold text-gray-800">
        DEV@Deakin
      </Link>

      <form onSubmit={handleSearch} className="flex-1 mx-6">
        <input
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search articles and questions…"
          aria-label="Search"
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </form>

      <div className="space-x-4 flex items-center">
        <Link to="/plans" className={linkClass}>
          Plans
        </Link>
        <Link to="/find-question" className={linkClass}>
          Find Question
        </Link>
        <Link to="/post" className={linkClass}>
          Post
        </Link>

        {isPremium && (
          <Link to="/premium/dashboard" className="px-4 py-2 bg-yellow-400 text-black rounded hover:bg-yellow-500">
            Premium
          </Link>
        )}

        {/* The nav now reflects who is signed in. Logged out, it offers Login;
            logged in, it becomes the account menu — the only place a logout
            lived before was buried on the /login page, and admin user
            management had no route into it at all. */}
        {user ? (
          <div className="relative inline-block">
            <button
              onClick={() => setMenuOpen((open) => !open)}
              className={linkClass}
            >
              {user.firstName} ▾
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-1 bg-white border rounded shadow z-10 min-w-[10rem]">
                {isAdmin && (
                  <Link
                    to="/admin/users"
                    className="block px-4 py-2 text-gray-800 hover:bg-gray-100"
                    onClick={() => setMenuOpen(false)}
                  >
                    Manage users
                  </Link>
                )}
                <button
                  onClick={handleSignOut}
                  className="block w-full text-left px-4 py-2 text-gray-800 hover:bg-gray-100"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link to="/login" className={linkClass}>
            Login
          </Link>
        )}
      </div>
    </nav>
  );
}

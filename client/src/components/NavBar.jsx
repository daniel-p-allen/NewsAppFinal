import { Link } from "react-router-dom";
import { useState } from "react";
import { useCurrentUser } from "../auth";

export default function NavBar() {
  const [menuOpen, setMenuOpen] = useState(false);

  // D13. This file used to call getFirestore() itself, giving the app a third
  // database handle initialised differently from the two others, then fetched
  // the user's profile to learn one boolean. The session already carries it.
  const { user } = useCurrentUser();
  const isPremium = Boolean(user?.isPremium);

  return (
    <nav className="flex items-center justify-between bg-gray-100 px-6 py-4 shadow">
      <span className="text-xl font-bold text-gray-800">DEV@Deakin</span>

      <input
        type="text"
        placeholder="Search..."
        className="flex-1 mx-6 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
      />

      <div className="space-x-4 flex items-center">
        <Link to="/plans" className="px-4 py-2 bg-blue-100 text-black rounded hover:bg-blue-600 hover:text-white">
          Plans
        </Link>
        <Link to="/find-question" className="px-4 py-2 bg-blue-100 text-black rounded hover:bg-blue-600 hover:text-white">
          Find Question
        </Link>
        <Link to="/post" className="px-4 py-2 bg-blue-100 text-black rounded hover:bg-blue-600 hover:text-white">
          Post
        </Link>

        {isPremium && (
          <div className="relative inline-block">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="px-4 py-2 bg-yellow-400 text-black rounded hover:bg-yellow-500"
            >
              Premium ▾
            </button>
            {menuOpen && (
              <div className="absolute right-0 bg-white border rounded shadow mt-1">
                <Link
                  to="/premium/dashboard"
                  className="block px-4 py-2 text-gray-800 hover:bg-gray-100"
                  onClick={() => setMenuOpen(false)} // close after click
                >
                  Dashboard
                </Link>
              </div>
            )}
          </div>
        )}

        <Link to="/login" className="px-4 py-2 bg-blue-100 text-black rounded hover:bg-blue-600 hover:text-white">
          Login
        </Link>
      </div>
    </nav>
  );
}

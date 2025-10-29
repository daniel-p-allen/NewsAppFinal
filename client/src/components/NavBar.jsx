import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { auth } from "../firebase";
import { getFirestore, doc, getDoc } from "firebase/firestore";

const db = getFirestore();

export default function NavBar() {
  const [isPremium, setIsPremium] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        try {
          const snap = await getDoc(doc(db, "users", user.uid));
          if (snap.exists() && snap.data().isPremium === true) {
            setIsPremium(true);
          } else {
            setIsPremium(false);
          }
        } catch (err) {
          console.error("Error fetching user premium status:", err);
          setIsPremium(false);
        }
      } else {
        setIsPremium(false);
      }
    });

    return unsubscribe;
  }, []);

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

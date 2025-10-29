// src/components/Layout.jsx
import NavBar from "./NavBar";
import SignUpInsider from "./SignUpInsider";
import Footer from "./Footer";
import { Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div className="bg-white text-black font-sans min-h-screen flex flex-col">
      <NavBar />
      
      {/* Page content */}
      <main className="flex-1">
        <Outlet />
      </main>
      <SignUpInsider />
      <Footer />
    </div>
  );
}

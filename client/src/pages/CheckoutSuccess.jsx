import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { refreshCurrentUser, useCurrentUser } from "../auth";

export default function CheckoutSuccess() {
  const { user, loading } = useCurrentUser();
  const [error, setError] = useState("");

  // D13 in miniature: this file called getFirestore() a second time, giving it
  // a handle configured independently of the one in firebase.js. It also wrote
  // isPremium straight from the browser, so anyone who opened this URL granted
  // themselves premium. Now it asks the server, which decides from the token.
  useEffect(() => {
    if (loading || !user) return;

    const grant = async () => {
      try {
        await api.grantPremium();
        await refreshCurrentUser(); // so the navigation bar updates at once
      } catch (err) {
        setError(err.message || "Could not activate your subscription.");
      }
    };
    grant();
  }, [loading, user]);

  return (
    <div className="max-w-xl mx-auto text-center py-16">
      <h1 className="text-3xl font-bold mb-4">Payment Successful</h1>
      <p className="text-gray-600 mb-8">
        Your subscription is now active. Thank you for upgrading!
      </p>

      {error && <p className="text-red-600 mb-6">{error}</p>}

      <Link
        to="/premium/dashboard"
        className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700"
      >
        Go to Premium Dashboard
      </Link>

      <p className="mt-6 text-sm text-gray-500">
        If you are not logged in, please{" "}
        <Link to="/login" className="text-blue-600 underline">
          log in
        </Link>{" "}
        again to access premium features.
      </p>
    </div>
  );
}

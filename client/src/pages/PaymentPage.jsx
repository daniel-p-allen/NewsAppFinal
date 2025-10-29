import React, { useState } from "react";

// PaymentPage calls our Netlify function to create a Stripe checkout session
export default function PaymentPage() {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const startCheckout = async () => {
    setErr("");
    setLoading(true);

    try {
      const res = await fetch("/.netlify/functions/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priceId: import.meta.env.VITE_STRIPE_TEST_PRICE_ID,
          mode: "subscription",
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Checkout failed");

      // Redirect user to Stripe’s hosted checkout page
      window.location.href = data.url;
    } catch (e) {
      setErr(e.message);
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold mb-2">Upgrade to Premium</h1>
      <p className="text-gray-600 mb-6">
        Premium gives you advanced customization and an analytics dashboard.
      </p>
      <div className="border rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-2">$5 / month</h2>
        <button
          onClick={startCheckout}
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {loading ? "Redirecting…" : "Proceed to secure checkout"}
        </button>
        {err && <p className="text-red-600 mt-3">{err}</p>}
      </div>
    </div>
  );
}

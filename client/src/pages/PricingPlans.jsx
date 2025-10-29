import React from "react";
import { loadStripe } from "@stripe/stripe-js"; 
// Challenge: originally forgot this import → caused "loadStripe is not defined" error.
// Fix: install @stripe/stripe-js and import loadStripe properly.

export default function PricingPlans() {
  const handleCheckout = async () => {
    try {
      // Debug log to track request lifecycle
      console.log("Sending checkout request...");

      // Challenge: calling relative path (/.netlify/functions/...) failed with 431 errors.
      // Workaround: explicitly call port 8888 during local testing with CORS headers added in the function.
      const res = await fetch("http://localhost:8888/.netlify/functions/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}), // no priceId needed → function uses env vars
      });

      console.log("Response status:", res.status);

      // Parse JSON safely in case function throws
      const data = await res.json().catch(() => ({}));
      console.log("Response JSON:", data);

      // If session created successfully → redirect to Stripe Checkout
      if (res.ok && data.id) {
        console.log("Redirecting to Stripe Checkout:", data.id);

        // loadStripe must be imported (missed this step earlier, caused ReferenceError)
        const stripe = await loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);

        // Stripe handles the hosted checkout redirect
        await stripe.redirectToCheckout({ sessionId: data.id });
      } else {
        // Stripe function returned an error (bad/missing env vars, wrong mode, etc.)
        console.error("Checkout error:", data.error || "Unknown error");
      }
    } catch (err) {
      // Challenge: had CORS and proxy issues here → needed to add headers in the Netlify function
      console.error("Client error:", err);
    }
  };

  // Pricing plans UI definition
  const plans = [
    {
      name: "Free",
      price: "$0",
      features: [
        "Create questions and articles",
        "Browse and search posts",
        "Community access",
      ],
      cta: { label: "Stay on Free", action: () => (window.location.href = "/") },
    },
    {
      name: "Premium",
      price: "$5 /mo",
      features: [
        "Custom banners & themes",
        "Analytics dashboard",
        "Content controls",
        "Priority support",
      ],
      // Challenge: wiring this button up to Stripe session was main task
      cta: { label: "Go Premium", action: handleCheckout },
      highlight: true,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold mb-4">Choose your plan</h1>
      <p className="text-gray-600 mb-8">
        Upgrade to premium for additional tools and insights.
      </p>

      <div className="grid gap-6 md:grid-cols-2">
        {plans.map((p) => (
          <div
            key={p.name}
            className={`rounded-xl border p-6 shadow-sm ${
              p.highlight
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-black"
            }`}
          >
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">{p.name}</h2>
              {p.highlight && (
                <span className="bg-white text-blue-600 text-xs px-2 py-1 rounded-full">
                  Popular
                </span>
              )}
            </div>
            <div className="mt-4 mb-6 text-3xl font-bold">{p.price}</div>
            <ul className="space-y-2 mb-6">
              {p.features.map((f) => (
                <li key={f}>• {f}</li>
              ))}
            </ul>
            <button
              onClick={p.cta.action}
              className={`inline-block px-4 py-2 rounded font-semibold ${
                p.highlight
                  ? "bg-white text-blue-600 hover:bg-gray-100"
                  : "bg-blue-600 text-white hover:bg-blue-700"
              }`}
            >
              {p.cta.label}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

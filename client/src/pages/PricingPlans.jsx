import React from "react";
import { useNavigate } from "react-router-dom";
import CheckoutButton from "../components/CheckoutButton";

// This page used to build a Stripe request in the browser: a hard-coded
// http://localhost:8888 (D3) and redirectToCheckout with a publishable key
// from the env, now deprecated by Stripe. All of that is gone. The Premium
// card renders CheckoutButton, which is the one checkout path in the app.
export default function PricingPlans() {
  const navigate = useNavigate();

  // Pricing plans UI definition. The Premium plan renders CheckoutButton
  // instead of a plain button; the Free plan keeps its simple navigation.
  const plans = [
    {
      name: "Free",
      price: "$0",
      features: [
        "Create questions and articles",
        "Browse and search posts",
        "Community access",
      ],
      cta: { label: "Stay on Free", action: () => navigate("/") },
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
      premium: true,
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
            {p.premium ? (
              <CheckoutButton
                label="Go Premium"
                className="inline-block px-4 py-2 rounded font-semibold bg-white text-blue-600 hover:bg-gray-100 disabled:opacity-60"
              />
            ) : (
              <button
                onClick={p.cta.action}
                className="inline-block px-4 py-2 rounded font-semibold bg-blue-600 text-white hover:bg-blue-700"
              >
                {p.cta.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

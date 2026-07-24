import React from "react";
import CheckoutButton from "../components/CheckoutButton";

// PaymentPage starts checkout through the API. The Stripe-session request it
// used to build in the browser — with a priceId from import.meta.env that
// compiled to undefined (D4), posted to a hard-coded host (D3), reading a url
// the function never returned (D11) — is gone. CheckoutButton owns all of it.
export default function PaymentPage() {
  return (
    <div className="max-w-xl mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold mb-2">Upgrade to Premium</h1>
      <p className="text-gray-600 mb-6">
        Premium gives you advanced customization and an analytics dashboard.
      </p>
      <div className="border rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-4">$5 / month</h2>
        <CheckoutButton
          label="Proceed to secure checkout"
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        />
      </div>
    </div>
  );
}

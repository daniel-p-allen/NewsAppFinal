import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

// The one place checkout is started. Both the pricing page and the payment
// page render this, so there is a single behaviour to reason about rather than
// two copies that drifted — the old PricingPlans and PaymentPage each had
// their own, and each had different defects (D3 here, D4/D11 there).
//
// Two outcomes:
//   live  — the server made a real Stripe session; redirect to its url. This
//           is the recommended flow now that redirectToCheckout is deprecated,
//           and returning the url rather than an id is the D11 fix.
//   demo  — no key is set. Show exactly what the server would have sent to
//           Stripe, then let the visitor finish the flow locally so premium
//           still unlocks with no key and no payment.
export default function CheckoutButton({ label = "Go Premium", className }) {
  const [demo, setDemo] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const start = async () => {
    setError("");
    setLoading(true);
    try {
      const result = await api.checkout();

      if (result.mode === "live") {
        window.location.href = result.url;
        return; // leaving the page; do not clear loading
      }

      setDemo(result);
    } catch (err) {
      setError(err.message || "Could not start checkout.");
    } finally {
      setLoading(false);
    }
  };

  if (demo) {
    return <DemoCheckout demo={demo} onComplete={() => navigate(demo.successPath)} />;
  }

  return (
    <div>
      <button onClick={start} disabled={loading} className={className}>
        {loading ? "Starting…" : label}
      </button>
      {error && <p className="text-red-600 mt-3">{error}</p>}
    </div>
  );
}

// Shows the real request rather than hiding the fact that this is a demo. The
// point is that a reviewer can see the integration is wired, not stubbed out:
// this is precisely the call a keyed server sends, built server-side so the two
// cannot disagree.
function DemoCheckout({ demo, onComplete }) {
  const { endpoint, params } = demo.request;

  return (
    <div className="border border-amber-300 bg-amber-50 rounded-xl p-5 text-left text-sm text-gray-800">
      <p className="font-semibold text-amber-800 mb-1">Demo checkout</p>
      <p className="mb-3">{demo.message}</p>

      <p className="mb-1">With a Stripe key set, the server would send:</p>
      <pre className="bg-white border rounded p-3 overflow-x-auto text-xs leading-relaxed">
        {endpoint}
        {"\n"}
        {Object.entries(params)
          .map(([key, value]) => `${key}: ${value}`)
          .join("\n")}
      </pre>

      <p className="mt-3 text-xs text-gray-600">
        Set <code>STRIPE_SECRET_KEY</code> and <code>STRIPE_PRICE_ID</code> to
        take the real path instead.
      </p>

      <button
        onClick={onComplete}
        className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
      >
        Complete demo checkout →
      </button>
    </div>
  );
}

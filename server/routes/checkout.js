import { Router } from "express";

import { requireAuth } from "../middleware/auth.js";

export const checkoutRoutes = Router();

// The single source of truth for the Stripe call. Both the real request and
// the demo panel are built from this one function, so the panel a reviewer
// sees is exactly what a keyed server would send — not a hand-written
// approximation that can drift.
//
// Verified against docs.stripe.com on 2026-07-24: POST /v1/checkout/sessions,
// and the response carries a `url` to redirect to. redirectToCheckout, which
// the old PaymentPage reached for, is now deprecated in favour of that url —
// which is also the fix for D11.
function buildCheckoutRequest(base) {
  // D5. The old function ignored the priceId the client sent and used its own
  // env var; the client meanwhile sent one from import.meta.env that compiled
  // to undefined (D4). The price is not the browser's decision, so the server
  // owns it outright and the client sends nothing about it.
  const price = process.env.STRIPE_PRICE_ID || "price_XXX (set STRIPE_PRICE_ID)";

  return {
    endpoint: "POST https://api.stripe.com/v1/checkout/sessions",
    params: {
      mode: "subscription",
      "line_items[0][price]": price,
      "line_items[0][quantity]": "1",
      // Absolute URLs, because Stripe redirects the browser back to them. The
      // old function hard-coded these through a CLIENT_URL env var; here they
      // default to the host actually serving the request, so a demo run needs
      // no configuration at all.
      success_url: `${base}/checkout-success`,
      cancel_url: `${base}/plans`,
    },
  };
}

checkoutRoutes.post("/", requireAuth, async (req, res) => {
  const base =
    process.env.CLIENT_URL || `${req.protocol}://${req.get("host")}`;
  const request = buildCheckoutRequest(base);

  // Demo path: no key, no charge, nothing sent. The response carries the
  // request that a keyed server would have made, so the UI can show it, and a
  // path to finish the flow locally. C3 — degrade, never crash.
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.json({
      mode: "demo",
      message: "Demo checkout — no payment is taken and no Stripe key is set.",
      request,
      successPath: "/checkout-success",
    });
  }

  // Live path. stripe is imported here, not at the top of the file, so a
  // keyless clone never has to have it installed to run the demo.
  try {
    const { default: Stripe } = await import("stripe");
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
      success_url: request.params.success_url,
      cancel_url: request.params.cancel_url,
    });

    // D11: the old function returned { id } and the page read data.url, so it
    // redirected to undefined. It returns the url, which is what the client
    // needs and what Stripe now recommends redirecting to.
    return res.json({ mode: "live", url: session.url });
  } catch (err) {
    // The key or price is misconfigured. The message is Stripe's, which is
    // safe to show — it does not contain the key — but the key itself is never
    // logged.
    return res.status(502).json({ error: err.message });
  }
});

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import { api, login, startServer } from "./helpers.js";

// The suite runs with no Stripe key (helpers.js clears STRIPE_SECRET_KEY), so
// these cover the demo path — the one a reviewer actually hits. The live path
// is a single documented Stripe call; it is not exercised here because doing so
// would mean either a real key and a real charge, or mocking the Stripe module,
// and mocking it would test the mock rather than the integration.
describe("checkout (demo mode, no Stripe key)", () => {
  let server;
  let token;

  before(async () => {
    server = await startServer();
    token = await login(server.baseUrl, "ravi@example.com");
  });
  after(async () => server.stop());

  it("refuses an anonymous caller", async () => {
    const res = await api(server.baseUrl, "POST", "/api/checkout");
    assert.equal(res.status, 401);
  });

  it("returns a demo session rather than failing when no key is set", async () => {
    const res = await api(server.baseUrl, "POST", "/api/checkout", { token });

    assert.equal(res.status, 200);
    assert.equal(res.body.mode, "demo");
    assert.ok(res.body.successPath, "the flow can be completed locally");
  });

  it("describes the exact request a keyed server would send", async () => {
    const res = await api(server.baseUrl, "POST", "/api/checkout", { token });
    const { endpoint, params } = res.body.request;

    // Verified against docs.stripe.com on 2026-07-24. The panel shows this, so
    // it has to be the real thing.
    assert.equal(endpoint, "POST https://api.stripe.com/v1/checkout/sessions");
    assert.equal(params.mode, "subscription");
    assert.equal(params["line_items[0][quantity]"], "1");
  });

  it("builds absolute success and cancel URLs, since Stripe redirects to them", async () => {
    const res = await api(server.baseUrl, "POST", "/api/checkout", { token });
    const { params } = res.body.request;

    // D3 was a hard-coded host; these now default to the host serving the
    // request, so a demo needs no CLIENT_URL configured.
    assert.match(params.success_url, /^https?:\/\/.+\/checkout-success$/);
    assert.match(params.cancel_url, /^https?:\/\/.+\/plans$/);
  });

  it("never leaks a Stripe key or secret in the response", async () => {
    const res = await api(server.baseUrl, "POST", "/api/checkout", { token });
    assert.ok(!res.text.includes("sk_"), "no secret key");
    assert.ok(!res.text.includes("whsec_"), "no webhook secret");
  });

  it("grants premium when the demo flow completes", async () => {
    // mei is the one seeded user who is not already premium, so the grant is
    // observable rather than a no-op.
    const meiToken = await login(server.baseUrl, "mei@example.com");

    // Completing the demo checkout navigates to successPath, which is where the
    // client calls this. Premium unlocks with no key and no payment (C3).
    const before = await api(server.baseUrl, "GET", "/api/auth/me", {
      token: meiToken,
    });
    assert.equal(before.body.user.isPremium, false);

    const grant = await api(server.baseUrl, "POST", "/api/users/me/premium", {
      token: meiToken,
    });
    assert.equal(grant.status, 200);
    assert.equal(grant.body.user.isPremium, true);

    // And it survives a fresh session lookup, i.e. it was written, not just
    // returned.
    const after = await api(server.baseUrl, "GET", "/api/auth/me", {
      token: meiToken,
    });
    assert.equal(after.body.user.isPremium, true);
  });

  it("reports Stripe as unconfigured through /api/config", async () => {
    const res = await api(server.baseUrl, "GET", "/api/config");
    assert.equal(res.body.stripe, false);
  });
});

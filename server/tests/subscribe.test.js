import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import { api, startServer } from "./helpers.js";

// Runs with no Mailchimp or SendGrid key (helpers.js clears them), so this is
// the demo path. D6 was that the old route fetched an undefined Mailchimp host
// with no key and failed; D7 was that it logged the subscriber's name and
// email. Both are held here — the second using the server's captured output.
describe("newsletter subscribe (demo mode, no keys)", () => {
  let server;

  before(async () => {
    server = await startServer();
  });
  after(async () => server.stop());

  it("rejects a submission missing fields", async () => {
    const res = await api(server.baseUrl, "POST", "/subscribe", {
      body: { email: "someone@example.com" },
    });
    assert.equal(res.status, 400);
  });

  it("succeeds with no key rather than failing (D6)", async () => {
    const res = await api(server.baseUrl, "POST", "/subscribe", {
      body: { firstName: "Nils", lastName: "Okonkwo", email: "nils@example.com" },
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.mode, "demo");
  });

  it("records the subscriber locally", async () => {
    await api(server.baseUrl, "POST", "/subscribe", {
      body: { firstName: "Rosa", lastName: "Delgado", email: "rosa@example.com" },
    });
    // Subscribing again updates rather than erroring on the unique email — the
    // subscriber is stored.
    const again = await api(server.baseUrl, "POST", "/subscribe", {
      body: { firstName: "Rosa", lastName: "Delgado-Marsh", email: "rosa@example.com" },
    });
    assert.equal(again.status, 200);
  });

  it("shows the real Mailchimp and SendGrid calls, address masked", async () => {
    const res = await api(server.baseUrl, "POST", "/subscribe", {
      body: { firstName: "Ines", lastName: "Vasquez", email: "ines@example.com" },
    });

    assert.match(
      res.body.request.mailchimp.endpoint,
      /api\.mailchimp\.com\/3\.0\/lists\/.*\/members$/
    );
    assert.equal(res.body.request.sendgrid.endpoint, "POST https://api.sendgrid.com/v3/mail/send");

    // The panel is redacted: the masked form is present, the raw address is not.
    assert.equal(res.body.request.mailchimp.params.email_address, "i***@example.com");
    assert.ok(
      !res.text.includes("ines@example.com"),
      "the full address must not appear in the response"
    );
  });

  it("never writes a raw email to the server log (D7)", async () => {
    const secret = "verysecret.person@example.com";
    await api(server.baseUrl, "POST", "/subscribe", {
      body: { firstName: "Very", lastName: "Secret", email: secret },
    });

    const log = server.output.join("");
    assert.ok(!log.includes(secret), "the raw address must never be logged");
    // What the log does carry is the masked form, proving the line ran.
    assert.ok(
      log.includes("v***@example.com"),
      "the redacted address is what appears instead"
    );
  });

  it("reports mailchimp and sendgrid as unconfigured via /api/config", async () => {
    const res = await api(server.baseUrl, "GET", "/api/config");
    assert.equal(res.body.mailchimp, false);
    assert.equal(res.body.sendgrid, false);
  });
});

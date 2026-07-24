import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import { api, login, startServer } from "./helpers.js";

describe("authentication", () => {
  let server;

  before(async () => {
    server = await startServer();
  });
  after(async () => server.stop());

  it("registers a new account", async () => {
    const res = await api(server.baseUrl, "POST", "/api/auth/signup", {
      body: {
        firstName: "Nils",
        lastName: "Okonkwo",
        email: "nils@example.com",
        password: "password123",
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, "nils@example.com");
    assert.equal(res.body.user.isAdmin, false, "new accounts are not admins");
    assert.equal(res.body.user.isPremium, false, "new accounts are not premium");
  });

  it("never returns the password hash", async () => {
    const res = await api(server.baseUrl, "POST", "/api/auth/signup", {
      body: {
        firstName: "Ines",
        lastName: "Vasquez",
        email: "ines@example.com",
        password: "password123",
      },
    });

    assert.equal(res.status, 201);
    assert.ok(
      !("passwordHash" in res.body.user),
      "the hash must not leave the server"
    );
    assert.ok(
      !res.text.includes("password123"),
      "the password must not be echoed back"
    );
  });

  it("rejects a duplicate email", async () => {
    const body = {
      firstName: "Ada",
      lastName: "Duplicate",
      email: "ada@example.com",
      password: "password123",
    };
    const res = await api(server.baseUrl, "POST", "/api/auth/signup", { body });
    assert.equal(res.status, 409);
  });

  it("rejects a password under six characters", async () => {
    const res = await api(server.baseUrl, "POST", "/api/auth/signup", {
      body: {
        firstName: "Too",
        lastName: "Short",
        email: "short@example.com",
        password: "abc",
      },
    });
    assert.equal(res.status, 400);
  });

  it("issues a token for correct credentials", async () => {
    const res = await api(server.baseUrl, "POST", "/api/auth/login", {
      body: { email: "ada@example.com", password: "password123" },
    });

    assert.equal(res.status, 200);
    assert.ok(res.body.token, "a token is returned");
    assert.equal(res.body.user.isAdmin, true, "ada is the seeded administrator");
  });

  it("refuses a wrong password", async () => {
    const res = await api(server.baseUrl, "POST", "/api/auth/login", {
      body: { email: "ada@example.com", password: "not-the-password" },
    });
    assert.equal(res.status, 401);
  });

  it("answers identically for an unknown address", async () => {
    const wrongPassword = await api(server.baseUrl, "POST", "/api/auth/login", {
      body: { email: "ada@example.com", password: "not-the-password" },
    });
    const noSuchUser = await api(server.baseUrl, "POST", "/api/auth/login", {
      body: { email: "nobody@example.com", password: "not-the-password" },
    });

    // Otherwise the response tells an attacker which addresses are registered.
    assert.equal(wrongPassword.status, noSuchUser.status);
    assert.deepEqual(wrongPassword.body, noSuchUser.body);
  });

  it("restores a session from a token", async () => {
    // D12: the Firebase client read auth.currentUser synchronously, so a page
    // refresh bounced a signed-in user to /login. This is the endpoint that
    // lets the client resolve who it is before deciding to redirect.
    const token = await login(server.baseUrl, "ravi@example.com");
    const res = await api(server.baseUrl, "GET", "/api/auth/me", { token });

    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, "ravi@example.com");
  });

  it("rejects a token signed with the wrong secret", async () => {
    // Signed with a valid structure but a different secret — the check has to
    // be the signature, not the shape.
    const forged =
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
      "eyJzdWIiOiJhbnlvbmUiLCJpYXQiOjE3MDAwMDAwMDB9." +
      "ZmFrZS1zaWduYXR1cmUtdGhhdC13aWxsLW5vdC12ZXJpZnk";

    const res = await api(server.baseUrl, "GET", "/api/auth/me", {
      token: forged,
    });
    assert.equal(res.status, 401);
  });

  it("rejects a missing token", async () => {
    const res = await api(server.baseUrl, "GET", "/api/auth/me");
    assert.equal(res.status, 401);
  });
});

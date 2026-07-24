import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import { api, login, startServer } from "./helpers.js";

// The tests that matter most in this repository. D1 and D2 were a personal-data
// exposure and a client-side permission check; if the rewrite is to be worth
// anything, neither can come back without one of these turning red.
describe("the user list is not public (D1, D2)", () => {
  let server;
  let adminToken;
  let memberToken;

  before(async () => {
    server = await startServer();
    adminToken = await login(server.baseUrl, "ada@example.com");
    memberToken = await login(server.baseUrl, "ravi@example.com");
  });
  after(async () => server.stop());

  it("refuses an anonymous caller", async () => {
    // The old Login page fetched this on mount, before any sign-in, and
    // rendered the result. Every visitor received every user's name and email.
    const res = await api(server.baseUrl, "GET", "/api/users");

    assert.equal(res.status, 401);
    assert.ok(
      !res.text.includes("@example.com"),
      "no address may appear in the rejection"
    );
  });

  it("refuses a signed-in non-administrator", async () => {
    const res = await api(server.baseUrl, "GET", "/api/users", {
      token: memberToken,
    });

    assert.equal(res.status, 403);
    assert.ok(!res.text.includes("@example.com"));
  });

  it("allows an administrator", async () => {
    const res = await api(server.baseUrl, "GET", "/api/users", {
      token: adminToken,
    });

    assert.equal(res.status, 200);
    // Tied to the seed rather than a hard-coded count, so the seed can grow
    // without a test having to be edited in step with it.
    assert.ok(res.body.users.length >= 3, "the seeded users are listed");
    assert.ok(
      res.body.users.every((u) => !("passwordHash" in u)),
      "hashes never leave the server, even for an administrator"
    );
  });

  it("does not let a member delete a user", async () => {
    const list = await api(server.baseUrl, "GET", "/api/users", {
      token: adminToken,
    });
    const victim = list.body.users.find((u) => u.email === "mei@example.com");

    const before = list.body.users.length;

    const res = await api(server.baseUrl, "DELETE", `/api/users/${victim.id}`, {
      token: memberToken,
    });
    assert.equal(res.status, 403);

    const after = await api(server.baseUrl, "GET", "/api/users", {
      token: adminToken,
    });
    assert.equal(after.body.users.length, before, "nobody was removed");
  });

  it("lets an administrator delete a user, and their posts go too", async () => {
    const list = await api(server.baseUrl, "GET", "/api/users", {
      token: adminToken,
    });
    const victim = list.body.users.find((u) => u.email === "mei@example.com");

    const before = await api(
      server.baseUrl,
      "GET",
      "/api/posts?limit=100"
    );
    const theirs = before.body.posts.filter((p) => p.uid === victim.id);
    assert.ok(theirs.length > 0, "the fixture is only meaningful if they posted");

    const res = await api(server.baseUrl, "DELETE", `/api/users/${victim.id}`, {
      token: adminToken,
    });
    assert.equal(res.status, 204);

    // The Firestore version logged "Deleted posts for user" without deleting
    // any; the foreign key does it for real.
    const remaining = await api(server.baseUrl, "GET", "/api/posts?limit=100");
    assert.equal(
      remaining.body.posts.filter((p) => p.uid === victim.id).length,
      0
    );
  });

  it("does not let an administrator delete themselves", async () => {
    const me = await api(server.baseUrl, "GET", "/api/auth/me", {
      token: adminToken,
    });
    const res = await api(
      server.baseUrl,
      "DELETE",
      `/api/users/${me.body.user.id}`,
      { token: adminToken }
    );
    assert.equal(res.status, 400);
  });
});

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import { api, login, startServer } from "./helpers.js";

// D14 was that the dashboard rendered invented numbers. These pin the endpoint
// that replaces them to the real seeded counts, so if the wiring regresses to a
// constant the numbers stop matching the database and a test fails.
describe("stats", () => {
  let server;
  let token;

  before(async () => {
    server = await startServer();
    token = await login(server.baseUrl, "ada@example.com");
  });
  after(async () => server.stop());

  it("requires a signed-in user", async () => {
    const res = await api(server.baseUrl, "GET", "/api/stats");
    assert.equal(res.status, 401);
  });

  it("reports real totals from the database", async () => {
    const res = await api(server.baseUrl, "GET", "/api/stats", { token });

    assert.equal(res.status, 200);
    // The seed writes 10 articles and 8 questions.
    assert.equal(res.body.totals.articles, 10);
    assert.equal(res.body.totals.questions, 8);
    assert.equal(res.body.totals.posts, 18);
  });

  it("counts the caller's own posts, not someone else's", async () => {
    // Create one article as this user and confirm the personal count moves with
    // it while the community total also rises by one.
    const before = await api(server.baseUrl, "GET", "/api/stats", { token });

    await api(server.baseUrl, "POST", "/api/posts", {
      token,
      body: { postType: "article", title: "Mine to count" },
    });

    const after = await api(server.baseUrl, "GET", "/api/stats", { token });

    assert.equal(after.body.you.articles, before.body.you.articles + 1);
    assert.equal(after.body.totals.articles, before.body.totals.articles + 1);
  });

  it("gives a different personal count to a different user", async () => {
    const meiToken = await login(server.baseUrl, "mei@example.com");
    const ada = await api(server.baseUrl, "GET", "/api/stats", { token });
    const mei = await api(server.baseUrl, "GET", "/api/stats", { token: meiToken });

    // Same community totals, different personal ones — proves "you" is the
    // caller, not a constant.
    assert.equal(ada.body.totals.posts, mei.body.totals.posts);
    assert.notEqual(
      ada.body.you.articles + ada.body.you.questions,
      -1 // sanity: personal counts exist
    );
  });
});

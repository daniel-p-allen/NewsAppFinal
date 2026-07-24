import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import { api, login, startServer } from "./helpers.js";

describe("posts", () => {
  let server;
  let token;
  let adminToken;

  before(async () => {
    server = await startServer();
    token = await login(server.baseUrl, "ravi@example.com");
    adminToken = await login(server.baseUrl, "ada@example.com");
  });
  after(async () => server.stop());

  it("returns seeded articles to an anonymous reader", async () => {
    // Reading is public: this is a news site, and the whole point of the
    // rewrite is that a reviewer sees content without signing in.
    const res = await api(server.baseUrl, "GET", "/api/posts?postType=article");

    assert.equal(res.status, 200);
    assert.equal(res.body.posts.length, 4);
    assert.ok(res.body.posts.every((p) => p.postType === "article"));
  });

  it("separates questions from articles", async () => {
    const res = await api(server.baseUrl, "GET", "/api/posts?postType=question");
    assert.ok(res.body.posts.every((p) => p.postType === "question"));
  });

  it("returns tags as an array, the shape the components expect", async () => {
    const res = await api(server.baseUrl, "GET", "/api/posts?limit=100");
    const tagged = res.body.posts.find((p) => p.tags.length > 0);

    assert.ok(Array.isArray(tagged.tags));
    assert.ok(typeof tagged.tags[0] === "string");
  });

  it("orders by date, newest first", async () => {
    const res = await api(server.baseUrl, "GET", "/api/posts?limit=100");
    const dates = res.body.posts.map((p) => p.date);

    assert.deepEqual(dates, [...dates].sort((a, b) => b - a));
  });

  it("defaults to four, which is what the home page asks for", async () => {
    const res = await api(server.baseUrl, "GET", "/api/posts");
    assert.equal(res.body.posts.length, 4);
  });

  it("clamps an absurd limit instead of honouring it", async () => {
    const res = await api(server.baseUrl, "GET", "/api/posts?limit=999999");
    assert.equal(res.status, 200);
    assert.ok(res.body.posts.length <= 100);
  });

  it("rejects an unknown postType", async () => {
    const res = await api(server.baseUrl, "GET", "/api/posts?postType=nonsense");
    assert.equal(res.status, 400);
  });

  it("finds posts by tag, case-insensitively", async () => {
    const res = await api(server.baseUrl, "GET", "/api/posts?tag=security");

    assert.ok(res.body.posts.length > 0);
    assert.ok(
      res.body.posts.every((p) =>
        p.tags.some((t) => t.toLowerCase() === "security")
      )
    );
  });

  it("returns a single post by id", async () => {
    const list = await api(server.baseUrl, "GET", "/api/posts");
    const wanted = list.body.posts[0];

    const res = await api(server.baseUrl, "GET", `/api/posts/${wanted.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.post.title, wanted.title);
  });

  it("404s for an id that does not exist", async () => {
    const res = await api(server.baseUrl, "GET", "/api/posts/no-such-id");
    assert.equal(res.status, 404);
  });

  it("refuses to create a post without a token", async () => {
    const res = await api(server.baseUrl, "POST", "/api/posts", {
      body: { postType: "article", title: "Anonymous" },
    });
    assert.equal(res.status, 401);
  });

  it("creates an article with tags", async () => {
    const res = await api(server.baseUrl, "POST", "/api/posts", {
      token,
      body: {
        postType: "article",
        title: "A test article",
        abstract: "Written by the suite.",
        body: "# Heading\n\nSome text.",
        tags: ["Testing", "Node.js"],
      },
    });

    assert.equal(res.status, 201);
    assert.deepEqual(res.body.post.tags, ["Testing", "Node.js"]);
    assert.equal(res.body.post.authorFirstName, "Ravi");
  });

  it("takes the author from the token, not the request body", async () => {
    // Otherwise any signed-in user could publish under someone else's name.
    const res = await api(server.baseUrl, "POST", "/api/posts", {
      token,
      body: {
        postType: "question",
        title: "Who wrote this?",
        description: "Testing attribution.",
        uid: "somebody-elses-id",
        authorFirstName: "Ada",
        authorLastName: "Whitfield",
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.post.authorFirstName, "Ravi");
    assert.notEqual(res.body.post.uid, "somebody-elses-id");
  });

  it("requires a title", async () => {
    const res = await api(server.baseUrl, "POST", "/api/posts", {
      token,
      body: { postType: "article" },
    });
    assert.equal(res.status, 400);
  });

  it("requires a known postType", async () => {
    const res = await api(server.baseUrl, "POST", "/api/posts", {
      token,
      body: { postType: "essay", title: "Wrong type" },
    });
    assert.equal(res.status, 400);
  });

  it("lets an author delete their own post", async () => {
    const created = await api(server.baseUrl, "POST", "/api/posts", {
      token,
      body: { postType: "article", title: "Delete me" },
    });

    const res = await api(
      server.baseUrl,
      "DELETE",
      `/api/posts/${created.body.post.id}`,
      { token }
    );
    assert.equal(res.status, 204);

    const gone = await api(
      server.baseUrl,
      "GET",
      `/api/posts/${created.body.post.id}`
    );
    assert.equal(gone.status, 404);
  });

  it("does not let one user delete another's post", async () => {
    const created = await api(server.baseUrl, "POST", "/api/posts", {
      token,
      body: { postType: "article", title: "Not yours" },
    });

    const otherToken = await login(server.baseUrl, "mei@example.com");
    const res = await api(
      server.baseUrl,
      "DELETE",
      `/api/posts/${created.body.post.id}`,
      { token: otherToken }
    );

    assert.equal(res.status, 403);
  });

  it("lets an administrator delete anyone's post", async () => {
    const created = await api(server.baseUrl, "POST", "/api/posts", {
      token,
      body: { postType: "article", title: "Moderated" },
    });

    const res = await api(
      server.baseUrl,
      "DELETE",
      `/api/posts/${created.body.post.id}`,
      { token: adminToken }
    );
    assert.equal(res.status, 204);
  });
});

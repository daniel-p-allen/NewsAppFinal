import { vi } from "vitest";

// The client's boundary with the server is HTTP, so that is where these tests
// stand: global fetch is replaced with something that answers the same shapes
// the real API returns. No component or module is restructured to be testable,
// and the API's own behaviour is covered separately by server/tests, which
// drive the real process.
export function mockApi(routes) {
  const calls = [];

  const fetchMock = vi.fn(async (path, options = {}) => {
    const method = options.method || "GET";
    calls.push({ method, path });

    // Longest pattern first, so "/api/posts?postType=article" can override the
    // more general "/api/posts".
    const key = Object.keys(routes)
      .filter((pattern) => `${method} ${path}`.startsWith(pattern))
      .sort((a, b) => b.length - a.length)[0];

    if (!key) {
      return new Response(JSON.stringify({ error: "Not mocked" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const handler = routes[key];
    const result = typeof handler === "function" ? handler() : handler;
    const { status = 200, body = {} } = result;

    return new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  });

  vi.stubGlobal("fetch", fetchMock);
  return { calls, fetchMock };
}

export const seededArticles = [
  {
    id: "a1",
    postType: "article",
    title: "Why your SQLite database is probably fast enough",
    abstract: "A look at where the real limits sit.",
    authorFirstName: "Ada",
    authorLastName: "Whitfield",
    tags: ["SQLite"],
    date: 1_700_000_000_000,
  },
  {
    id: "a2",
    postType: "article",
    title: "Authorization belongs on the server",
    abstract: "A field the browser can edit is not a permission check.",
    authorFirstName: "Ravi",
    authorLastName: "Chandrasekaran",
    tags: ["Security"],
    date: 1_600_000_000_000,
  },
];

export const demoUser = {
  id: "u1",
  firstName: "Ravi",
  lastName: "Chandrasekaran",
  email: "ravi@example.com",
  isPremium: false,
  isAdmin: false,
};

export const adminUser = { ...demoUser, id: "u0", email: "ada@example.com", isAdmin: true };

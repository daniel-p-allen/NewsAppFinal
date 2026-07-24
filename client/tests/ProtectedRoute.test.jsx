import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { demoUser, mockApi } from "./helpers.jsx";

// D12 is the reason this file exists.
//
// The old ProtectedRoute read auth.currentUser synchronously. Firebase
// restores a session over the network, so on a page refresh that value was
// still null when the check ran, and a signed-in user was redirected to
// /login. The distinction being tested is that "not resolved yet" must never
// be treated as "not signed in".
describe("ProtectedRoute", () => {
  beforeEach(() => {
    // Each test gets a fresh module registry, because the session lives in
    // module state exactly as Firebase's did.
    vi.resetModules();
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function renderRoute() {
    const { default: ProtectedRoute } = await import(
      "../src/components/ProtectedRoute.jsx"
    );

    return render(
      <MemoryRouter initialEntries={["/private"]}>
        <Routes>
          <Route
            path="/private"
            element={
              <ProtectedRoute>
                <p>Secret content</p>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    );
  }

  it("keeps a signed-in user on the page across a refresh", async () => {
    // A refresh is exactly this: a stored token, no in-memory state, and a
    // round trip to find out who it belongs to.
    localStorage.setItem("devdeakin.token", "a-valid-token");
    mockApi({ "GET /api/auth/me": { body: { user: demoUser } } });

    await renderRoute();

    await waitFor(() =>
      expect(screen.getByText("Secret content")).toBeInTheDocument()
    );
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
  });

  it("does not redirect before the session has resolved", async () => {
    localStorage.setItem("devdeakin.token", "a-valid-token");

    // A request that never settles, so the component is observed mid-flight —
    // the precise moment the old code got wrong.
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));

    await renderRoute();

    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
  });

  it("redirects a visitor with no token", async () => {
    mockApi({});
    await renderRoute();

    await waitFor(() =>
      expect(screen.getByText("Login page")).toBeInTheDocument()
    );
    expect(screen.queryByText("Secret content")).not.toBeInTheDocument();
  });

  it("redirects when the stored token is rejected", async () => {
    localStorage.setItem("devdeakin.token", "an-expired-token");
    mockApi({ "GET /api/auth/me": { status: 401, body: { error: "Sign in required." } } });

    await renderRoute();

    await waitFor(() =>
      expect(screen.getByText("Login page")).toBeInTheDocument()
    );
    // A rejected token is discarded rather than retried on every request.
    expect(localStorage.getItem("devdeakin.token")).toBeNull();
  });
});

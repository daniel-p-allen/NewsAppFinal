import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { demoUser, mockApi } from "./helpers.jsx";

// The premium dashboard was reachable by URL by any logged-in user — the nav
// only hid the link. PremiumRoute enforces it, so these check the gate holds.
describe("PremiumRoute", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());

  async function renderGated() {
    const { default: PremiumRoute } = await import(
      "../src/components/PremiumRoute.jsx"
    );
    return render(
      <MemoryRouter initialEntries={["/premium/dashboard"]}>
        <Routes>
          <Route
            path="/premium/dashboard"
            element={
              <PremiumRoute>
                <p>Premium content</p>
              </PremiumRoute>
            }
          />
          <Route path="/plans" element={<p>Plans page</p>} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    );
  }

  it("sends a signed-in non-premium user to the plans page", async () => {
    localStorage.setItem("devdeakin.token", "t");
    mockApi({ "GET /api/auth/me": { body: { user: demoUser } } });
    await renderGated();

    await waitFor(() =>
      expect(screen.getByText("Plans page")).toBeInTheDocument()
    );
    expect(screen.queryByText("Premium content")).not.toBeInTheDocument();
  });

  it("lets a premium user through", async () => {
    localStorage.setItem("devdeakin.token", "t");
    mockApi({
      "GET /api/auth/me": { body: { user: { ...demoUser, isPremium: true } } },
    });
    await renderGated();

    await waitFor(() =>
      expect(screen.getByText("Premium content")).toBeInTheDocument()
    );
  });

  it("sends an anonymous visitor to login", async () => {
    mockApi({});
    await renderGated();

    await waitFor(() =>
      expect(screen.getByText("Login page")).toBeInTheDocument()
    );
  });
});

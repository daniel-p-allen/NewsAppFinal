import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { adminUser, demoUser, mockApi } from "./helpers.jsx";

// The nav must reflect who is signed in — the reported bug was that it showed
// "Login" while you were logged in, with no way to log out and no route to
// admin tools.
describe("NavBar", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());

  async function renderNav() {
    const { default: NavBar } = await import("../src/components/NavBar.jsx");
    return render(
      <MemoryRouter>
        <NavBar />
      </MemoryRouter>
    );
  }

  it("shows Login when signed out, and no account menu", async () => {
    mockApi({});
    await renderNav();

    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument()
    );
    expect(screen.queryByText("Log out")).not.toBeInTheDocument();
    expect(screen.queryByText("Premium")).not.toBeInTheDocument();
  });

  it("replaces Login with the user's name when signed in", async () => {
    localStorage.setItem("devdeakin.token", "t");
    mockApi({ "GET /api/auth/me": { body: { user: demoUser } } });
    await renderNav();

    await waitFor(() =>
      expect(screen.getByText(/Ravi/)).toBeInTheDocument()
    );
    // No stray "Login" link once you are in.
    expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
    // Non-premium, non-admin: no Premium link, no admin link.
    expect(screen.queryByText("Premium")).not.toBeInTheDocument();
  });

  it("shows Premium and Manage users to a premium admin", async () => {
    localStorage.setItem("devdeakin.token", "t");
    mockApi({ "GET /api/auth/me": { body: { user: { ...adminUser, isPremium: true } } } });
    await renderNav();

    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Premium" })).toBeInTheDocument()
    );
    // The account menu is collapsed until opened; open it. adminUser inherits
    // firstName "Ravi" from the shared demoUser fixture.
    await userEvent.click(screen.getByRole("button", { name: /Ravi/ }));
    expect(
      screen.getByRole("link", { name: "Manage users" })
    ).toHaveAttribute("href", "/admin/users");
    expect(screen.getByText("Log out")).toBeInTheDocument();
  });
});

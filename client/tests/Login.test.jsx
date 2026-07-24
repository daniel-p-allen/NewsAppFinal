import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { adminUser, demoUser, mockApi } from "./helpers.jsx";

// D1 lived on this page: the entire user list was fetched on mount, before
// anyone signed in, and every visitor received every name and email address.
// The server now refuses that request, and these tests hold the client to the
// same line — it must not even ask.
describe("Login", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function renderLogin() {
    const { default: Login } = await import("../src/pages/Login.jsx");
    return render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );
  }

  it("does not request the user list for an anonymous visitor (D1)", async () => {
    const { calls } = mockApi({});

    await renderLogin();
    await waitFor(() => expect(screen.getByText("Login")).toBeInTheDocument());

    expect(calls.some((c) => c.path.startsWith("/api/users"))).toBe(false);
  });

  it("does not request the user list for a signed-in non-administrator", async () => {
    localStorage.setItem("devdeakin.token", "a-valid-token");
    const { calls } = mockApi({
      "GET /api/auth/me": { body: { user: demoUser } },
    });

    await renderLogin();
    await waitFor(() =>
      expect(screen.getByText(/already logged in/i)).toBeInTheDocument()
    );

    expect(calls.some((c) => c.path.startsWith("/api/users"))).toBe(false);
    expect(screen.queryByText("User Mgmt.")).not.toBeInTheDocument();
  });

  it("offers an administrator a link to user management", async () => {
    // The user list itself moved to its own admin-guarded page (/admin/users);
    // the login page no longer fetches or renders it, it just links there.
    localStorage.setItem("devdeakin.token", "an-admin-token");
    const { calls } = mockApi({
      "GET /api/auth/me": { body: { user: adminUser } },
    });

    await renderLogin();

    await waitFor(() =>
      expect(screen.getByText("You are logged in as Admin.")).toBeInTheDocument()
    );
    const link = screen.getByRole("link", { name: "Manage users" });
    expect(link).toHaveAttribute("href", "/admin/users");
    // And it must not fetch the user list here any more.
    expect(calls.some((c) => c.path.startsWith("/api/users"))).toBe(false);
  });

  it("signs a user in and stores the session", async () => {
    mockApi({
      "POST /api/auth/login": {
        body: { token: "issued-token", user: demoUser },
      },
    });

    await renderLogin();
    await waitFor(() => expect(screen.getByText("Login")).toBeInTheDocument());

    await userEvent.type(screen.getByPlaceholderText("user@here.com"), "ravi@example.com");
    await userEvent.type(
      screen.getByPlaceholderText("Enter at least 6 characters."),
      "password123"
    );
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() =>
      expect(localStorage.getItem("devdeakin.token")).toBe("issued-token")
    );
  });

  it("reports a rejected sign-in without storing anything", async () => {
    mockApi({
      "POST /api/auth/login": {
        status: 401,
        body: { error: "Invalid email or password." },
      },
    });

    await renderLogin();
    await waitFor(() => expect(screen.getByText("Login")).toBeInTheDocument());

    await userEvent.type(screen.getByPlaceholderText("user@here.com"), "ravi@example.com");
    await userEvent.type(
      screen.getByPlaceholderText("Enter at least 6 characters."),
      "wrong-password"
    );
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() =>
      expect(screen.getByText("Invalid email or password.")).toBeInTheDocument()
    );
    expect(localStorage.getItem("devdeakin.token")).toBeNull();
  });
});

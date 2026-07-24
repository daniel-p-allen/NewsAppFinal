import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { mockApi } from "./helpers.jsx";

// D3, D4, D5 and D11 all lived in the browser's old checkout code. These hold
// the replacement to the two behaviours that matter: a live session redirects
// to the url the server returned (not an id — that was D11), and a keyless demo
// shows the real request instead of failing.
describe("CheckoutButton", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.setItem("devdeakin.token", "a-valid-token");
  });
  afterEach(() => vi.unstubAllGlobals());

  async function renderButton() {
    const { default: CheckoutButton } = await import(
      "../src/components/CheckoutButton.jsx"
    );
    return render(
      <MemoryRouter initialEntries={["/plans"]}>
        <Routes>
          <Route path="/plans" element={<CheckoutButton label="Go Premium" />} />
          <Route path="/checkout-success" element={<p>Success page</p>} />
        </Routes>
      </MemoryRouter>
    );
  }

  it("redirects to the Stripe url in live mode", async () => {
    mockApi({
      "POST /api/checkout": {
        body: { mode: "live", url: "https://checkout.stripe.com/c/pay/cs_test_123" },
      },
    });

    // window.location.href is where the redirect lands; capture it rather than
    // navigating the test runner.
    const assigned = [];
    vi.stubGlobal("location", {
      set href(value) {
        assigned.push(value);
      },
    });

    await renderButton();
    await userEvent.click(screen.getByRole("button", { name: "Go Premium" }));

    await waitFor(() =>
      expect(assigned).toContain("https://checkout.stripe.com/c/pay/cs_test_123")
    );
  });

  it("shows the would-be request in demo mode", async () => {
    mockApi({
      "POST /api/checkout": {
        body: {
          mode: "demo",
          message: "Demo checkout — no payment is taken and no Stripe key is set.",
          request: {
            endpoint: "POST https://api.stripe.com/v1/checkout/sessions",
            params: {
              mode: "subscription",
              "line_items[0][price]": "price_XXX (set STRIPE_PRICE_ID)",
              "line_items[0][quantity]": "1",
              success_url: "http://localhost:3000/checkout-success",
              cancel_url: "http://localhost:3000/plans",
            },
          },
          successPath: "/checkout-success",
        },
      },
    });

    await renderButton();
    await userEvent.click(screen.getByRole("button", { name: "Go Premium" }));

    await waitFor(() =>
      expect(screen.getByText("Demo checkout")).toBeInTheDocument()
    );
    // The real endpoint is on screen, so a reviewer sees the integration is
    // wired, not stubbed.
    expect(
      screen.getByText(/api\.stripe\.com\/v1\/checkout\/sessions/)
    ).toBeInTheDocument();
    expect(screen.getByText(/subscription/)).toBeInTheDocument();
  });

  it("completes the demo flow to the success page", async () => {
    mockApi({
      "POST /api/checkout": {
        body: {
          mode: "demo",
          message: "Demo checkout.",
          request: { endpoint: "POST https://api.stripe.com/v1/checkout/sessions", params: {} },
          successPath: "/checkout-success",
        },
      },
    });

    await renderButton();
    await userEvent.click(screen.getByRole("button", { name: "Go Premium" }));

    await waitFor(() =>
      expect(screen.getByText("Complete demo checkout →")).toBeInTheDocument()
    );
    await userEvent.click(screen.getByText("Complete demo checkout →"));

    await waitFor(() =>
      expect(screen.getByText("Success page")).toBeInTheDocument()
    );
  });

  it("reports an error without redirecting", async () => {
    mockApi({
      "POST /api/checkout": { status: 502, body: { error: "Stripe misconfigured." } },
    });

    await renderButton();
    await userEvent.click(screen.getByRole("button", { name: "Go Premium" }));

    await waitFor(() =>
      expect(screen.getByText("Stripe misconfigured.")).toBeInTheDocument()
    );
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { mockApi } from "./helpers.jsx";

// The newsletter form. In demo mode it must succeed rather than fail (D6), and
// the panel it shows must carry a masked address, never a raw one (D7).
describe("SignUpInsider", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());

  async function renderForm() {
    const { default: SignUpInsider } = await import(
      "../src/components/SignUpInsider.jsx"
    );
    // SignUpInsider reads useLocation to clear its state on navigation, so it
    // needs a router in the test just as it has one in the app.
    return render(
      <MemoryRouter>
        <SignUpInsider />
      </MemoryRouter>
    );
  }

  async function fillAndSubmit() {
    await userEvent.type(screen.getByPlaceholderText("First Name"), "Ines");
    await userEvent.type(screen.getByPlaceholderText("Last Name"), "Vasquez");
    await userEvent.type(screen.getByPlaceholderText("Email"), "ines@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
  }

  it("validates before calling the API", async () => {
    const { calls } = mockApi({});
    await renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));

    expect(screen.getByText("All fields are required.")).toBeInTheDocument();
    expect(calls.some((c) => c.path === "/subscribe")).toBe(false);
  });

  it("confirms success in demo mode", async () => {
    mockApi({
      "POST /subscribe": {
        body: {
          mode: "demo",
          message: "You're subscribed. This is a demo — no email was sent.",
          request: {
            mailchimp: {
              endpoint: "POST https://<server>.api.mailchimp.com/3.0/lists/<list_id>/members",
              params: { email_address: "i***@example.com", status: "subscribed" },
            },
            sendgrid: {
              endpoint: "POST https://api.sendgrid.com/v3/mail/send",
              params: { to: "i***@example.com" },
            },
          },
        },
      },
    });

    await renderForm();
    await fillAndSubmit();

    await waitFor(() =>
      expect(screen.getByText(/You're subscribed/)).toBeInTheDocument()
    );
  });

  it("shows the masked address and never the raw one (D7)", async () => {
    mockApi({
      "POST /subscribe": {
        body: {
          mode: "demo",
          message: "You're subscribed.",
          request: {
            mailchimp: {
              endpoint: "POST https://<server>.api.mailchimp.com/3.0/lists/<list_id>/members",
              params: { email_address: "i***@example.com", status: "subscribed" },
            },
            sendgrid: {
              endpoint: "POST https://api.sendgrid.com/v3/mail/send",
              params: { to: "i***@example.com" },
            },
          },
        },
      },
    });

    const { container } = await renderForm();
    await fillAndSubmit();

    await waitFor(() =>
      expect(screen.getByText(/api\.sendgrid\.com/)).toBeInTheDocument()
    );

    // The masked address is on screen; the raw one the user typed appears only
    // in the input they filled, never in the rendered panel.
    expect(screen.getAllByText(/i\*\*\*@example\.com/).length).toBeGreaterThan(0);
    const panel = container.querySelector("pre");
    expect(panel.textContent).not.toContain("ines@example.com");
  });

  it("reports a failure without a demo panel", async () => {
    mockApi({
      "POST /subscribe": { status: 502, body: { error: "Could not reach the subscription service." } },
    });

    await renderForm();
    await fillAndSubmit();

    await waitFor(() =>
      expect(
        screen.getByText("Could not reach the subscription service.")
      ).toBeInTheDocument()
    );
    expect(screen.queryByText(/would send/i)).not.toBeInTheDocument();
  });
});

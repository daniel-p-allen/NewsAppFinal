import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Footer from "../src/components/Footer";

// The CRA stub this replaces asserted on a "learn react" link that appears
// nowhere in the app, so `npm test` was red from the first commit (D10).
//
// Footer is the one component that touches neither Firebase nor Stripe, which
// makes it the honest smoke test for the toolchain itself: if this renders,
// Vite's JSX transform, jsdom, Testing Library and the jest-dom matchers are
// all wired up. Component tests with real data arrive at M3, once there is a
// backend to render against.
describe("Footer", () => {
  it("renders the site's navigation links", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/"
    );
    expect(screen.getByRole("link", { name: "Questions" })).toHaveAttribute(
      "href",
      "/find-question"
    );
    expect(screen.getByText("DEV@Deakin 2025")).toBeInTheDocument();
  });
});

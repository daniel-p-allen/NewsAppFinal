import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { mockApi, seededArticles } from "./helpers.jsx";

describe("FeaturedArticlesSection", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  async function renderSection() {
    const { default: FeaturedArticlesSection } = await import(
      "../src/components/FeaturedArticlesSection.jsx"
    );
    return render(
      <MemoryRouter>
        <FeaturedArticlesSection />
      </MemoryRouter>
    );
  }

  it("renders the articles the API returns", async () => {
    mockApi({ "GET /api/posts": { body: { posts: seededArticles } } });

    await renderSection();

    await waitFor(() =>
      expect(
        screen.getByText("Why your SQLite database is probably fast enough")
      ).toBeInTheDocument()
    );
    expect(
      screen.getByText("Authorization belongs on the server")
    ).toBeInTheDocument();
  });

  it("asks for four articles, the number the page shows", async () => {
    const { calls } = mockApi({
      "GET /api/posts": { body: { posts: seededArticles } },
    });

    await renderSection();
    await waitFor(() => expect(calls.length).toBeGreaterThan(0));

    // The ordering and the limit are the server's job now; what matters here
    // is that the component still asks for the same thing it used to.
    expect(calls[0].path).toContain("postType=article");
    expect(calls[0].path).toContain("limit=4");
  });

  it("shows the empty state rather than failing when there is nothing", async () => {
    mockApi({ "GET /api/posts": { body: { posts: [] } } });

    await renderSection();

    await waitFor(() =>
      expect(
        screen.getByText("No articles yet. Be the first to post!")
      ).toBeInTheDocument()
    );
  });

  it("renders the byline the API supplies", async () => {
    // Articles used to be saved without an author at all — ArticleForm never
    // wrote authorFirstName — so every article card had a blank byline. The
    // server fills it from the token now.
    mockApi({ "GET /api/posts": { body: { posts: seededArticles } } });

    await renderSection();

    await waitFor(() =>
      expect(screen.getByText(/Ada Whitfield/)).toBeInTheDocument()
    );
  });
});

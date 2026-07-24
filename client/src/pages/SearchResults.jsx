import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";

// Where the nav search box lands (it used to go nowhere — D15). Fetches the
// posts once and filters by title on the client; the data set is small and this
// keeps search working with no extra endpoint. Both articles and questions
// match, since the box says it searches both.
export default function SearchResults() {
  const [params] = useSearchParams();
  const q = (params.get("q") || "").trim();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listPosts({ limit: 100 })
      .then(({ posts }) => setPosts(posts))
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, []);

  const matches = useMemo(() => {
    if (!q) return [];
    const needle = q.toLowerCase();
    return posts.filter((p) => p.title?.toLowerCase().includes(needle));
  }, [posts, q]);

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold mb-1">Search</h1>
      <p className="text-gray-600 mb-6">
        {q ? (
          <>
            {matches.length} result{matches.length === 1 ? "" : "s"} for{" "}
            <span className="font-medium">“{q}”</span>
          </>
        ) : (
          "Type a term in the search box above."
        )}
      </p>

      {loading && <p className="text-gray-500">Loading…</p>}

      <ul className="space-y-3">
        {matches.map((p) => (
          <li key={p.id} className="border rounded p-4 bg-white">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`text-xs px-2 py-0.5 rounded ${
                  p.postType === "article"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-blue-100 text-blue-700"
                }`}
              >
                {p.postType}
              </span>
              <span className="text-sm text-gray-500">
                {p.authorFirstName} {p.authorLastName}
              </span>
            </div>
            {p.postType === "article" ? (
              <Link
                to={`/articles/${p.id}`}
                className="font-semibold text-blue-700 hover:underline"
              >
                {p.title}
              </Link>
            ) : (
              <Link to="/find-question" className="font-semibold text-blue-700 hover:underline">
                {p.title}
              </Link>
            )}
          </li>
        ))}
      </ul>

      {q && !loading && matches.length === 0 && (
        <p className="text-gray-500">Nothing matched. Try a different term.</p>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { api } from "../api";
import ArticleCard from "../components/ArticleCard";

// The full articles listing that "See all articles" now links to. The home
// page shows the four most recent through FeaturedArticlesSection; this shows
// them all, reusing the same ArticleCard so the two look identical.
export default function ArticlesList() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listPosts({ postType: "article", limit: 100 })
      .then(({ posts }) => setArticles(posts))
      .catch(() => setArticles([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold mb-6">All articles</h1>

      {loading && <p className="text-gray-500">Loading…</p>}
      {!loading && articles.length === 0 && (
        <p className="text-gray-500">No articles yet.</p>
      )}

      <div className="flex gap-6 flex-wrap">
        {articles.map((item) => (
          <ArticleCard key={item.id} {...item} />
        ))}
      </div>
    </div>
  );
}

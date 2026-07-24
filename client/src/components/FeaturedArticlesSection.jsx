import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import ArticleCard from "./ArticleCard";

// This section displays the four most recent article cards.
export default function FeaturedArticlesSection() {
  const [articles, setArticles] = useState([]);

  useEffect(() => {
    const fetchArticles = async () => {
      try {
        // The ordering and the limit of four moved to the server; the query
        // that expressed them here was a Firestore one.
        const { posts } = await api.listPosts({ postType: "article", limit: 4 });
        setArticles(posts);
      } catch (err) {
        console.error("Error fetching articles:", err);
      }
    };
    fetchArticles();
  }, []);

  if (!articles.length) {
    return <p className="text-gray-500">No articles yet. Be the first to post!</p>;
  }

  return (
    <section className="my-8 p-4">
      <h2 className="text-2xl font-bold mb-4">Featured Articles</h2>
      <div className="flex gap-6 flex-wrap">
        {articles.map((item) => (
          <ArticleCard key={item.id} {...item} />
        ))}
      </div>
      <Link
        to="/articles"
        className="inline-block mt-4 px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
      >
        See all articles
      </Link>
    </section>
  );
}

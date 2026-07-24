// src/pages/ArticleDetailPage.jsx
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../api";
import ReactMarkdown from "react-markdown";

// This page shows the full content of one article, including Markdown rendering.
export default function ArticleDetailPage() {
  const { id } = useParams(); // article ID from the URL
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        const { post } = await api.getPost(id);
        setArticle(post);
      } catch (err) {
        // A missing article is a 404, which arrives here as a thrown error;
        // the render below already handles article staying null.
        if (err.status !== 404) console.error("Error fetching article:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
  }, [id]);

  if (loading) return <p className="p-6">Loading...</p>;
  if (!article) return <p className="p-6">Article not found.</p>;

  return (
    <div className="p-6 max-w-3xl mx-auto bg-white rounded shadow">
      <h1 className="text-3xl font-bold mb-2">{article.title}</h1>
      <p className="text-gray-600 mb-4">{article.abstract}</p>
      {article.imageData && (
        <img
          src={article.imageData}
          alt="Article visual"
          className="mb-4 max-h-64 object-cover rounded"
        />
      )}
      <div className="prose max-w-none">
        <ReactMarkdown>{article.body}</ReactMarkdown>
      </div>
      <div className="mt-6 text-sm text-gray-500">
        Tags: {article.tags?.map((t) => `#${t}`).join(", ") || "None"}
      </div>
    </div>
  );
}

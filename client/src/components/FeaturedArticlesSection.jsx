import { useEffect, useState } from "react";
import { collection, query, orderBy, limit, getDocs, where } from "firebase/firestore";
import { db } from "../firebase";
import ArticleCard from "./ArticleCard";

// This section displays up to 3 recent article cards from Firestore
export default function FeaturedArticlesSection() {
  const [articles, setArticles] = useState([]);

  useEffect(() => {
    const fetchArticles = async () => {
      try {
        const q = query(
          collection(db, "articles"),
          where("postType", "==", "article"),
          orderBy("date", "desc"),
          limit(4)
        );
        const snap = await getDocs(q);
        setArticles(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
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
      <button className="mt-4 px-4 py-2 bg-gray-300 rounded">See all articles (inactive)</button>
    </section>
  );
}

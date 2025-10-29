import { useEffect, useState } from "react";
import { collection, query, orderBy, limit, getDocs, where } from "firebase/firestore";
import { db } from "../firebase";
import QuestionCard from "./QuestionCard";

// Displays recent questions on the homepage
export default function FeaturedQuestionsSection() {
  const [questions, setQuestions] = useState([]);

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const q = query(
          collection(db, "articles"),
          where("postType", "==", "question"),
          orderBy("date", "desc"),
          limit(4)
        );
        const snap = await getDocs(q);
        setQuestions(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error("Error fetching questions:", err);
      }
    };
    fetchQuestions();
  }, []);

  if (!questions.length) {
    return <p className="text-gray-500">No questions yet. Be the first to post!</p>;
  }

  return (
    <section className="my-8 p-4">
      <h2 className="text-2xl font-bold mb-4">Featured Questions</h2>
      <div className="flex gap-6 flex-wrap">
        {questions.map((q) => (
          <QuestionCard key={q.id} {...q} />
        ))}
      </div>
      <button className="mt-4 px-4 py-2 bg-gray-300 rounded">See all questions (inactive)</button>
    </section>
  );
}

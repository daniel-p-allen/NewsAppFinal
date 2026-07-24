// src/components/QuestionForm.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

export default function QuestionForm() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  // The separate lookup of the author's name is gone: the server reads it from
  // the token when the post is created, so the form no longer has to fetch a
  // profile before it can submit one.

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const tagsArray = tags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t !== "");

      await api.createPost({
        postType: "question",
        title,
        description,
        tags: tagsArray,
      });

      alert("Your question has been submitted and saved!");

      // Reset form
      setTitle("");
      setDescription("");
      setTags("");

      // Redirect to home
      navigate("/");
    } catch (err) {
      // An expired session gets a clear message and a route to fix it, rather
      // than the old generic "Check console." A real failure keeps the form.
      if (err.sessionExpired) {
        alert("Your session has expired. Please log in again.");
        navigate("/login");
      } else {
        alert(err.message || "Could not save your question. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block font-semibold mb-1">Title</label>
        <input
          type="text"
          className="w-full border border-gray-300 p-2 rounded"
          placeholder="Start your question with how, what, why, etc."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="block font-semibold mb-1">Describe your problem</label>
        <textarea
          className="w-full border border-gray-300 p-2 rounded"
          placeholder="Describe your problem"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={5}
          required
        ></textarea>
      </div>
      <div>
        <label className="block font-semibold mb-1">Tags</label>
        <input
          type="text"
          className="w-full border border-gray-300 p-2 rounded"
          placeholder="Add up to 3 tags (comma separated) e.g., Java, React"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className={`px-4 py-2 rounded flex items-center justify-center ${
          loading
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-gray-300 hover:bg-gray-400"
        }`}
      >
        {loading ? (
          <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
        ) : (
          "Post"
        )}
      </button>
    </form>
  );
}

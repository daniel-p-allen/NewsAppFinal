import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import ReactMarkdown from "react-markdown";

// We use the modern maintained wrapper @uiw/react-codemirror.
// This avoids peer dependency issues with React 19 that exist in react-codemirror2.
import CodeMirror from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";

// ArticleForm lets users create a new article and post it to the API.
export default function ArticleForm() {
  const [title, setTitle] = useState("");
  const [abstract, setAbstract] = useState("");
  const [body, setBody] = useState(""); // Markdown-enabled body
  const [tags, setTags] = useState("");
  const [imageData, setImageData] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const MAX_FILE_SIZE = 100 * 1024; // 100 KB

  // Validate image and convert to Base64 for storage
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.size > MAX_FILE_SIZE) {
      alert("Image too large! Please select a file under 100KB.");
      e.target.value = null;
      return;
    }
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageData(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit the article
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const tagsArray = tags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t !== "");

      // The author and the date are set by the server from the token, so they
      // are no longer sent. Previously this posted uid from the browser and
      // left the author's name off an article entirely, which is why article
      // cards showed a blank byline.
      await api.createPost({
        postType: "article",
        title,
        abstract,
        body, // Markdown text from CodeMirror
        tags: tagsArray,
        imageData,
      });

      alert("Your article has been submitted and saved!");

      // Reset form fields
      setTitle("");
      setAbstract("");
      setBody("");
      setTags("");
      setImageData("");

      navigate("/");
    } catch (err) {
      if (err.sessionExpired) {
        alert("Your session has expired. Please log in again.");
        navigate("/login");
      } else {
        alert(err.message || "Could not save your article. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Title input */}
      <div>
        <label className="block font-semibold mb-1">Title</label>
        <input
          type="text"
          className="w-full border border-gray-300 p-2 rounded"
          placeholder="Enter a descriptive title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>

      {/* Abstract input */}
      <div>
        <label className="block font-semibold mb-1">Abstract</label>
        <textarea
          className="w-full border border-gray-300 p-2 rounded"
          placeholder="Enter a 1-paragraph abstract"
          value={abstract}
          onChange={(e) => setAbstract(e.target.value)}
          rows={3}
          required
        ></textarea>
      </div>

      {/* Markdown editor for body */}
      <div>
        <label className="block font-semibold mb-1">Article Text (Markdown)</label>
        <div className="grid md:grid-cols-2 gap-4">
          {/* Editor (using @uiw/react-codemirror instead of react-codemirror2) */}
          <div className="border border-gray-300 rounded overflow-hidden">
            <CodeMirror
              value={body}
              height="200px"
              extensions={[markdown()]}
              onChange={(value) => setBody(value)}
            />
          </div>

          {/* Live preview rendered with react-markdown */}
          <div className="border border-gray-300 rounded p-3 bg-white">
            <h3 className="font-semibold mb-2">Preview</h3>
            <ReactMarkdown>{body || "Start typing to see preview…"}</ReactMarkdown>
          </div>
        </div>
      </div>

      {/* Tags */}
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

      {/* Image upload */}
      <div>
        <label className="block font-semibold mb-1">Upload Image (≤100KB)</label>
        <input type="file" accept="image/*" onChange={handleFileChange} />
        {imageData && (
          <img
            src={imageData}
            alt="preview"
            className="mt-2 max-h-40 object-cover border rounded"
          />
        )}
      </div>

      {/* Submit button */}
      <button
        type="submit"
        disabled={loading}
        className={`px-4 py-2 rounded ${
          loading
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-blue-600 text-white hover:bg-blue-700"
        }`}
      >
        {loading ? "Posting…" : "Post"}
      </button>
    </form>
  );
}

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Controlled as CodeMirror } from "react-codemirror2";

// Import CodeMirror styles and mode
import "codemirror/lib/codemirror.css";
import "codemirror/mode/markdown/markdown";
import "codemirror/theme/neo.css";

// PostEditor lets users write markdown and see a live preview
export default function PostEditor({ onSubmit }) {
  const [title, setTitle] = useState("");
  const [markdown, setMarkdown] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit?.({ title, body: markdown, type: "article" });
  };

  return (
    <div className="grid md:grid-cols-2 gap-6">
      {/* Editor side */}
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Enter title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full border border-gray-300 p-2 rounded mb-4"
          required
        />
        <div className="border border-gray-300 rounded overflow-hidden">
          <CodeMirror
            value={markdown}
            options={{
              mode: "markdown",
              theme: "neo",
              lineNumbers: true,
            }}
            onBeforeChange={(_, __, value) => setMarkdown(value)}
          />
        </div>
        <button
          type="submit"
          className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Publish
        </button>
      </form>

      {/* Preview side */}
      <div className="border border-gray-300 rounded p-4 bg-white">
        <h3 className="font-semibold mb-2">Preview</h3>
        <ReactMarkdown>{markdown || "Start typing to see preview…"}</ReactMarkdown>
      </div>
    </div>
  );
}

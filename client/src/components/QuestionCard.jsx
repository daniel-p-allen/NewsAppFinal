// QuestionCard.jsx
// Displays a single question preview in a card style.

export default function QuestionCard({ title, description, tags, authorFirstName, authorLastName }) {
  return (
    <div className="border p-4 w-64 bg-white shadow rounded">
      {/* Title and description */}
      <h3 className="text-lg font-semibold mb-1">{title}</h3>
      <p className="text-sm text-gray-600 mb-2 line-clamp-3">
        {description || "No description provided."}
      </p>

      {/* Tags */}
      {tags?.length > 0 && (
        <div className="flex gap-2 flex-wrap text-sm mb-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-1 bg-gray-200 rounded"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Author */}
      <hr className="my-2" />
      <p className="text-sm text-gray-600">
        ❓ {authorFirstName} {authorLastName}
      </p>
    </div>
  );
}

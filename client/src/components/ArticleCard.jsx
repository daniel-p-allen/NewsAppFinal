// src/components/ArticleCard.jsx
import { Link } from "react-router-dom";

// Displays a single article preview in a card style.
export default function ArticleCard({ id, title, abstract, authorFirstName, authorLastName, imageData }) {
  return (
    <Link to={`/articles/${id}`} className="block">
      <div className="border p-4 w-64 bg-white shadow rounded hover:shadow-md transition">
        {/* Image (if uploaded) */}
        <div className="h-32 bg-gray-200 mb-4 flex items-center justify-center overflow-hidden">
          {imageData ? (
            <img
              src={imageData}
              alt={title}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-sm text-gray-500">Article image</span>
          )}
        </div>

        {/* Title and abstract */}
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-sm text-gray-500 italic line-clamp-2">{abstract}</p>

        {/* Author */}
        <hr className="my-2" />
        <p className="text-sm text-gray-600">
          ✍ {authorFirstName} {authorLastName}
        </p>
      </div>
    </Link>
  );
}

import React, { useEffect, useState } from "react";
import { api } from "../api";

// Simple pie chart component using SVG arcs
function PieChart({ data, size = 220 }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  let angle = -90;

  const toPath = (cx, cy, r, startAngle, endAngle) => {
    const rad = (deg) => (Math.PI / 180) * deg;
    const start = {
      x: cx + r * Math.cos(rad(startAngle)),
      y: cy + r * Math.sin(rad(startAngle)),
    };
    const end = {
      x: cx + r * Math.cos(rad(endAngle)),
      y: cy + r * Math.sin(rad(endAngle)),
    };
    const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
    return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
  };

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {data.map((d, idx) => {
        const sweep = (d.value / total) * 360;
        const path = toPath(size / 2, size / 2, size / 2 - 2, angle, angle + sweep);
        const fill = d.color || `hsl(${(idx * 77) % 360},70%,50%)`;
        angle += sweep;
        return <path d={path} key={d.label} fill={fill} />;
      })}
    </svg>
  );
}

// D14 is fixed here: the figures were hardcoded constants (200/80/120/…);
// they are now real counts from GET /api/stats. The pie chart and tiles were
// always genuine components — only their data was invented.
export default function PremiumDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .stats()
      .then(setData)
      .catch((e) => setError(e.message || "Could not load statistics."));
  }, []);

  if (error) {
    return <p className="max-w-5xl mx-auto px-6 py-12 text-red-600">{error}</p>;
  }
  if (!data) {
    return <p className="max-w-5xl mx-auto px-6 py-12 text-gray-500">Loading…</p>;
  }

  const stats = {
    breakdown: [
      { label: "Questions", value: data.totals.questions, color: "#0b5fff" },
      { label: "Articles", value: data.totals.articles, color: "#10b981" },
    ],
    totals: {
      totalPosts: data.totals.posts,
      totalQuestions: data.totals.questions,
      totalArticles: data.totals.articles,
    },
    you: {
      yourQuestions: data.you.questions,
      yourArticles: data.you.articles,
    },
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 space-y-6">
      <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
      <p className="text-gray-600">
        Visualise activity across the community and your own contributions.
      </p>

      {/* Pie chart for overall breakdown */}
      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-1 border rounded-xl p-6 bg-white">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-semibold">Total Posts</h3>
            <span className="text-xl font-bold">{stats.totals.totalPosts}</span>
          </div>
          <PieChart data={stats.breakdown} />
          <div className="flex gap-4 mt-3 text-sm">
            {stats.breakdown.map((s) => (
              <div key={s.label} className="flex items-center gap-1">
                <span
                  className="w-3 h-3 rounded-full inline-block"
                  style={{ background: s.color }}
                ></span>
                {s.label}: {s.value}
              </div>
            ))}
          </div>
        </div>

        {/* Your personal stats */}
        <div className="flex-1 grid grid-cols-2 gap-4">
          <div className="border rounded-xl p-4 bg-white">
            <p className="text-sm text-gray-600">Your Questions</p>
            <p className="text-2xl font-bold">{stats.you.yourQuestions}</p>
          </div>
          <div className="border rounded-xl p-4 bg-white">
            <p className="text-sm text-gray-600">Your Articles</p>
            <p className="text-2xl font-bold">{stats.you.yourArticles}</p>
          </div>
          <div className="border rounded-xl p-4 bg-white">
            <p className="text-sm text-gray-600">All Questions</p>
            <p className="text-2xl font-bold">{stats.totals.totalQuestions}</p>
          </div>
          <div className="border rounded-xl p-4 bg-white">
            <p className="text-sm text-gray-600">All Articles</p>
            <p className="text-2xl font-bold">{stats.totals.totalArticles}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

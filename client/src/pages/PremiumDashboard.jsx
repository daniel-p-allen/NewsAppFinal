import React, { useMemo } from "react";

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

// Dashboard shows sample figures. They are not read from the database — see
// D14 in docs/DESIGN.md, which is a decision still open at M6.
export default function PremiumDashboard() {
  // Generate fake but plausible analytics for demonstration
  const stats = useMemo(() => {
    const totalPosts = 200;
    const totalQuestions = 80;
    const totalArticles = 120;
    const yourQuestions = 10;
    const yourArticles = 6;
    const yourAnswered = 8;
    const yourOutstanding = 2;
    return {
      breakdown: [
        { label: "Questions", value: totalQuestions, color: "#0b5fff" },
        { label: "Articles", value: totalArticles, color: "#10b981" },
      ],
      totals: { totalPosts, totalQuestions, totalArticles },
      you: { yourQuestions, yourArticles, yourAnswered, yourOutstanding },
    };
  }, []);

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
            <p className="text-sm text-gray-600">Answered</p>
            <p className="text-2xl font-bold">{stats.you.yourAnswered}</p>
          </div>
          <div className="border rounded-xl p-4 bg-white">
            <p className="text-sm text-gray-600">Outstanding</p>
            <p className="text-2xl font-bold">{stats.you.yourOutstanding}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

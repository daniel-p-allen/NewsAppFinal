import { Router } from "express";

import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

export const statsRoutes = Router();

// Feeds the premium Analytics Dashboard, which until now rendered invented
// numbers (D14). Everything here is a real count from the database, and it is
// premium-gated at the route the client mounts it behind — the figures are only
// interesting to someone who can see the dashboard.
const countByType = db.prepare(
  "SELECT postType, COUNT(*) AS n FROM posts GROUP BY postType"
);
const countMineByType = db.prepare(
  "SELECT postType, COUNT(*) AS n FROM posts WHERE uid = ? GROUP BY postType"
);

statsRoutes.get("/", requireAuth, (req, res) => {
  const totals = { article: 0, question: 0 };
  for (const row of countByType.all()) totals[row.postType] = row.n;

  const mine = { article: 0, question: 0 };
  for (const row of countMineByType.all(req.user.id)) mine[row.postType] = row.n;

  res.json({
    totals: {
      posts: totals.article + totals.question,
      articles: totals.article,
      questions: totals.question,
    },
    you: {
      articles: mine.article,
      questions: mine.question,
    },
  });
});

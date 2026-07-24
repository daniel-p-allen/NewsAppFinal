import { Router } from "express";
import { randomUUID } from "node:crypto";

import { db, withTags } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

export const postRoutes = Router();

const POST_TYPES = ["article", "question"];

// The home page asks for the four most recent of each type. That limit was
// hard-coded in the Firestore query; here it is a parameter with the same
// default, so the component keeps behaving identically.
const DEFAULT_LIMIT = 4;
const MAX_LIMIT = 100;

const selectByType = db.prepare(
  "SELECT * FROM posts WHERE postType = ? ORDER BY date DESC LIMIT ?"
);
const selectAll = db.prepare("SELECT * FROM posts ORDER BY date DESC LIMIT ?");
const selectById = db.prepare("SELECT * FROM posts WHERE id = ?");

// Tag filtering is a join, which is the whole reason post_tags is a table
// rather than a comma-separated column. NOCASE matches the case-insensitive
// comparison the questions page does today.
const selectByTag = db.prepare(
  `SELECT p.* FROM posts p
     JOIN post_tags t ON t.postId = p.id
    WHERE t.tag = ? COLLATE NOCASE
    ORDER BY p.date DESC LIMIT ?`
);
const selectByTypeAndTag = db.prepare(
  `SELECT p.* FROM posts p
     JOIN post_tags t ON t.postId = p.id
    WHERE p.postType = ? AND t.tag = ? COLLATE NOCASE
    ORDER BY p.date DESC LIMIT ?`
);

const insertPost = db.prepare(
  `INSERT INTO posts (id, uid, postType, title, abstract, body, description,
                      imageData, authorFirstName, authorLastName, date)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
);
const insertTag = db.prepare("INSERT INTO post_tags (postId, tag) VALUES (?, ?)");
const deletePost = db.prepare("DELETE FROM posts WHERE id = ?");

postRoutes.get("/", (req, res) => {
  const { postType, tag } = req.query;

  if (postType && !POST_TYPES.includes(postType)) {
    return res.status(400).json({ error: "Unknown postType." });
  }

  // A caller-supplied limit is clamped rather than trusted: ?limit=1e9 should
  // not be able to ask this process to materialise the whole table.
  const requested = Number.parseInt(req.query.limit ?? DEFAULT_LIMIT, 10);
  const limit = Number.isNaN(requested)
    ? DEFAULT_LIMIT
    : Math.min(Math.max(requested, 1), MAX_LIMIT);

  let rows;
  if (postType && tag) rows = selectByTypeAndTag.all(postType, tag, limit);
  else if (tag) rows = selectByTag.all(tag, limit);
  else if (postType) rows = selectByType.all(postType, limit);
  else rows = selectAll.all(limit);

  res.json({ posts: rows.map(withTags) });
});

postRoutes.get("/:id", (req, res) => {
  const post = selectById.get(req.params.id);
  if (!post) return res.status(404).json({ error: "Not found." });
  res.json({ post: withTags(post) });
});

postRoutes.post("/", requireAuth, (req, res) => {
  const {
    postType,
    title,
    abstract = null,
    body = null,
    description = null,
    imageData = null,
    tags = [],
  } = req.body ?? {};

  if (!POST_TYPES.includes(postType)) {
    return res.status(400).json({ error: "postType must be article or question." });
  }
  if (!title) {
    return res.status(400).json({ error: "A title is required." });
  }

  // The author is taken from the token, never from the request body. Otherwise
  // any signed-in user could post under someone else's name.
  const id = randomUUID();

  insertPost.run(
    id,
    req.user.id,
    postType,
    title,
    abstract,
    body,
    description,
    imageData,
    req.user.firstName,
    req.user.lastName,
    Date.now()
  );

  for (const tag of tags.slice(0, 3)) {
    const trimmed = String(tag).trim();
    if (trimmed) insertTag.run(id, trimmed);
  }

  res.status(201).json({ post: withTags(selectById.get(id)) });
});

postRoutes.delete("/:id", requireAuth, (req, res) => {
  const post = selectById.get(req.params.id);
  if (!post) return res.status(404).json({ error: "Not found." });

  // Your own posts, or anything at all if you are an administrator. The
  // Firestore rules never expressed this, so the delete button in FindQuestion
  // was open to any signed-in user.
  if (post.uid !== req.user.id && !req.user.isAdmin) {
    return res.status(403).json({ error: "You can only delete your own posts." });
  }

  deletePost.run(req.params.id);
  res.status(204).end();
});

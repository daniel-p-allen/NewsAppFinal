import { Router } from "express";

import { db, toPublicUser } from "../db.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

export const userRoutes = Router();

const selectAll = db.prepare("SELECT * FROM users ORDER BY createdAt ASC");
const selectById = db.prepare("SELECT * FROM users WHERE id = ?");
const deleteUser = db.prepare("DELETE FROM users WHERE id = ?");
const setPremium = db.prepare("UPDATE users SET isPremium = ? WHERE id = ?");

// This is defect D1's replacement. The old Login page fetched the whole users
// collection on mount — before anyone had signed in — and rendered every
// person's name, handing out the email addresses with it. The list now needs a
// valid token and an admin flag held in the database.
userRoutes.get("/", requireAdmin, (_req, res) => {
  res.json({ users: selectAll.all().map(toPublicUser) });
});

// And D2's. Being an administrator is a column, not an email address the
// browser compares against a string it can see and edit.
userRoutes.delete("/:id", requireAdmin, (req, res) => {
  const target = selectById.get(req.params.id);
  if (!target) return res.status(404).json({ error: "Not found." });

  if (target.id === req.user.id) {
    return res.status(400).json({ error: "You cannot delete your own account." });
  }

  // Posts go with the user: post.uid has ON DELETE CASCADE, and post_tags
  // cascades from posts. The Firestore version left both behind and logged
  // "Deleted posts for user" without deleting anything.
  deleteUser.run(target.id);
  res.status(204).end();
});

// Used by the checkout flow to grant premium. It is deliberately not a general
// "update any field" route: the only thing a caller can change is this flag,
// and only on their own account.
userRoutes.post("/me/premium", requireAuth, (req, res) => {
  setPremium.run(1, req.user.id);
  res.json({ user: toPublicUser(selectById.get(req.user.id)) });
});

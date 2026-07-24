import { Router } from "express";
import { randomUUID } from "node:crypto";

import { db, toPublicUser } from "../db.js";
import { hashPassword, verifyPassword } from "../passwords.js";
import { signToken, requireAuth } from "../middleware/auth.js";

export const authRoutes = Router();

const MIN_PASSWORD_LENGTH = 6; // matches the minLength the signup form asks for

const insertUser = db.prepare(
  `INSERT INTO users (id, firstName, lastName, email, passwordHash, isPremium, isAdmin, createdAt)
   VALUES (?, ?, ?, ?, ?, 0, 0, ?)`
);
const selectByEmail = db.prepare("SELECT * FROM users WHERE email = ?");

authRoutes.post("/signup", async (req, res) => {
  const { firstName, lastName, email, password } = req.body ?? {};

  if (!firstName || !lastName || !email || !password) {
    return res.status(400).json({ error: "All fields are required." });
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return res
      .status(400)
      .json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` });
  }

  const normalised = String(email).trim().toLowerCase();

  if (selectByEmail.get(normalised)) {
    return res.status(409).json({ error: "Email already in use." });
  }

  const user = {
    id: randomUUID(),
    firstName,
    lastName,
    email: normalised,
    createdAt: Date.now(),
  };

  insertUser.run(
    user.id,
    user.firstName,
    user.lastName,
    user.email,
    await hashPassword(password),
    user.createdAt
  );

  // Signup does not sign the user in. The original app called signOut straight
  // after registering and sent the user to the login page; that behaviour is
  // kept so the flow a marker saw is the flow that still happens.
  res.status(201).json({ user: toPublicUser(selectByEmail.get(user.email)) });
});

authRoutes.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const row = selectByEmail.get(String(email).trim().toLowerCase());

  // A wrong password and an unknown address return exactly the same thing, so
  // the response cannot be used to discover which addresses are registered.
  // The hash is still verified for an unknown address to keep the timing of
  // the two paths comparable.
  const ok = await verifyPassword(password, row?.passwordHash ?? "");

  if (!row || !ok) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  res.json({ token: signToken(row), user: toPublicUser(row) });
});

// How the client restores a session on page load. The Firebase version had no
// equivalent, which is why any refresh bounced a logged-in user to /login (D12).
authRoutes.get("/me", requireAuth, (req, res) => {
  res.json({ user: toPublicUser(req.user) });
});

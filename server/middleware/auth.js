// Token issuing and the two route guards.
//
// This is the trust boundary the Firebase version did not have. Defects D1 and
// D2 both came from asking the browser to enforce rules: the client fetched
// every user's profile before anyone had logged in, and decided who was an
// administrator by comparing an email address in JavaScript the user controls.
// Both decisions now happen here, against the database.
import crypto from "node:crypto";
import jwt from "jsonwebtoken";

import { db } from "../db.js";

const TOKEN_TTL = "7d";

// No key is required to run this app (constraint C1). If JWT_SECRET is unset a
// random one is generated for this process: tokens then stop working when the
// server restarts, which is correct for a demo and means there is no default
// secret sitting in the repository for someone to forge tokens with.
const SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");

export const usingEphemeralSecret = !process.env.JWT_SECRET;

export function signToken(user) {
  // Only the id is trusted from the token. Everything else — including whether
  // the user is an administrator — is read from the database on each request,
  // so a privilege change takes effect immediately rather than at next login.
  return jwt.sign({ sub: user.id }, SECRET, { expiresIn: TOKEN_TTL });
}

const selectUser = db.prepare(
  `SELECT id, firstName, lastName, email, isPremium, isAdmin, createdAt
     FROM users WHERE id = ?`
);

// Reads the bearer token if there is one and attaches req.user. It does not
// reject: routes that are fine for anonymous callers stay usable, and the two
// guards below do the rejecting.
export function attachUser(req, _res, next) {
  const header = req.get("authorization") || "";
  const [scheme, token] = header.split(" ");

  if (scheme === "Bearer" && token) {
    try {
      const { sub } = jwt.verify(token, SECRET);
      req.user = selectUser.get(sub) || null;
    } catch {
      // An expired or forged token is simply not a user. Nothing is logged:
      // the token is a credential and must never reach the log output.
      req.user = null;
    }
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Sign in required." });
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Sign in required." });
  if (!req.user.isAdmin) {
    return res.status(403).json({ error: "Administrator access required." });
  }
  next();
}

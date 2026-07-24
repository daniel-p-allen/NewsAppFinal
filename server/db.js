// Database access for the whole API.
//
// node:sqlite is part of Node itself, so there is nothing to install and no
// native binary to compile — the reason it was chosen over better-sqlite3.
// It is synchronous and in-process, which is why no route in this API awaits
// a query.
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

// DB_PATH lets the demo, a developer and the test suite each keep their own
// database. ":memory:" is honoured by SQLite directly.
export const DB_PATH =
  process.env.DB_PATH || join(here, "data", "news.db");

if (DB_PATH !== ":memory:") {
  mkdirSync(dirname(DB_PATH), { recursive: true });
}

export const db = new DatabaseSync(DB_PATH);

// Foreign keys are off by default in SQLite; without this the ON DELETE
// CASCADE below would silently do nothing.
db.exec("PRAGMA foreign_keys = ON");

// The schema is created on every boot. CREATE TABLE IF NOT EXISTS makes that
// idempotent, so a reviewer never has to run a migration step.
//
// Articles and questions share one table, discriminated by postType, because
// that is how the Firestore version stored them — both went into a collection
// named "articles" with a postType field. Keeping the shape means no component
// has to be reworked. The table is named posts because that is what it holds.
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id           TEXT PRIMARY KEY,
    firstName    TEXT NOT NULL,
    lastName     TEXT NOT NULL,
    email        TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL,
    isPremium    INTEGER NOT NULL DEFAULT 0,
    isAdmin      INTEGER NOT NULL DEFAULT 0,
    createdAt    INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS posts (
    id              TEXT PRIMARY KEY,
    uid             TEXT REFERENCES users(id) ON DELETE CASCADE,
    postType        TEXT NOT NULL CHECK (postType IN ('article', 'question')),
    title           TEXT NOT NULL,
    abstract        TEXT,
    body            TEXT,
    description     TEXT,
    imageData       TEXT,
    authorFirstName TEXT,
    authorLastName  TEXT,
    date            INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS post_tags (
    postId TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    tag    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS subscribers (
    email     TEXT PRIMARY KEY,
    firstName TEXT NOT NULL,
    lastName  TEXT NOT NULL,
    createdAt INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_posts_type_date ON posts(postType, date DESC);
  CREATE INDEX IF NOT EXISTS idx_post_tags_tag   ON post_tags(tag);
`);

// Tags are a join table rather than a delimited string so that searching by
// tag stays a real query instead of a LIKE over text.
const selectTags = db.prepare("SELECT tag FROM post_tags WHERE postId = ?");

// Every post leaves this module in one shape, matching what the components
// already expect from Firestore: tags as an array, date as a number.
export function withTags(row) {
  if (!row) return null;
  return { ...row, tags: selectTags.all(row.id).map((t) => t.tag) };
}

// The only user shape that ever leaves the API. passwordHash is dropped here
// rather than at each call site, so no route can leak it by forgetting to.
// SQLite has no boolean type, so the flags are converted back for the client,
// which checks them with plain truthiness.
export function toPublicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    isPremium: Boolean(row.isPremium),
    isAdmin: Boolean(row.isAdmin),
    createdAt: row.createdAt,
  };
}

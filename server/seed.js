// Seeds the demo database.
//
// Everything below is invented. The names, the addresses and the articles are
// fictional, and example.com is the reserved domain for exactly this purpose —
// no real person's data goes into this repository.
//
// Running it twice is safe: it clears the tables first, so a reviewer who runs
// the demo repeatedly gets the same content rather than four copies of it.
import { randomUUID } from "node:crypto";

import { db } from "./db.js";
import { hashPassword } from "./passwords.js";

const DEMO_PASSWORD = "password123";

const users = [
  {
    firstName: "Ada",
    lastName: "Whitfield",
    email: "ada@example.com",
    isAdmin: 1,
    isPremium: 1,
  },
  {
    firstName: "Ravi",
    lastName: "Chandrasekaran",
    email: "ravi@example.com",
    isAdmin: 0,
    isPremium: 1,
  },
  {
    firstName: "Mei",
    lastName: "Sørensen",
    email: "mei@example.com",
    isAdmin: 0,
    isPremium: 0,
  },
];

const articles = [
  {
    title: "Why your SQLite database is probably fast enough",
    abstract:
      "Teams reach for a database server long before the data justifies one. A look at where the real limits sit.",
    body: `## The assumption\n\nMost projects adopt a database server on the first day, before anyone knows how much data there will be. The reasoning is rarely written down, which is a good sign it has not been examined.\n\n## What SQLite actually handles\n\nA single file, read by the same process that writes it, removes the network hop that dominates most query timings. For a read-heavy application of moderate size this is not a compromise — it is faster.\n\n## Where it stops\n\nConcurrent writers. That is the honest boundary, and it arrives later than most people expect.`,
    tags: ["SQLite", "Databases", "Performance"],
  },
  {
    title: "The build tool is not your bottleneck",
    abstract:
      "Migrating a bundler feels productive. Measuring first usually shows the time is going somewhere else.",
    body: `## Measure before migrating\n\nA cold build of thirty seconds is annoying, but if it runs four times a day it is two minutes. The watch-mode rebuild you run two hundred times is the number that matters.\n\n## What actually changed\n\nDependency count. Modern bundlers ship far less to install, which is felt most on a fresh clone and in CI.\n\n## What did not\n\nThe size of what you shipped. That is your dependencies, and no bundler will delete them for you.`,
    tags: ["Vite", "Tooling", "JavaScript"],
  },
  {
    title: "Authorization belongs on the server",
    abstract:
      "A field the browser can edit is not a permission check. A short tour of the difference.",
    body: `## The pattern to avoid\n\n\`\`\`js\nif (user.email === "admin@example.com") {\n  showAdminTools();\n}\n\`\`\`\n\nThis hides a button. It does not stop anyone, because the data was already sent to the browser before the comparison ran.\n\n## The fix\n\nDecide on the server, from a value the user cannot set, and send only what the caller is allowed to see. The button is a convenience; the check is the security.`,
    tags: ["Security", "Authorization", "Web"],
  },
  {
    title: "Reading the README against the code",
    abstract:
      "Documentation drifts silently. A grep is a faster reviewer than a careful read.",
    body: `## Drift is the default\n\nNobody deletes a paragraph when they delete a component. The README keeps advertising the feature, and the next reader believes it.\n\n## A cheap check\n\nTake each proper noun in the README — file names, components, environment variables — and grep for it. Anything with no match is either gone or was never there.\n\n## Why it matters more than it looks\n\nA reviewer who finds one false claim starts doubting the rest, including the true parts.`,
    tags: ["Documentation", "Code Review"],
  },
];

const questions = [
  {
    title: "How do you decide when a test is worth writing?",
    description:
      "I keep hearing that coverage is a bad target, which I understand, but it is not much help when deciding what to actually test. Is there a rule of thumb beyond intuition?",
    tags: ["Testing", "Practices"],
  },
  {
    title: "Why does my session disappear when I refresh the page?",
    description:
      "The user stays logged in while clicking around, but a browser refresh sends them back to the login screen. Sessions restore asynchronously — is the redirect just running too early?",
    tags: ["React", "Authentication"],
  },
  {
    title: "What is the practical difference between scrypt and bcrypt?",
    description:
      "Both are recommended for hashing passwords. scrypt ships with Node and bcrypt does not, which seems like a large practical difference, but I want to know if there is a security reason to prefer one.",
    tags: ["Security", "Node.js", "Cryptography"],
  },
  {
    title: "Is it worth committing the lockfile for a small project?",
    description:
      "It has been gitignored since the project started and nothing has broken. I have read that CI needs it for reproducible installs. What actually goes wrong without it?",
    tags: ["npm", "Tooling"],
  },
];

// Spread the posts over the last fortnight so "most recent" is a meaningful
// ordering rather than four items with the same timestamp.
const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

const insertUser = db.prepare(
  `INSERT INTO users (id, firstName, lastName, email, passwordHash, isPremium, isAdmin, createdAt)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
);
const insertPost = db.prepare(
  `INSERT INTO posts (id, uid, postType, title, abstract, body, description,
                      imageData, authorFirstName, authorLastName, date)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
);
const insertTag = db.prepare("INSERT INTO post_tags (postId, tag) VALUES (?, ?)");

export async function seed() {
  db.exec("DELETE FROM post_tags; DELETE FROM posts; DELETE FROM users;");

  const hash = await hashPassword(DEMO_PASSWORD);
  const created = [];

  for (const user of users) {
    const id = randomUUID();
    insertUser.run(
      id,
      user.firstName,
      user.lastName,
      user.email,
      hash,
      user.isPremium,
      user.isAdmin,
      now
    );
    created.push({ ...user, id });
  }

  const post = (entry, index, postType) => {
    const author = created[index % created.length];
    const id = randomUUID();

    insertPost.run(
      id,
      author.id,
      postType,
      entry.title,
      entry.abstract ?? null,
      entry.body ?? null,
      entry.description ?? null,
      null, // imageData — the seed ships no images, so cloning stays small
      author.firstName,
      author.lastName,
      now - (index + 1) * 2 * DAY
    );

    for (const tag of entry.tags) insertTag.run(id, tag);
  };

  articles.forEach((entry, i) => post(entry, i, "article"));
  questions.forEach((entry, i) => post(entry, i, "question"));

  return {
    users: created.length,
    posts: articles.length + questions.length,
    password: DEMO_PASSWORD,
  };
}

if (process.argv[1]?.endsWith("seed.js")) {
  const result = await seed();
  console.log(
    `Seeded ${result.users} users and ${result.posts} posts.\n` +
      `Sign in as ada@example.com (administrator), ravi@example.com or ` +
      `mei@example.com — password "${result.password}".`
  );
}

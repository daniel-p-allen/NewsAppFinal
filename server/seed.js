// Seeds the demo database.
//
// Everything below is invented. The names, the addresses and the articles are
// fictional, and example.com is the reserved domain for exactly this purpose —
// no real person's data goes into this repository.
//
// Running it twice is safe: it clears the tables first, so a reviewer who runs
// the demo repeatedly gets the same content rather than several copies of it.
//
// The content is generous on purpose. A folio reviewer needs to see the layout
// carrying real weight — cards with images, a populated questions page, a user
// list with something in it — not a single placeholder row.
import { randomUUID } from "node:crypto";

import { db } from "./db.js";
import { hashPassword } from "./passwords.js";
import { banner } from "./seed-images.js";

const DEMO_PASSWORD = "password123";

const users = [
  { firstName: "Ada", lastName: "Whitfield", email: "ada@example.com", isAdmin: 1, isPremium: 1 },
  { firstName: "Ravi", lastName: "Chandrasekaran", email: "ravi@example.com", isAdmin: 0, isPremium: 1 },
  { firstName: "Mei", lastName: "Sørensen", email: "mei@example.com", isAdmin: 0, isPremium: 0 },
  { firstName: "Tomas", lastName: "Okafor", email: "tomas@example.com", isAdmin: 0, isPremium: 1 },
  { firstName: "Priya", lastName: "Nadeau", email: "priya@example.com", isAdmin: 0, isPremium: 0 },
  { firstName: "Lars", lastName: "Benitez", email: "lars@example.com", isAdmin: 0, isPremium: 0 },
];

// Each article carries the hue for its banner, so the home page is a wall of
// distinct colours rather than one repeated tile. The banner topic is the
// article's first tag.
const articles = [
  {
    title: "Why your SQLite database is probably fast enough",
    abstract:
      "Teams reach for a database server long before the data justifies one. A look at where the real limits sit.",
    body: `## The assumption\n\nMost projects adopt a database server on the first day, before anyone knows how much data there will be. The reasoning is rarely written down, which is a good sign it has not been examined.\n\n## What SQLite actually handles\n\nA single file, read by the same process that writes it, removes the network hop that dominates most query timings. For a read-heavy application of moderate size this is not a compromise — it is faster.\n\n## Where it stops\n\nConcurrent writers. That is the honest boundary, and it arrives later than most people expect.`,
    tags: ["SQLite", "Databases", "Performance"],
    hue: 205,
  },
  {
    title: "The build tool is not your bottleneck",
    abstract:
      "Migrating a bundler feels productive. Measuring first usually shows the time is going somewhere else.",
    body: `## Measure before migrating\n\nA cold build of thirty seconds is annoying, but if it runs four times a day it is two minutes. The watch-mode rebuild you run two hundred times is the number that matters.\n\n## What actually changed\n\nDependency count. Modern bundlers ship far less to install, which is felt most on a fresh clone and in CI.\n\n## What did not\n\nThe size of what you shipped. That is your dependencies, and no bundler will delete them for you.`,
    tags: ["Vite", "Tooling", "JavaScript"],
    hue: 265,
  },
  {
    title: "Authorization belongs on the server",
    abstract:
      "A field the browser can edit is not a permission check. A short tour of the difference.",
    body: `## The pattern to avoid\n\n\`\`\`js\nif (user.email === "admin@example.com") {\n  showAdminTools();\n}\n\`\`\`\n\nThis hides a button. It does not stop anyone, because the data was already sent to the browser before the comparison ran.\n\n## The fix\n\nDecide on the server, from a value the user cannot set, and send only what the caller is allowed to see. The button is a convenience; the check is the security.`,
    tags: ["Security", "Authorization", "Web"],
    hue: 350,
  },
  {
    title: "Reading the README against the code",
    abstract:
      "Documentation drifts silently. A grep is a faster reviewer than a careful read.",
    body: `## Drift is the default\n\nNobody deletes a paragraph when they delete a component. The README keeps advertising the feature, and the next reader believes it.\n\n## A cheap check\n\nTake each proper noun in the README — file names, components, environment variables — and grep for it. Anything with no match is either gone or was never there.\n\n## Why it matters more than it looks\n\nA reviewer who finds one false claim starts doubting the rest, including the true parts.`,
    tags: ["Documentation", "Code Review"],
    hue: 150,
  },
  {
    title: "Hashing passwords with what the platform already gives you",
    abstract:
      "scrypt ships inside Node. Reaching for a native module you have to compile is a decision, not a default.",
    body: `## The convenient wrong answer\n\nA plain SHA-256 of a password is fast, which is exactly what makes it a poor choice — an attacker with the hashes can try billions of guesses a second.\n\n## What a password KDF adds\n\nDeliberate cost. scrypt is memory-hard, tunable, and part of Node's crypto module, so it needs nothing installed and nothing compiled.\n\n## The comparison that bites people\n\nUse a constant-time comparison on the result. \`===\` leaks, through timing, how much of the hash matched.`,
    tags: ["Security", "Node.js", "Cryptography"],
    hue: 20,
  },
  {
    title: "Degrade, don't disable",
    abstract:
      "An app that needs five API keys to start is an app nobody but its author can run. There is a better default.",
    body: `## The failure mode\n\nA missing key throws at startup, or worse, halfway through a request. The reviewer cloning your repo sees a stack trace, not your work.\n\n## The rule\n\nIf a key is absent, run a clearly-labelled demo path and say so in the UI. Nothing throws, nothing is silently skipped, and the feature still shows what it would do.\n\n## Why a folio needs this\n\nThe person judging it will not have your keys. What they can run is what they can judge.`,
    tags: ["Architecture", "DX"],
    hue: 300,
  },
  {
    title: "The session that survived a refresh",
    abstract:
      "A logged-in user who reloads and lands on the login screen is a bug with a specific cause.",
    body: `## The synchronous read\n\nAsking \"who is signed in?\" and getting an answer immediately assumes the answer was already in memory. After a page refresh it is not — it has to be restored, and restoring takes a moment.\n\n## Not-known-yet is not signed-out\n\nThe fix is a third state. While the session is resolving, the app waits; only once it has an answer does it decide whether to redirect.`,
    tags: ["React", "Authentication", "Web"],
    hue: 190,
  },
  {
    title: "One database handle, not three",
    abstract:
      "When every component opens its own connection, they drift apart. Centralise the boundary.",
    body: `## How it happens\n\nA component needs data, so it initialises a client inline. It works. The next component does the same, configured slightly differently. Now there are three, and one of them is wrong.\n\n## The tidy version\n\nOne module owns the connection and exports the calls. Every component imports from it, so there is one place to configure and one place to fix.`,
    tags: ["Architecture", "Refactoring"],
    hue: 95,
  },
  {
    title: "Tests that adapt to the code",
    abstract:
      "If you restructure production code to make it testable, the test is now testing the scaffolding.",
    body: `## The temptation\n\nA function is hard to reach, so you export an internal, or add a hook, or split a file. The test passes. But it passes against a shape that exists only for the test.\n\n## The discipline\n\nDrive the code from outside, the way it is really used. Start the server as a process and talk to it over HTTP. The test then breaks when the behaviour breaks, which is the only time it should.`,
    tags: ["Testing", "Practices"],
    hue: 45,
  },
  {
    title: "A suite that has only ever passed proves nothing",
    abstract:
      "Green is not evidence until you have watched it turn red for the right reason.",
    body: `## The quiet failure\n\nA test that asserts the wrong thing, or nothing, is green forever. It is worse than no test, because it buys false confidence.\n\n## Mutation as proof\n\nReintroduce each fixed defect in a scratch copy and confirm the matching test fails. Only then do you know the test is load-bearing. Never mutate the real repository to do it.`,
    tags: ["Testing", "Quality"],
    hue: 240,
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
  {
    title: "Should image uploads go in the database or on disk?",
    description:
      "Small avatars, under 100 KB. Storing the base64 in a column is simple and keeps everything in one place, but I have been told that is bad practice. At what size does it actually start to hurt?",
    tags: ["Databases", "Storage"],
  },
  {
    title: "How do you keep a README honest as the code changes?",
    description:
      "Every project I have worked on ends up with a README describing features that were removed months ago. Is there a way to catch that automatically, or is it just discipline?",
    tags: ["Documentation", "Practices"],
  },
  {
    title: "When is Express overkill for a small API?",
    description:
      "For five routes over SQLite, is there a reason not to use Express? I like that it is boring and well understood, but I wonder if the built-in http module would be clearer at this size.",
    tags: ["Node.js", "Express", "Architecture"],
  },
  {
    title: "What is the right way to show a feature that needs an API key it doesn't have?",
    description:
      "My app integrates payments and email. In a demo without keys, should those buttons be hidden, disabled, or do something? Hiding them makes the app look unfinished.",
    tags: ["DX", "Architecture"],
  },
];

// Spread the posts over the last several weeks so \"most recent\" is a real
// ordering rather than a pile of identical timestamps.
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
  db.exec(
    "DELETE FROM post_tags; DELETE FROM posts; DELETE FROM users; DELETE FROM subscribers;"
  );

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

  // Round-robin the authors so bylines vary across the cards.
  const write = (entry, index, postType, imageData) => {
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
      imageData ?? null,
      author.firstName,
      author.lastName,
      now - (index + 1) * 2 * DAY
    );

    for (const tag of entry.tags) insertTag.run(id, tag);
  };

  // Articles get a banner keyed to their first tag; questions have none, which
  // matches the app — QuestionCard renders no image.
  articles.forEach((entry, i) => write(entry, i, "article", banner(entry.tags[0], entry.hue)));
  questions.forEach((entry, i) => write(entry, i, "question", null));

  return {
    users: created.length,
    articles: articles.length,
    questions: questions.length,
    password: DEMO_PASSWORD,
  };
}

if (process.argv[1]?.endsWith("seed.js")) {
  const result = await seed();
  console.log(
    `Seeded ${result.users} users, ${result.articles} articles and ` +
      `${result.questions} questions.\n` +
      `Sign in as ada@example.com (administrator), or ravi@ / mei@ / tomas@ / ` +
      `priya@ / lars@example.com — password "${result.password}".`
  );
}

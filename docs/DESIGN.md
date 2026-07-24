# NewsAppFinal — Design: removing Firebase, running with no API keys

Status: **agreed 2026-07-24.** Source of truth for this rewrite. Code follows this
document; if something cannot be built as designed, this document is updated first.

## 1. Goal and constraints

**Goal.** A reviewer clones the repo, runs one command, and gets a working news
application with seeded content — no accounts, no API keys, no cloud project.

**Why.** The app currently cannot run for anyone but the author. Firebase Auth and
Firestore need a live Google project whose credentials are (correctly) not committed,
so the repo is unrunnable by a stranger. For a portfolio judged on whether a reviewer can
see the thing work, that is the whole problem.

### Constraints

| # | Constraint | Consequence |
|---|---|---|
| C1 | No API key required for the core app | Auth and data move to a local backend |
| C2 | No daemon, no container, no native compile | `node:sqlite`, built into Node |
| C3 | Optional integrations degrade, never crash | Stripe/Mailchimp/SendGrid run in demo mode when unset |
| C4 | No secret or real personal data committed | `scripts/check-secrets.sh` + CI |
| C5 | Existing UI is kept | A data-layer replacement, not a redesign |
| C6 | The README describes only what the code does | Every claim greppable against source |

**Non-goal.** Not rebuilding the UI, not adding features, not changing the visual design.

## 2. Decisions

| Decision | Detail |
|---|---|
| Data + auth | **Express + `node:sqlite`** replaces Firebase Auth and Firestore |
| Build tool | **Vite** replaces Create React App |
| Third-party services | Degrade to a labelled demo path when no key is set |
| Repo strategy | Rewrite in place on `rewrite/local-backend`; `v0-firebase` tags the submitted coursework version |
| Deployment | **None.** See §3 |

### Why `node:sqlite` rather than `better-sqlite3`

`better-sqlite3@13` declares `engines: node >=22`. The built-in `node:sqlite` module has
the same Node floor, so it costs nothing in compatibility — and it is a standard-library
module, so there is no dependency to install, no native binary to compile, and no prebuild
to be missing on a reviewer's platform. Verified working on Node 24.15.0 on 2026-07-24.

That is C2 satisfied by having no moving part at all, which is the strongest form of it.

### Why Vite, honestly stated

The original argument was that the CRA build would fail on Node 24. **That was tested on
2026-07-24 and is false** — `react-scripts@5.0.1` installs, builds and serves correctly on
Node 24.15.0. The migration is therefore not a repair, and the record should say so.

It proceeds on the remaining merits:

- `npm audit` reports **31 vulnerabilities, 14 of them high**, concentrated in the
  `webpack-dev-server` / `svgo` / `postcss` chain. Development-only, not shipped to users,
  but a reviewer who runs `npm audit` sees the number, not the nuance.
- Create React App was deprecated by the React team in February 2025 and will receive no
  further fixes, so that number can only grow.
- The production bundle is **507 kB gzipped** for an app of this size.
- `Daniel-Allen-Website` already uses Vite and Vitest, so one toolchain covers the folio.

**Measured after the migration (2026-07-24).** The audit count fell from 31 to **3
moderate**, all in one chain — `react-syntax-highlighter → refractor → prismjs` — which is
an application dependency, not a build tool, so it survives any change of bundler.

The bundle did **not** shrink: 507.61 kB gzipped before, 507.61 kB after. That was never
a claim made for the migration, and it is recorded here so no one later assumes otherwise.
The weight is Firebase and the syntax highlighter, not the bundler. Removing Firebase at
M3 is what will move that number.

### Why there is no deployment

Netlify cannot host a long-running Express process, and SQLite does not persist on
serverless functions. Keeping a live deployment would require hosted Postgres and a keyed
platform account, contradicting C1. The repo therefore follows the same honest pattern as
`grocery-management-system`: a one-command local demo, with the README stating plainly
that there is no live deployment and why.

The README's current claim of "continuously deployed from the `main` branch" becomes false
and is removed in the same change.

## 3. Architecture

```
client/                React 19 + Vite + Tailwind   (UI unchanged)
  index.html           at client/ root (Vite convention)
  src/api.js           NEW — all data access; replaces src/firebase.js
  src/auth.js          NEW — token storage + useCurrentUser hook

server/
  server.js            Express wiring; serves the built client in demo mode
  db.js                node:sqlite, ./data/news.db, schema created on boot
  seed.js              demo users, articles and questions
  passwords.js         scrypt hashing, added at M2
  routes/              auth, posts, users, checkout, subscribe
  middleware/auth.js   token issuing, requireAuth, requireAdmin
```

Two notes from building it. The routes file is `posts.js`, not `articles.js`: the Firestore
collection was literally named `articles` but held **both** articles and questions, keyed by
`postType`. The table is named for what it holds. And password hashing sits in its own
`passwords.js` rather than inside the middleware, so that "how a password is stored" and
"who is allowed through" stay separate things to read.

### Authentication, since Firebase Auth is going

No third-party service replaces it, because any of them would reintroduce the thing this
rewrite removes: an account a reviewer has to create.

- Passwords are hashed with `scrypt` from `node:crypto` — not bcrypt or argon2, which are
  native modules that must compile on the reviewer's machine (C2 again).
- A login returns a signed JWT. Only the user id is trusted from it; the admin flag is read
  from the database on every request, so a privilege change takes effect at once.
- With no `JWT_SECRET` set the server generates a random one per process. Sessions then do
  not survive a restart, which is correct for a demo and leaves no default signing secret in
  the repository for anyone to forge tokens with.

Hand-written authentication would be the wrong choice in production and the README says so.
It is the right choice here, and the part that actually matters — that authorization is
decided on the server from a value the user cannot set — does not depend on who issues the
token.

`src/firebase.js` is deleted; `firebase` leaves `package.json`.

### Data model

Taken from the existing Firestore writes — the shape does not change, only the store.
Questions stay **inside `posts` discriminated by `postType`**, exactly as Firestore does it
today, so no component needs reworking.

```sql
users(id TEXT PK, firstName, lastName, email UNIQUE,
      passwordHash, isPremium INT DEFAULT 0, isAdmin INT DEFAULT 0, createdAt)

posts(id TEXT PK, uid TEXT → users.id, postType CHECK IN ('article','question'),
      title, abstract, body, description, imageData,
      authorFirstName, authorLastName, date INT)

post_tags(postId TEXT → posts.id, tag TEXT)
```

`tags` is an array in Firestore; a join table keeps tag search a real query rather than a
`LIKE` over a delimited string.

### Call sites being replaced

**Auth (7):** `src/firebase.js`, `pages/SignUp.jsx`, `pages/Login.jsx`,
`pages/CheckoutSuccess.jsx`, `components/NavBar.jsx`, `components/SignUpInsider.jsx`,
`components/ProtectedRoute.jsx`

**Firestore (10):** the above plus `components/FeaturedArticlesSection.jsx`,
`components/FeaturedQuestionsSection.jsx`, `components/ArticleForm.jsx`,
`components/QuestionForm.jsx`, `pages/FindQuestion.jsx`, `pages/ArticleDetailPage.jsx`

The pattern is uniform: a Firestore call becomes an `api.*` call returning the same shape,
so each component's render logic is untouched.

## 4. Defects this change fixes

Found by reading the code on 2026-07-24; behaviour of D3 and D4 confirmed against a real
production build. Each one gets a test.

| # | Defect | Where |
|---|---|---|
| D1 | Entire `users` collection fetched on mount, **before login** — every visitor to `/login` receives every user's name and email | `pages/Login.jsx:37-48` |
| D2 | Admin is `email === "admin@admin.com"` checked in the browser | `pages/Login.jsx:27` |
| D3 | Checkout hardcodes `http://localhost:8888` — **confirmed baked into the production bundle**, so it is dead in any deployment | `pages/PricingPlans.jsx:14` |
| D4 | `import.meta.env` (Vite syntax) in a CRA project. Confirmed to compile to `priceId: void 0` — silently `undefined`, masked by D5 | `pages/PaymentPage.jsx:17` |
| D5 | Client sends `priceId`; the function silently ignores it and uses its own env var | `netlify/functions/create-checkout-session.js` |
| D6 | Newsletter backend never deployed — `fetch("/subscribe")` 404s in production | `netlify.toml` vs `server/server.js` |
| D7 | Subscriber name and email written to logs | `server/server.js:35` |
| D8 | Request headers and raw body written to logs | `netlify/functions/…:9-11` |
| D9 | Client `proxy` and Express both claim port 3000 | `client/package.json`, `server/server.js:89` |
| D10 | The only test asserts "learn react", which appears nowhere in the app — `npm test` is red | `client/src/App.test.js` |
| D11 | `PaymentPage` reads `data.url`; the function returns `{ id }` — redirects to `undefined` | `pages/PaymentPage.jsx:24` |
| D12 | `ProtectedRoute` reads `auth.currentUser` synchronously; Firebase restores sessions asynchronously, so **any page refresh bounces a logged-in user to /login** | `components/ProtectedRoute.jsx:6` |
| D13 | Three separate Firestore handles initialised inconsistently | `NavBar.jsx:6`, `CheckoutSuccess.jsx:8`, `firebase.js` |
| D14 | Premium dashboard renders entirely fabricated numbers while the README sells it as the paid feature | `pages/PremiumDashboard.jsx` |
| D15 | NavBar search box has no state and no handler — dead UI | `components/NavBar.jsx:44` |

**D9 is closed by M1** and **D4 is half-closed by it**: under Vite `import.meta.env` is real
syntax, so `priceId` now carries a value instead of `undefined`. It still goes nowhere,
because the Netlify function ignores it (D5). Both are finished properly at M4.

D1 and D2 become server-enforced: `/api/users` requires a valid token **and** an admin flag
held in the database, not an email string compared in the browser.

D7 and D8 follow the standing rule that no secret and no personal data reaches a log.
Emails are redacted to `d***@example.com`; headers are not logged.

D14 and D15 are documentation-honesty items unless a decision is taken to build them.

## 5. Degrading without keys (C3)

One rule, applied three times: if the key is absent, the feature runs a clearly-labelled
demo path and the UI says so. Nothing throws, nothing is silently skipped.

| Integration | No key set | Key set |
|---|---|---|
| Stripe | Panel shows the real `POST /v1/checkout/sessions` request; premium granted locally on "Complete demo checkout" | Real Stripe Checkout, redirect to `session.url` |
| Mailchimp | Subscriber recorded in SQLite, panel shows the real `/members` call, success returned | Real list subscribe |
| SendGrid | Not sent; the panel shows the real `/v3/mail/send` call it would make | Real welcome email |

`GET /api/config` reports which integrations are live, so the UI labels itself honestly
rather than pretending.

### Showing what the real call would have been

Degrading quietly is not enough: a reviewer cannot tell "wired but keyless" from "never
built". So in demo mode the API returns the request it *would* have sent, and the page
renders it in a labelled panel — endpoint, method and body, with the email address
redacted.

The redaction is not decoration. The panel is the one place a real address typed into the
form could end up on screen or in a log, so it is masked at the point of construction
(`d***@example.com`), never assembled in full and trimmed later.

**Verified against the live documentation on 2026-07-24**, because a demo that shows a
stale API is worse than one that shows nothing. Both are current and neither carries a
deprecation notice.

SendGrid — `@sendgrid/mail@8.1.6`, published 2026-06-11, the current release:

```
POST https://api.sendgrid.com/v3/mail/send      (EU: api.eu.sendgrid.com)
Authorization: Bearer <SENDGRID_API_KEY>
{
  "personalizations": [
    { "to": [{ "email": "d***@example.com" }],
      "dynamic_template_data": { "firstName": "Dan" } }
  ],
  "from": { "email": "<EMAIL_FROM>" },
  "template_id": "d-…"
}
→ 202 Accepted
```

Two constraints worth showing in the panel, because both are ways this fails in reality:
`template_id` must begin with `d-` — v3 supports dynamic templates only, not the legacy
kind — and `from.email` must be a **verified sender** on the account. The existing code
calls the SDK's shorthand (`sgMail.send({ to, from, templateId, dynamic_template_data })`),
which the library maps onto exactly the body above; that shorthand is still current, so no
call site changes.

Mailchimp — Marketing API v3, unchanged:

```
POST https://<MAILCHIMP_SERVER>.api.mailchimp.com/3.0/lists/<LIST_ID>/members
Authorization: apikey <MAILCHIMP_API_KEY>
{ "email_address": "d***@example.com",
  "status": "subscribed",
  "merge_fields": { "FNAME": "Dan", "LNAME": "Allen" } }
```

Note `@mailchimp/mailchimp_marketing` has not been published since 2022. The code calls the
REST endpoint directly with `fetch` and so does not depend on it — which, given that dormancy,
is the better position to be in and is being kept deliberately.

## 6. Performance requirements

Deliberately modest — this is a demo, and over-engineering it would be its own mistake.

- Seeded data: ~20 articles, ~20 questions, 3 users. Seed completes < 1s.
- Any API read responds < 50 ms locally. `node:sqlite` is synchronous and in-process.
- Cold start (`npm run demo`) to a served page: < 10s on an installed tree.
- No pagination beyond the existing `limit(4)` behaviour. Adding it would be a new
  decision, not this one.

## 7. Test plan

Two standing rules, both carried over from the other repos in this folio:

- **Tests adapt to the code.** No production file is restructured to make it reachable.
  API tests start the real server as a process and drive it over HTTP.
- **A suite that has only ever passed proves nothing.** Every suite is validated by
  reintroducing each defect in a *scratch copy* and confirming the matching test fails.

| Stage | What is tested | Why | Tool |
|---|---|---|---|
| M2 | Signup, login, token rejection, post CRUD, tag search | The new trust boundary | `node:test` over HTTP |
| M2 | `/api/users` returns 401 anonymous, 403 non-admin, 200 admin | D1/D2 must not survive the rewrite | `node:test` |
| M3 | Renders seeded articles; login flow; protected route survives refresh | The swap touched every data call site; D12 | Vitest + RTL |
| M4 | Checkout in both modes | D3/D4/D5/D11 | `node:test` |
| M5 | Subscribe in both modes; log output contains no raw email | D6/D7 | `node:test` |
| M6 | `check-secrets.sh` catches a planted Stripe key, JWT secret and personal email | C4 | shell, throwaway dir |

Mutation validation after M5: one mutant per defect D1–D12, each confirmed to turn a test
red.

## 8. Milestones

- **M0 — Verify and prepare.** *(done 2026-07-24)* `v0-firebase` tagged and pushed;
  `rewrite/local-backend` branched; CRA build tested on Node 24; `node:sqlite` confirmed;
  D3/D4 behaviour confirmed against a real bundle.
- **M1 — Vite migration**, Firebase still in place. *(done 2026-07-24)* One variable at a
  time. `react-scripts` out; `vite` + `@vitejs/plugin-react` + `vitest` in. `index.html`
  moved to `client/`, the JSX-bearing `.js` files renamed `.jsx`, `REACT_APP_*` →
  `VITE_*`, CRA boilerplate (`reportWebVitals`, `logo.svg`, `setupTests.js`) deleted, and
  the "learn react" stub replaced by a real test (D10). Build, dev server, production
  preview and the test suite all verified. **D9 is fixed as a side effect**: Vite serves
  on 5173, so nothing contends with Express on 3000, and CRA's `proxy` field — which Vite
  does not read — is replaced by an explicit proxy in `vite.config.js`.
- **M2 — Backend.** *(done 2026-07-24)* Schema, seed, routes, JWT middleware. Client
  untouched. 34 API tests, all green; six mutants planted in a scratch copy and all six
  caught. Verified booting with **no environment variables at all**: it serves seeded
  articles and returns 401 on `/api/users`.
- **M3 — Client swap.** *(done 2026-07-24)* `api.js` + `auth.js`, all call sites, Firebase
  removed from the source, `package.json` and `node_modules`. D12 and D13 fixed. 14 client
  tests alongside the 34 API ones. Verified in a browser against real SQLite: seeded
  content renders, sign-in works, and **a hard refresh of a protected route keeps the
  session** rather than bouncing to `/login`.

  The bundle fell from **507.61 kB gzipped to 334.17 kB** — Firebase was a third of it, and
  that is the reduction M1 correctly declined to claim for itself.

  Two things surfaced that the plan had not listed. `FindQuestion` filtered and sorted with
  `q.date.toDate()`, a Firestore Timestamp method; against a plain number its guard
  (`if (q.date?.toDate)`) would never hold, so the date filter and the sort would have
  stopped working **in silence**. And `ArticleForm` never wrote an author at all, which is
  why article cards had a blank byline — the server now fills it from the token, so the
  fix came free with the swap.
- **M4 — Payments** into the API, demo/real modes. *(done 2026-07-24)* `POST /api/checkout`
  owns the price (D5) and returns `url` for the redirect (D11); the browser's old
  `import.meta.env` price (D4) and hard-coded `http://localhost:8888` (D3) are gone. Both
  the pricing page and the payment page — which each had their own broken copy — now render
  one `CheckoutButton`. In demo mode it shows the exact Stripe request a keyed server would
  send, then completes locally so premium unlocks with no key. 7 checkout tests join the
  suite (48 server + 24 client overall); four mutants planted and caught, including the
  D11 id-vs-url swap proven against the **client** test, which is where that redirect to
  `undefined` actually happened.

  Two things beyond the plan. The Netlify function was **not** deferred to M6 after all: it
  imported a `stripe` package that was never in any `package.json`, so it could not have run
  in any deployment, and it is fully superseded — leaving it would have left the repo's one
  "payments" file broken. Deleted now with Dan's agreement; `netlify.toml` still waits for
  M6. And `@stripe/stripe-js` / `@stripe/react-stripe-js` left `package.json`: the redirect
  is a plain `window.location`, so the browser SDK — whose `redirectToCheckout` Stripe has
  now deprecated — is no longer used at all.
- **M5 — Newsletter** into the API, demo/real modes. *(done 2026-07-24)* With no Mailchimp
  key the route records the subscriber in a new `subscribers` table and returns success
  (D6 — the old route fetched an `undefined` Mailchimp host and failed). The address is
  masked at the point it is handled — `redactEmail`, `d***@example.com` — so it never
  reaches the log or the demo panel in full (D7). SendGrid moved to a lazy import, matching
  Stripe, so a keyless clone need not install it. The form shows both would-be calls,
  Mailchimp and SendGrid, through the shared `ApiCallPreview` the checkout panel also uses.
  7 subscribe tests (54 server + 26 client total); four mutants caught, including a raw-email
  log line and an identity `redactEmail`. The D7 log test reads the server's own captured
  stdout and asserts the raw address never appears — proven live as well.
- **M6 — Folio finish.** `npm run demo`, README rewritten against the code, MIT `LICENSE`,
  `check-secrets.sh` + `make check`, CI, screenshots.

## 9. Deferred decisions

Raised and postponed on 2026-07-24; to be settled at M6.

1. Deleting `netlify.toml` and `netlify/functions/`, which become dead once the API owns
   checkout.
2. Committing `package-lock.json`, currently gitignored. CI needs it for `npm ci`.
3. A README statement that all seeded content is fictional.
4. Whether `PremiumDashboard` (D14) is wired to real counts via `GET /api/stats` — roughly
   thirty lines — or kept as a mockup with a visible "sample data" label.

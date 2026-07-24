// API wiring. Everything with logic in it lives in routes/ and middleware/;
// this file only decides what is mounted where and starts listening.
import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "dotenv/config";

import { DB_PATH } from "./db.js";
import { attachUser, usingEphemeralSecret } from "./middleware/auth.js";
import { authRoutes } from "./routes/auth.js";
import { postRoutes } from "./routes/posts.js";
import { userRoutes } from "./routes/users.js";
import { checkoutRoutes } from "./routes/checkout.js";
import { statsRoutes } from "./routes/stats.js";
import { subscribeRoutes } from "./routes/subscribe.js";

const here = path.dirname(fileURLToPath(import.meta.url));

const PORT = Number(process.env.PORT) || 3000;

export const app = express();

// The Vite dev server is a different origin (5173), so the browser needs to be
// told this API will answer it. In the built demo the client is served from
// this same process and the header is redundant but harmless.
app.use(cors());

// Base64 images are stored inline in a post, and the client caps uploads at
// 100 KB. Express's 100 KB default limit would reject those once base64
// encoding adds its third, so the ceiling is raised to leave room.
app.use(express.json({ limit: "1mb" }));

// Runs on every request so routes can read req.user. It never rejects —
// requireAuth and requireAdmin do that.
app.use(attachUser);

app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/users", userRoutes);
app.use("/api/checkout", checkoutRoutes);
app.use("/api/stats", statsRoutes);
app.use("/subscribe", subscribeRoutes);

// Lets the client label itself honestly instead of offering features that
// cannot work. Only booleans leave here — never a key, not even a masked one.
app.get("/api/config", (_req, res) => {
  res.json({
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    mailchimp: Boolean(process.env.MAILCHIMP_API_KEY),
    sendgrid: Boolean(process.env.SENDGRID_API_KEY),
  });
});

// In the demo the built client is served by this process, so there is one
// command and one port. If the build has not been run the directory simply
// does not exist and these two lines do nothing.
const clientDist = path.join(here, "..", "client", "dist");
app.use(express.static(clientDist));

// The client is a single-page app: any unmatched, non-API GET has to return
// index.html so a deep link like /articles/:id survives a page refresh.
app.get(/^(?!\/api|\/subscribe).*/, (req, res, next) => {
  if (req.method !== "GET") return next();
  res.sendFile(path.join(clientDist, "index.html"), (err) => {
    if (err) next();
  });
});

// Catch-all error handler. Any throw a route did not handle itself arrives
// here, so the response is a clean JSON 500 instead of Express's default page,
// which prints a stack trace. The detail is logged server-side, never sent to
// the client — the same rule the rest of the API follows. Must be registered
// last, after every route, and must take four arguments for Express to treat
// it as error middleware.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err?.message);
  if (res.headersSent) return;
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

// Imported by the tests, which start this file as a real process; only run
// directly does it bind a port.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
    console.log(`Database: ${DB_PATH}`);
    if (usingEphemeralSecret) {
      console.log(
        "No JWT_SECRET set — using a random one for this process. " +
          "Sessions will not survive a restart."
      );
    }
  });
}

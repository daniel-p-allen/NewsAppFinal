// Test support.
//
// The rule these follow: the tests adapt to the code, not the other way round.
// Nothing in server/ is restructured to make it reachable. The server is
// started the way a user starts it — as a process, with `node server.js` — and
// driven over HTTP, so what is under test is the real thing including its
// wiring, its middleware order and its JSON parsing.
//
// PORT, DB_PATH and JWT_SECRET are ordinary configuration the demo uses too;
// they are not hooks added for testing.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const serverDir = join(dirname(fileURLToPath(import.meta.url)), "..");

let port = 4300 + Math.floor(Math.random() * 400);

export async function startServer() {
  const dir = mkdtempSync(join(tmpdir(), "newsapp-test-"));
  const dbPath = join(dir, "test.db");
  const baseUrl = `http://127.0.0.1:${++port}`;

  const child = spawn(process.execPath, ["server.js"], {
    cwd: serverDir,
    env: {
      ...process.env,
      PORT: String(port),
      DB_PATH: dbPath,
      // Fixed so a forged-token test can be sure which secret it is defeating.
      JWT_SECRET: "test-secret-not-used-anywhere-real",
      // Any real key in the developer's environment must not reach a test run.
      SENDGRID_API_KEY: "",
      MAILCHIMP_API_KEY: "",
      STRIPE_SECRET_KEY: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  const output = [];
  child.stdout.on("data", (d) => output.push(String(d)));
  child.stderr.on("data", (d) => output.push(String(d)));

  await waitForServer(baseUrl, child, output);

  // Seeding runs against the same database once the schema exists.
  await run(process.execPath, ["seed.js"], { DB_PATH: dbPath });

  return {
    baseUrl,
    output,
    async stop() {
      child.kill();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

function run(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: serverDir,
      env: { ...process.env, ...env },
      stdio: "ignore",
    });
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${args[0]} exited ${code}`))
    );
  });
}

async function waitForServer(baseUrl, child, output) {
  const deadline = Date.now() + 10_000;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Server exited early:\n${output.join("")}`);
    }
    try {
      await fetch(`${baseUrl}/api/config`);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 50));
    }
  }
  throw new Error(`Server did not start:\n${output.join("")}`);
}

// A thin wrapper so each test reads as one line of intent rather than four
// lines of fetch boilerplate.
export async function api(baseUrl, method, path, { token, body } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  return { status: res.status, body: json, text };
}

export async function login(baseUrl, email, password = "password123") {
  const res = await api(baseUrl, "POST", "/api/auth/login", {
    body: { email, password },
  });
  if (res.status !== 200) {
    throw new Error(`Login failed for ${email}: ${res.status} ${res.text}`);
  }
  return res.body.token;
}

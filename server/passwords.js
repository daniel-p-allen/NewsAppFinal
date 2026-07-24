// Password hashing.
//
// scrypt comes from Node's own crypto module. bcrypt and argon2 are the more
// usual choices, but both are native modules that have to compile on the
// machine running them — the exact dependency this rewrite exists to remove.
// scrypt is a memory-hard KDF designed for passwords and is a legitimate
// choice here; what would not be legitimate is a plain SHA of the password,
// which is why the salt and cost parameters below are explicit.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

export async function hashPassword(password) {
  const salt = randomBytes(SALT_LENGTH).toString("hex");
  const derived = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  // A malformed or missing hash must fail closed, never throw its way into a
  // 500 that a caller could read as "not a login problem".
  if (typeof stored !== "string" || !stored.includes(":")) return false;

  const [salt, expectedHex] = stored.split(":");
  const expected = Buffer.from(expectedHex, "hex");
  if (expected.length !== KEY_LENGTH) return false;

  const derived = await scryptAsync(password, salt, KEY_LENGTH);

  // timingSafeEqual, not ===, so the comparison cannot leak how much of the
  // hash matched through how long it took to answer.
  return timingSafeEqual(derived, expected);
}

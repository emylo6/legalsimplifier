// Container-startup twin of scripts/seedUser.mts: creates the sign-in user if it
// doesn't exist yet. Plain JS + better-sqlite3 because the Docker runtime image has
// neither tsx nor the source tree. Hash format (salt:derivedKey, hex, scrypt 64-byte
// key) MUST stay in sync with lib/auth/password.ts or login breaks.
import Database from "better-sqlite3";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";

const SCRYPT_KEY_LENGTH = 64;
const SALT_LENGTH_BYTES = 16;

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl || !databaseUrl.startsWith("file:")) {
  console.error("DATABASE_URL must be a file: SQLite URL, got:", databaseUrl);
  process.exit(1);
}
const databasePath = databaseUrl.slice("file:".length);

const email = process.env.SEED_USER_EMAIL ?? "dev@example.com";
const password = process.env.SEED_USER_PASSWORD ?? "changeme123";

const db = new Database(databasePath);
try {
  const existingUser = db.prepare('SELECT id FROM "User" WHERE email = ?').get(email);
  if (existingUser) {
    console.log(`Sign-in user already exists, leaving it untouched: ${email}`);
  } else {
    const salt = randomBytes(SALT_LENGTH_BYTES).toString("hex");
    const derivedKey = scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString("hex");
    db.prepare(
      'INSERT INTO "User" (id, email, passwordHash, name) VALUES (?, ?, ?, ?)'
    ).run(randomUUID(), email, `${salt}:${derivedKey}`, "Local Dev");
    console.log(`Seeded sign-in user: ${email}`);
  }
} finally {
  db.close();
}

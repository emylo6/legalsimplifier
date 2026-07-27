import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// ponytail: node:crypto's scrypt is stdlib and sufficient for a single local-dev
// user set - no bcrypt/argon2 dependency needed. Swap to a dedicated password
// library only if this ever handles real client-facing signup at scale.
const SCRYPT_KEY_LENGTH = 64;
const SALT_LENGTH_BYTES = 16;

export function hashPassword(plainTextPassword: string): string {
  const salt = randomBytes(SALT_LENGTH_BYTES).toString("hex");
  const derivedKey = scryptSync(plainTextPassword, salt, SCRYPT_KEY_LENGTH).toString("hex");
  return `${salt}:${derivedKey}`;
}

export function verifyPassword(plainTextPassword: string, storedHash: string): boolean {
  const [salt, derivedKeyHex] = storedHash.split(":");
  if (!salt || !derivedKeyHex) return false;
  const candidateKey = scryptSync(plainTextPassword, salt, SCRYPT_KEY_LENGTH);
  const storedKey = Buffer.from(derivedKeyHex, "hex");
  return candidateKey.length === storedKey.length && timingSafeEqual(candidateKey, storedKey);
}

// Seeds (or updates the password of) the local-dev sign-in user. Run with:
//   npx tsx scripts/seedUser.mts
// Credentials come from SEED_USER_EMAIL / SEED_USER_PASSWORD in .env (see .env.example);
// falls back to the documented dev defaults if unset.
import "dotenv/config";
import { prisma } from "../lib/db.ts";
import { hashPassword } from "../lib/auth/password.ts";

const email = process.env.SEED_USER_EMAIL ?? "dev@example.com";
const password = process.env.SEED_USER_PASSWORD ?? "changeme123";

const user = await prisma.user.upsert({
  where: { email },
  update: { passwordHash: hashPassword(password) },
  create: { email, passwordHash: hashPassword(password), name: "Local Dev" },
});

console.log(`Seeded dev user: ${user.email}`);

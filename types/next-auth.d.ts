import type { DefaultSession } from "next-auth";

// Augment the default session type with the User.id set in auth.ts's
// jwt/session callbacks - the default type only carries name/email/image.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }
}

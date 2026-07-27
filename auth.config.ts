import type { NextAuthConfig } from "next-auth";

// Split out of auth.ts so middleware (Edge runtime) never bundles the Credentials
// provider's authorize() - that pulls in Prisma/node:crypto, which the Edge
// runtime can't run. Middleware only needs this config to verify the JWT and
// decide redirect-vs-401; auth.ts adds the providers for the Node.js runtime.
export const authConfig = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
} satisfies NextAuthConfig;

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Auth (local dev)

Every page and API route requires sign-in (Task 3.6) so uploads and reviews are tied to
a real user for the BR-9 audit trail. To get a working local login:

1. Copy `.env.example` to `.env` and set `AUTH_SECRET` (generate one with `npx auth secret`).
2. Run the migrations: `npx prisma migrate dev`.
3. Seed the dev user: `npx tsx scripts/seedUser.mts` — creates/updates a user from
   `SEED_USER_EMAIL` / `SEED_USER_PASSWORD` in `.env` (defaults: `dev@example.com` /
   `changeme123` if unset). Change these before using the app outside a single
   developer's machine.
4. Sign in at `/login` with those credentials.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

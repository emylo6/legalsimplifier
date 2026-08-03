# Legal Language Simplifier

Paste or upload a legal document and get a plain-language explanation tailored to your
audience — General Public, Business Executive, or Disputes Client — in English,
Traditional Chinese, or both. Every generation is saved with confidence flags and goes
through a human review queue before it can be exported. Proof of concept; output is not
legal advice.

## Run the demo (no API key needed)

The app ships with a demo mode (`MOCK_LLM=1`, already set in `.env`): both LLM passes
return a realistic canned Gemini-style output for the built-in sample document, with a
short simulated delay. No network, no key, no cost.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in:

- **Email:** `dev@example.com`
- **Password:** `changeme123`

The first page load compiles for ~15 seconds; everything after is fast.

### Suggested walkthrough

1. Click **Try a sample document** (a Hong Kong tenancy agreement loads).
2. Tick all three reader personas, keep language **English**, click **Simplify**.
3. Switch between the persona tabs — same document, three different explanations.
4. Hover the underlined glossary terms in the text for plain-language tooltips.
5. Re-run with language **Bilingual** to show English and 繁體中文 side by side.
6. Open **Review queue** → the generation → point out the **Confidence flags** callout
   (what the model was unsure about, for a human reviewer to check).
7. Approve it to unlock the Word / PDF / email export buttons.

## Fresh machine setup

Only needed if this repo was just cloned:

```bash
npm install
```

Then copy `.env.example` to `.env`, set `AUTH_SECRET` (`npx auth secret`) and
`MOCK_LLM=1`, and run:

```bash
npx prisma migrate dev
```

```bash
npx tsx scripts/seedUser.mts
```

`seedUser.mts` creates the sign-in user from `SEED_USER_EMAIL` / `SEED_USER_PASSWORD`
in `.env`. Change these before using the app outside a single developer's machine.

## Switching to real AI providers

Remove `MOCK_LLM=1` from `.env` and configure a provider. Gemini is the default:
set `GEMINI_API_KEY` and `GEMINI_MODEL`. DeepSeek and Claude are also supported via
`DRAFT_PROVIDER` / `SELF_CHECK_PROVIDER` — see `.env.example` for the full reference,
including the "draft cheap, check strong" two-model setup.

## Project notes

- Next.js (App Router) + Tailwind, Prisma/SQLite, NextAuth credentials login.
- Personas and prompt rules: `lib/personas/` (verbatim from `business-specification.md`).
- LLM pipeline: `lib/llm/` — draft pass, self-check pass, provider switch, demo mock.
- Sanity checks: `npx tsx scripts/checkMockLlm.mts`, `checkProviderSwitch.mts`,
  `checkBilingual.mts`.
- Docker setup available (`Dockerfile`, SQLite on a `/data` volume).

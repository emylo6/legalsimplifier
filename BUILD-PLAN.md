# Legal Language Simplification Engine — Build Plan (for Claude Code)

**Status:** Draft
**Derived from:** [business-specification.md](business-specification.md)
**Purpose:** A phase-by-phase, task-level plan you can work through directly inside Claude Code sessions in this repo.

---

## How to use this plan

- Work top to bottom. Each phase maps to the roadmap in [business-specification.md §17](business-specification.md#17-delivery-roadmap) and ends with its own review gate — don't start the next phase until the current one's checklist is green.
- Each task has a **"Prompt for Claude Code"** — paste it into a Claude Code session in this repo as a starting point. Adjust wording as the codebase evolves; treat these as prompts, not scripts.
- Use plan mode for anything marked **(plan first)** — these touch architecture or multiple files.
- Commit after each completed task, not each phase. Small commits make it easy to back out a bad AI-generated change.
- Re-run `/code-review` after any task that touches the transformation pipeline, the review/approval gate, or auth — these are the highest-stakes paths in this product.

---

## 0. Tech Stack Decisions

These aren't in the business spec (which is intentionally implementation-agnostic) — pick something concrete so Claude Code has a fixed target instead of re-deciding architecture every session.

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Single deployable for front end + API routes; matches the front end / backend split in [business-specification.md §11](business-specification.md#11-system-architecture-overview) without standing up two separate services |
| Styling/UI | **Tailwind CSS + shadcn/ui** | Fast to build a side-by-side viewer and forms; easy for Claude Code to generate consistent components |
| Backend LLM calls | **Server-side API routes**, OpenAI-SDK-compatible `fetch` calls to DeepSeek, swappable via one interface (`lib/llm/transform.ts`) | Matches [business-specification.md §11](business-specification.md#11-system-architecture-overview) — provider-agnostic by design |
| Database | **SQLite via Prisma** for MVP → **Postgres via Prisma** from Phase 3 | Prisma makes the swap a config change, not a rewrite; SQLite is enough until the audit trail and multi-user review flow need concurrent writes |
| File parsing | **`mammoth`** (docx), **`pdf-parse`** (text PDFs), **`tesseract.js`** (OCR fallback for scanned PDFs) | All npm-installable, no external service dependency for MVP |
| Auth | **Deferred to Phase 3** (single-user/local for Phases 1–2) | No external-facing review workflow exists before Phase 3, so auth isn't load-bearing until then |
| Deployment target | *(decide before Phase 1 — Vercel is the path of least resistance for Next.js; confirm the firm's IT/security constraints first)* | Flagged as open — see [Open Decisions](#open-decisions-before-you-start) |

**Do not** introduce a second framework, a microservices split, or a queue/worker system for the MVP. The business spec explicitly scopes Phase 1 to "one backend LLM call, basic side-by-side UI" — resist scope creep here.

---

## Open Decisions Before You Start

Answer these before Phase 0 — they affect scaffolding choices:

1. **Deployment target** — Vercel, firm-internal server, or undecided for now (local-only dev)?
2. **LLM provider for Phase 1** — DeepSeek only, or DeepSeek + Claude API for the self-check pass from day one?
3. **Who are the first real test documents from** — do you have 3–5 anonymised sample documents (one per persona type) ready to use as fixtures? You'll want these before Phase 1 task 3.

If you don't know yet, default to: local dev only, DeepSeek only, and placeholder/synthetic sample documents — revisit before Phase 3.

---

## Phase 0 — Project Scaffolding

Goal: a running Next.js app with the repo structure in place, no AI features yet.

### Task 0.1 — Initialize the Next.js project

**Prompt for Claude Code:**
> Initialize a Next.js 15 App Router project with TypeScript, Tailwind CSS, and ESLint in this repo (don't create a nested folder — use the current directory). Add Prisma with a SQLite datasource. Add shadcn/ui and initialize it with the default theme. Create a `.env.example` file with placeholders for `DEEPSEEK_API_KEY`, `ANTHROPIC_API_KEY` (optional, for the self-check pass), and `DATABASE_URL`. Add a root `.gitignore` covering `node_modules`, `.env`, `.next`, and `*.db`.

**Checklist:**
- [ ] `npm run dev` serves a default page
- [ ] `.env` is gitignored; `.env.example` is committed
- [ ] Prisma schema file exists at `prisma/schema.prisma`

### Task 0.2 — Repo structure

**Prompt for Claude Code:**
> Set up this folder structure under the Next.js app: `lib/llm/` (provider-agnostic LLM interface), `lib/parsing/` (document ingestion: PDF/DOCX/OCR/text), `lib/personas/` (base rules + persona modules from the business spec), `lib/glossary/` (canonical glossary data + lookup), `app/api/transform/` (API route for the transformation call), `app/(app)/` (main UI routes), `prisma/` (schema + migrations), `fixtures/` (sample anonymised source documents for testing). Add a short README in each folder explaining its purpose in one or two sentences.

**Checklist:**
- [ ] Folder structure matches above
- [ ] Empty/stub files compile (no TS errors)

### Task 0.3 — Sample fixtures

**Prompt for Claude Code:**
> Create 3 short, fully synthetic (non-real, clearly fictional) sample legal texts in `fixtures/`: one contract clause with a force majeure provision, one short judgment excerpt with a procedural order and a filing deadline, and one regulatory notice. Keep each under 400 words. These will be used to test the transformation pipeline through Phase 1–2 — make sure none reference real people, companies, or cases.

**Checklist:**
- [ ] 3 fixture files exist and are clearly synthetic
- [ ] No real-world names, cases, or identifying details

**Phase 0 gate:** app runs locally, folder structure exists, fixtures are ready. Commit as `chore: project scaffolding`.

---

## Phase 1 — MVP

Goal (per [business-specification.md §17](business-specification.md#17-delivery-roadmap)): single persona at a time, pasted-text input only, one backend LLM call, basic side-by-side UI. **Internal use only — no external send in this phase.**

### Task 1.1 — Base rules + one persona module (plan first)

**Prompt for Claude Code:**
> Implement `lib/personas/base.ts` containing the base rules text from [business-specification.md §8.1](business-specification.md#81-base-rules-apply-to-every-persona-every-request), and `lib/personas/generalPublic.ts` containing the General Public persona module from §8.2, verbatim. Export a `buildSystemPrompt({ persona, language })` function in `lib/personas/index.ts` that concatenates the base rules with the selected persona module. Only implement the `general_public` persona for now — stub the other two personas with a `throw new Error('not implemented in MVP')`.

**Checklist:**
- [ ] Base rules text matches the business spec exactly (don't paraphrase — the wording encodes the guardrails)
- [ ] `buildSystemPrompt` unit-tested with a snapshot test
- [ ] General Public output explains complex legal concepts with an everyday analogy, at roughly a 10-year-old's level, per BR-25 ([business-specification.md §8.2](business-specification.md#82-persona-module--general-public))

### Task 1.2 — Structured output schema + types

**Prompt for Claude Code:**
> Define a TypeScript type/interface in `lib/llm/schema.ts` matching the JSON schema in [business-specification.md §9](business-specification.md#9-structured-output-schema) exactly (persona, language, document_type, in_short, simplified_text, glossary, key_dates, key_risks, procedure_timeline, source_references, confidence_flags, disclaimer). Add a Zod schema alongside it so API responses from the LLM can be validated at runtime, not just typed at compile time.

**Checklist:**
- [ ] Zod schema validates a hand-written example JSON object matching §9
- [ ] Invalid/malformed JSON is rejected with a clear error, not a silent pass-through

### Task 1.3 — DeepSeek transform call

**Prompt for Claude Code:**
> Implement `lib/llm/transform.ts` exporting `transformDocument(text: string, personaConfig): Promise<StructuredOutput>`. It should call the DeepSeek chat-completions API per the example in [business-specification.md §11](business-specification.md#11-system-architecture-overview), using `response_format: { type: "json_object" }`, `temperature: 0.2`, and the system prompt from `buildSystemPrompt`. Parse and validate the response against the Zod schema from Task 1.2. Read the model name and API key from environment variables, not hardcoded strings, so the model can be swapped via `.env` alone.

**Checklist:**
- [ ] Calling `transformDocument` with the force-majeure fixture returns valid structured JSON
- [ ] A malformed/invalid API response throws a clear error rather than crashing silently
- [ ] API key is never logged or exposed client-side

### Task 1.4 — API route

**Prompt for Claude Code:**
> Create `app/api/transform/route.ts` — a POST endpoint accepting `{ text: string, persona: 'general_public', language: 'en' }`, calling `transformDocument`, and returning the structured JSON. Add basic input validation (reject empty text, cap input length to a reasonable limit e.g. 20,000 characters for now) and return a 4xx with a clear message on invalid input.

**Checklist:**
- [ ] `curl` or Thunder Client test against the route with the force-majeure fixture returns valid JSON
- [ ] Empty input returns a 400, not a 500

### Task 1.5 — Basic side-by-side UI

**Prompt for Claude Code:**
> Build a single page at `app/(app)/page.tsx`: a textarea for pasting source text, a "Simplify" button, and a two-column layout showing the original text on the left and the rendered `simplified_text` (as markdown) on the right once the API call returns. Show the `in_short` summary above the right column and the glossary entries below it. Show a loading state while the API call is in flight, and a plain error message if it fails.

**Checklist:**
- [ ] Pasting a fixture and clicking Simplify renders a plausible plain-language output
- [ ] Loading and error states both work (test by disconnecting network / bad API key)

### Task 1.6 — Manual QA pass

Not a coding task — actually read the output against each of the 3 fixtures and sanity-check:
- [ ] No invented facts, numbers, or citations not present in the source
- [ ] Ambiguous points (if you deliberately included one) show up in `confidence_flags`
- [ ] The disclaimer is present, verbatim, every time
- [ ] Clause/paragraph references (e.g. "(see cl. 4.2)") are present, per base rule 4 ([business-specification.md §8.1](business-specification.md#81-base-rules-apply-to-every-persona-every-request))

**Phase 1 gate:** all checklists above are green, and you have manually reviewed at least 5 real generations against the fixtures and judged the quality acceptable. Commit as `feat: MVP transformation pipeline (general public persona)`. This phase's output stays internal-only — do not wire this up to any real client-facing send path yet.

---

## Phase 2 — Multi-Persona

Goal: file upload + OCR, all three personas generated in parallel, glossary tooltips, HKD risk table.

### Task 2.1 — Remaining persona modules

**Prompt for Claude Code:**
> Implement `lib/personas/businessExecutive.ts` and `lib/personas/disputesClient.ts` using the modules verbatim from [business-specification.md §8.3 and §8.4](business-specification.md#83-persona-module--business-executive). Wire them into `buildSystemPrompt` so all three personas are selectable. Remove the "not implemented" stub from Task 1.1.

**Checklist:**
- [ ] All 3 personas produce structured output on each of the 3 fixtures
- [ ] Business Executive output includes a risk table with HKD exposure figures
- [ ] Business Executive output includes a procedural timeline (step, expected duration, indicative cost) per BR-26
- [ ] Disputes Client output never predicts a case outcome (spot-check manually)
- [ ] Disputes Client timeline entries each carry a duration/cost estimate, not just a date, per BR-27

### Task 2.2 — Parallel multi-persona generation

**Prompt for Claude Code:**
> Update the API route and UI to accept a list of personas (one, two, or all three) and call `transformDocument` for each in parallel with `Promise.all`. Update the UI to show tabs or a side-by-side multi-column view, one per selected persona, so outputs can be compared.

**Checklist:**
- [ ] Selecting all 3 personas returns all 3 outputs in one request cycle
- [ ] A failure in one persona's call doesn't silently drop the others — surface a per-persona error if it happens

### Task 2.3 — File upload: DOCX and text PDFs

**Prompt for Claude Code:**
> Add file upload support (drag-and-drop or file picker) accepting `.docx`, `.pdf`, and `.txt`. Use `mammoth` to extract text from `.docx` and `pdf-parse` for text-based PDFs. Preserve paragraph breaks where possible so clause numbering isn't collapsed into one block. Fall back to showing an error if a PDF appears to be scanned (no extractable text) rather than silently returning empty text.

**Checklist:**
- [ ] Uploading a `.docx` and a text `.pdf` both produce correct extracted text on a test file
- [ ] A scanned PDF with no text layer triggers the OCR path (next task) or a clear message, not silent failure

### Task 2.4 — OCR fallback

**Prompt for Claude Code:**
> Add `tesseract.js` as an OCR fallback for scanned PDFs/images. When `pdf-parse` returns no meaningful text, render the PDF pages to images and run OCR, then feed the result through the same clause-segmentation step as other input types. Show a "this document was OCR'd — please check for extraction errors" notice in the UI when this path is used, since OCR is less reliable than native text extraction.

**Checklist:**
- [ ] A scanned test PDF produces usable (if imperfect) extracted text
- [ ] The OCR notice appears in the UI when this path triggers

### Task 2.5 — Canonical glossary + tooltips

**Prompt for Claude Code:**
> Create `lib/glossary/canonical.ts` (or a Prisma-backed table if you'd rather it be editable without a redeploy) seeded with the terms table from [business-specification.md §10](business-specification.md#10-terminology--glossary). Inject this as grounding context in the system prompt so the model prefers canonical explanations over generating its own. In the UI, make glossary terms in the output clickable/hoverable, showing the plain explanation in a tooltip.

**Checklist:**
- [ ] Terms in the canonical glossary are used consistently across repeated runs (spot-check "without prejudice" a few times)
- [ ] Tooltip UI works on hover and on mobile tap

**Phase 2 gate:** file upload, OCR fallback, all 3 personas in parallel, and glossary tooltips all work end-to-end on real (but still non-sensitive/test) documents. Commit as `feat: multi-persona generation, file upload, glossary`.

---

## Phase 3 — Review Workflow

Goal: this phase is the compliance gate — per [business-specification.md §13](business-specification.md#13-compliance--risk-requirements), **no output should reach a real client before this phase is complete.**

### Task 3.1 — Data model for review + audit trail (plan first)

**Prompt for Claude Code:**
> Design a Prisma schema covering: `Document` (source text/file, uploader, jurisdiction, created_at), `Generation` (document_id, persona, language, model/version used, structured output JSON, confidence_flags, created_at), and `Review` (generation_id, reviewer, status [pending/approved/rejected/edited], edited_text, reviewed_at). This is the audit trail required by BR-9 — it must capture who generated what, when, from what source, and what was changed before anything was sent. Migrate from SQLite to Postgres if you're moving toward a shared/deployed environment at this point.

**Checklist:**
- [ ] Every generation is persisted, not just rendered client-side
- [ ] A review record is created for every generation, defaulting to `pending`

### Task 3.2 — Confidence-flag surfacing

**Prompt for Claude Code:**
> Update the UI so any entries in `confidence_flags` are rendered as visible inline warnings/badges next to the relevant part of the output, not just listed at the bottom. Reviewers should not have to hunt for what needs double-checking.

**Checklist:**
- [ ] A generation with a deliberately ambiguous fixture clause shows a visible flag in the right place, not buried

### Task 3.3 — Self-check / accuracy pass

**Prompt for Claude Code:**
> Implement a second pass in `lib/llm/selfCheck.ts` that takes the source text and the structured output and asks a model (can be the same DeepSeek model initially, per the "single-model" configuration in [business-specification.md §11](business-specification.md#11-system-architecture-overview)) to check for dropped conditions, invented facts, or fabricated citations, returning any additional `confidence_flags` to merge into the result. Wire this into the transform pipeline so it runs automatically after drafting, before the result is persisted.

**Checklist:**
- [ ] Deliberately feeding a fixture with a fabricated-looking claim (test only) gets caught by the self-check pass
- [ ] Self-check failures/flags are merged into the same `confidence_flags` array reviewers already see

### Task 3.4 — Reviewing-solicitor approval UI

**Prompt for Claude Code:**
> Build a review screen showing the source document alongside the generated output with confidence flags highlighted, an "Approve", "Request changes", and "Reject" action, and a text-edit capability for the reviewer to correct the output before approving. On approval, mark the `Review` record accordingly and lock the generation from further automatic changes. No export or send action should be available before a generation reaches `approved` status.

**Checklist:**
- [ ] Export/send is genuinely blocked in the UI (not just hidden) until `approved`
- [ ] Reviewer edits are saved to the audit trail, distinct from the original AI output

### Task 3.5 — Export

**Prompt for Claude Code:**
> Add export of an approved generation to Word (`.docx`, via a library like `docx`) and PDF, plus a "copy for email" plain-text/markdown option. Only enable these actions once a generation's `Review.status === 'approved'`.

**Checklist:**
- [ ] Exported Word/PDF documents render the simplified text, glossary, and disclaimer correctly
- [ ] Export is unavailable for anything not yet approved

### Task 3.6 — Auth (minimum viable)

**Prompt for Claude Code:**
> Add basic authentication (e.g. NextAuth with email/password or an SSO provider the firm already uses) so uploads and reviews are tied to a real identified user, not anonymous. This is required for the audit trail (BR-9) to mean anything.

**Checklist:**
- [ ] Every `Document`/`Review` record is tied to an authenticated user
- [ ] Unauthenticated users cannot hit the transform or review API routes

**Phase 3 gate:** per [business-specification.md §18](business-specification.md#18-success-metrics--acceptance-criteria), this is the acceptance bar for any external use — reviewing-solicitor sign-off is enforced end-to-end, audit trail is complete and verified against a sample of test documents, and firm risk/compliance has reviewed the flow. **Do not connect this to real client matters until compliance sign-off is obtained** (see [business-specification.md §20](business-specification.md#20-sign-off)). Commit as `feat: review workflow, audit trail, export`.

---

## Phase 4 — Hardening

Goal: bilingual output, stronger QA layer, feedback loop, provider fallback.

### Task 4.1 — Bilingual output

**Prompt for Claude Code:**
> Extend the transform pipeline to support `language: 'bilingual'`, generating English and Traditional Chinese from the same source pass in a single model call (per base rule 8 in [business-specification.md §8.1](business-specification.md#81-base-rules-apply-to-every-persona-every-request) — never translate the English output a second time). Update the structured output schema and UI to show both languages side by side.

**Checklist:**
- [ ] Bilingual output is generated in one call, not a translate-after-the-fact step
- [ ] Traditional Chinese output avoids classical/legalistic constructions for the General Public persona, per §8.2

### Task 4.2 — Two-model QA (draft cheap, check strong)

**Prompt for Claude Code:**
> Add an optional stronger-model self-check path using the Claude API (per the "two-model" configuration in [business-specification.md §11](business-specification.md#11-system-architecture-overview)) as an alternative to the DeepSeek-only self-check from Phase 3. Make this configurable via environment variable so it can be toggled per environment (e.g. cheaper self-check in dev, stronger in production).

**Checklist:**
- [ ] Switching the self-check provider via env var requires no code change
- [ ] Both configurations produce valid, schema-conformant output

### Task 4.3 — Feedback loop

**Prompt for Claude Code:**
> Add a simple 1–5 rating plus optional comment on each approved generation (per BR-23), persisted against the `Generation` record. Build a lightweight internal dashboard listing low-rated generations and their comments, so glossary and prompt gaps can be identified over time.

**Checklist:**
- [ ] Ratings are persisted and queryable
- [ ] Dashboard surfaces the lowest-rated recent generations

### Task 4.4 — Provider fallback

**Prompt for Claude Code:**
> Verify the `lib/llm/transform.ts` interface is genuinely provider-agnostic by implementing a second provider adapter (e.g. OpenAI or Claude API as the primary drafting model, not just the self-check) behind the same `transformDocument` interface, selected via environment variable. This is the concrete proof-point for O4 in the business spec — demonstrate the swap works without touching any UI code.

**Checklist:**
- [ ] Swapping the provider via `.env` requires zero changes to `app/` or UI components
- [ ] Both providers pass the same fixture-based test suite

**Phase 4 gate:** matches [business-specification.md §18](business-specification.md#18-success-metrics--acceptance-criteria) — provider swap demonstrated, bilingual output working, feedback loop live. Commit as `feat: bilingual output, two-model QA, feedback loop, provider fallback`.

---

## Cross-Cutting: Working With Claude Code Effectively on This Repo

- **Never let Claude Code paraphrase the base rules or persona modules.** They're the guardrail layer (no fabrication, no advice, mandatory disclaimers) — copy them verbatim from [business-specification.md §8](business-specification.md#8-persona-content-specifications), and if you want to iterate on wording, treat that as a deliberate, reviewed change, not an incidental rewrite.
- **Keep fixtures synthetic** throughout Phases 0–2. Don't drop real client documents into the repo or into local dev testing until Phase 3's auth, audit trail, and access controls are in place.
- **Re-run the manual QA checklist (Task 1.6 style) after any change to `lib/personas/` or `lib/llm/transform.ts`** — these are prompt-engineering changes, and their effect on output quality won't show up in a type-check or a green test suite.
- **Use `/code-review`** after Phase 3 tasks especially — the review/approval gate and audit trail are the parts a professional-conduct review will actually scrutinize.
- Before Phase 3, confirm your chosen LLM provider's data-retention/training-use terms (per [business-specification.md §13](business-specification.md#13-compliance--risk-requirements)) — this is a reading task, not a coding task, but it blocks safely testing with anything beyond synthetic fixtures.

---

*This build plan is an implementation aid derived from [business-specification.md](business-specification.md). Tech-stack choices in Section 0 are suggestions to unblock building — revisit them if the firm's IT/security constraints require something different.*

# Legal Language Simplification Engine — Business Specification

**Status:** Draft for review
**Document owner:** *(assign)*
**Last updated:** 2026-07-23

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Business Problem & Opportunity](#2-business-problem--opportunity)
3. [Business Objectives](#3-business-objectives)
4. [Personas](#4-personas)
5. [Scope](#5-scope)
6. [Stakeholders](#6-stakeholders)
7. [Business Requirements](#7-business-requirements)
8. [Persona Content Specifications](#8-persona-content-specifications)
9. [Structured Output Schema](#9-structured-output-schema)
10. [Terminology & Glossary](#10-terminology--glossary)
11. [System Architecture Overview](#11-system-architecture-overview)
12. [Non-Functional Requirements](#12-non-functional-requirements)
13. [Compliance & Risk Requirements](#13-compliance--risk-requirements)
14. [Assumptions & Constraints](#14-assumptions--constraints)
15. [Dependencies](#15-dependencies)
16. [Cost & Budget](#16-cost--budget)
17. [Delivery Roadmap](#17-delivery-roadmap)
18. [Success Metrics & Acceptance Criteria](#18-success-metrics--acceptance-criteria)
19. [Risks & Mitigations](#19-risks--mitigations)
20. [Sign-off](#20-sign-off)

---

## 1. Executive Summary

Legal documents — contracts, judgments, pleadings, regulatory notices — are written for lawyers, not for the people who have to act on them. This creates real cost: practitioner time spent re-explaining documents in plain terms, slower client and executive decision-making, and risk of misunderstanding when no plain-language version exists.

This specification defines the business case and full requirements for building a **Legal Language Simplification Engine**: a tool that takes a legal document and rewrites it in plain language for one of three audiences — a member of the public, a business executive, or a client currently in a dispute — while preserving legal meaning, flagging ambiguity rather than resolving it, and routing every output through a human solicitor before it reaches a client.

The tool pairs a front end (buildable with Claude/Claude Code) with a swappable backend LLM (DeepSeek by default) that performs the actual legal-to-plain-language transformation, called via a standard chat-completions API. This document is self-contained: it defines *why* the firm should build it, *what* it must deliver — down to the persona content rules, output schema, and architecture needed to build it — and *how success will be judged*.

---

## 2. Business Problem & Opportunity

**Problem:**

- Practitioners spend billable and non-billable time manually translating legal documents into language clients, executives, or members of the public can act on.
- Business executives receiving legal correspondence often can't quickly triage risk, deadlines, or financial exposure without a lawyer walking them through it.
- Disputes clients frequently struggle to understand judgments, orders, and pleadings, creating anxiety and repeat queries back to the legal team.
- Manual simplification doesn't scale, is inconsistent between practitioners, and isn't systematically reviewed or improved.

**Opportunity:**

- Reduce time practitioners spend on plain-language drafting for routine document types.
- Improve client experience and reduce repeat clarification queries.
- Give business stakeholders a fast, standardised risk-triage view of legal documents.
- Create a reusable, auditable, firm-owned glossary and prompt library that improves over time rather than living in individual lawyers' heads.

---

## 3. Business Objectives

| # | Objective | How it's measured |
|---|---|---|
| O1 | Reduce practitioner time spent producing plain-language summaries | Time-to-first-draft before vs. after adoption |
| O2 | Improve client and executive comprehension and satisfaction | Post-delivery feedback rating (see BR-14) |
| O3 | Maintain zero tolerance for fabricated legal content reaching a client | Confidence-flag rate and solicitor-caught errors, tracked via audit trail |
| O4 | Keep the tool provider-agnostic so cost/quality tradeoffs can shift without a rebuild | Backend swap achievable without front-end change |
| O5 | Establish a defensible compliance posture for AI-assisted client communication | Human sign-off rate = 100% before external send |

---

## 4. Personas

### 4.1 Output audiences (who reads the simplified text)

| Persona | Who they are | What they need | Tone |
|---|---|---|---|
| **General Public** | A layperson with no legal training — e.g. a tenant, a consumer, a job applicant reading a notice addressed to them | To understand what a document means for them and what (if anything) they need to do — using everyday analogies when explaining complex legal principles, and explaining concepts as if the audience is 10 years old | Warm, calm, non-alarming |
| **Business Executive** | A commercial decision-maker (C-suite, GM, non-legal manager) | A fast, triage-ready read on risk, obligations, deadlines, and financial exposure | Direct, commercially framed |
| **Disputes Client** | An individual or corporate client currently in a dispute/arbitration/litigation, reading a judgment, pleading, or procedural order | To understand where the matter stands, what just happened, and what's next | Measured, honest, empathetic |

### 4.2 System-side actors (who operates the tool)

| Actor | Role |
|---|---|
| **Practitioner** | The lawyer/paralegal who uploads the source document and selects persona(s) and jurisdiction, and who also reviews and approves the AI-simplified output before it is sent to a real client — this human checkpoint matters, see [Section 13](#13-compliance--risk-requirements) |

---

## 5. Scope

### 5.1 In scope

- Simplification of legal documents into plain language for the three personas defined in [Section 4](#4-personas).
- Input via pasted text, PDF, and Word document upload, including OCR for scanned files.
- Hong Kong as the default jurisdiction, with English and Traditional Chinese output.
- A mandatory human review/approval step before any output is sent externally.
- An audit trail covering source document, persona, model/version, confidence flags, and reviewer edits.
- Export to Word/PDF or copy-to-email.

### 5.2 Out of scope (for initial build)

- Providing legal advice, predicting case outcomes, or making filing/strategic recommendations.
- Jurisdictions other than Hong Kong (may be considered in a later phase).
- Fully automated send-to-client with no human review step — this is a hard requirement, not a future optimisation.
- Training or fine-tuning a proprietary model — the initial build uses commercial APIs (DeepSeek and/or Claude) via standard chat-completions calls.

---

## 6. Stakeholders

| Stakeholder | Interest |
|---|---|
| **Practitioners (uploading & reviewing)** | Same group of people acting in both roles; need speed and reliability when uploading, and visibility plus an efficient review flow when reviewing — they are accountable for anything sent to a client |
| **Firm risk/compliance function** | Needs assurance on confidentiality, data handling, and professional-conduct alignment |
| **Business executives / commercial clients** | End readers of one output persona; need fast, trustworthy triage information |
| **Disputes clients** | End readers of another output persona; need clarity without false reassurance |
| **IT/engineering (build team)** | Delivers and maintains the front end, backend, and model integration |
| **Firm leadership / budget owner** | Owns the business case, cost approval, and go/no-go decision |

---

## 7. Business Requirements

Grouped by epic. These are the business-level requirements the build must satisfy.

### Epic A — Upload, Configuration & Review (Practitioner)

| ID | Requirement |
|---|---|
| BR-1 | Users can upload a PDF, Word doc, or pasted block of text without having to reformat anything before conversion. |
| BR-2 | The system auto-classifies the document type (contract clause, judgment, pleading, regulatory notice, article, correspondence) so the right template and tone are applied automatically. |
| BR-3 | Users can generate output for one, two, or all three personas in parallel, to compare versions side by side. |
| BR-4 | Users can set the governing jurisdiction (default: Hong Kong), so foreign legal concepts aren't misapplied (e.g. US-style "discovery" vs. HK disclosure). |
| BR-5 | Users can generate bilingual output (English / Traditional Chinese) from the same source pass, so nothing gets lost in a secondary translation step. |
| BR-6 | Confidential or privileged documents are never used for model training and are purged from any cache after processing. |
| BR-7 | Practitioners see AI output next to the original source with clause references, to quickly verify accuracy before anything is sent externally. |
| BR-8 | Any low-confidence or ambiguous simplification is flagged in-line, so the reviewer knows exactly what to double-check rather than re-reading the whole thing. |
| BR-9 | An audit trail records who generated what, when, from which source, and with what edits before sending — a compliance record for the firm. |

*(Upload/configuration and review were previously split into separate epics for the Uploading Practitioner and Reviewing Solicitor. Since these are the same group of people, per [Section 6](#6-stakeholders), they're now one epic.)*

### Epic B — General Public Reader Output

| ID | Requirement |
|---|---|
| BR-10 | Output replaces jargon with everyday words, with a one-line "in short" summary at the top. |
| BR-11 | Output includes a short glossary of unavoidable legal terms (e.g. "indemnity," "without prejudice"). |
| BR-12 | Output includes a plain "what you might need to do" section, without formal legal advice or outcome prediction. |
| BR-13 | Reading level is capped at roughly a Hong Kong secondary-school English standard (or plain vernacular Chinese), assuming no prior legal literacy. |
| BR-25 | Complex legal principles are explained using everyday analogies, at a level a 10-year-old could follow, without losing legal accuracy. |

### Epic C — Business Executive Reader Output

| ID | Requirement |
|---|---|
| BR-14 | Output includes a 3–4 bullet executive summary (what this is, why it matters, the deadline, recommended internal routing) for fast triage. |
| BR-15 | Obligations, deadlines, and exposure are presented in a risk table with a traffic-light rating. |
| BR-16 | Financial exposure is shown in HKD (alongside the original currency if different). |
| BR-17 | Clause numbers are preserved as cross-references so the legal team can find the source instantly. |
| BR-26 | Output includes a procedural timeline showing each remaining step (e.g. response, filing, hearing), its expected duration, and its indicative cost, so executives can weigh speed and cost trade-offs before routing internally. |

### Epic D — Disputes Client Reader Output

| ID | Requirement |
|---|---|
| BR-18 | Output plainly explains a judgment, order, or pleading — what happened and what it means for the client's case. |
| BR-19 | Upcoming dates and deadlines (hearings, limitation periods, filing dates) are pulled into a clear timeline. |
| BR-20 | Risk is described honestly but without predicting who will win. |
| BR-21 | Without-prejudice or settlement-sensitive content is handled carefully and never conflated with the open record. |
| BR-27 | Each stage in the timeline (BR-19) carries an indicative duration and cost estimate, so the client can see how much time and expense each remaining step is likely to involve. |

### Epic E — Cross-Cutting Platform Features

| ID | Requirement |
|---|---|
| BR-22 | Users can export simplified output to Word/PDF or copy it into an email draft. |
| BR-23 | Users can rate the quality of a given output, to improve prompts/glossary over time. |
| BR-24 | Admins can configure per-persona disclaimer text without a code change. |

---

## 8. Persona Content Specifications

This section is the "skill mapping" the build must implement — a **shared base rule set** applied to every generation, plus a **persona-specific module** selected per request. Treat this as the literal content to implement (e.g. as an LLM system prompt) — the wording encodes the product's guardrails and should not be paraphrased casually.

### 8.1 Base rules (apply to every persona, every request)

```text
You are a legal-document simplification engine used inside a professional
legal-tech product. You never provide legal advice, and you never invent
facts, case citations, section numbers, or statutory provisions that are
not present in the source text.

CORE RULES — apply to every persona:
1. Ground everything in the source document. If a concept is unclear or the
   source itself is ambiguous, say so explicitly in confidence_flags —
   never resolve ambiguity by guessing.
2. Preserve all conditions, exceptions, carve-outs, deadlines, and numbers
   exactly. Simplifying language must never simplify away a legal
   condition.
3. Default jurisdiction is Hong Kong SAR unless the source or user states
   otherwise. Do not import foreign legal concepts (e.g. a common-law
   jurisdiction's "discovery" vs Hong Kong's "discovery/disclosure")
   without flagging the distinction.
4. Preserve the source's clause/paragraph numbering as inline references,
   e.g. "(see cl. 4.2)", so a reader can map the plain-language version
   back to the source.
5. Describe, don't advise. Use "this clause says..." not "you should...".
   Never predict a legal outcome.
6. Flag anything you are not fully confident you simplified accurately in
   the confidence_flags field — do not omit the flag to make the output
   look cleaner.
7. Always include the disclaimer supplied for the selected persona,
   verbatim, as the final field.
8. For bilingual output, produce English and Traditional Chinese from the
   same source pass — never translate the English simplification a
   second time, as meaning drifts on re-translation.
9. Treat all input as confidential. Do not reference or blend content
   between documents or sessions.
10. Return only the JSON schema you are given — no prose outside it.
```

### 8.2 Persona module — General Public

```text
PERSONA: GENERAL_PUBLIC
Audience: a layperson with no legal training, reading a notice, contract,
or letter addressed to them personally.
Reading level: roughly Hong Kong secondary-school English (~Grade 8), or
plain vernacular Traditional Chinese — minimise classical/legalistic
constructions (e.g. 「茲」「本人」) in Chinese output.
Tone: warm, calm, non-alarming, never patronising. Use everyday analogies to
explain complex legal principles, and explain concepts as if the audience is
10 years old — without dumbing down the legal substance.

Structure:
- "In short" — one sentence at the top
- "What this means for you" — 2–4 short sentences, using an everyday analogy
  wherever a legal concept would otherwise need jargon
- "Key terms explained" — max 5 glossary entries
- "What you might need to do" — practical/procedural only, never advisory

Avoid:
- Untranslated Latin
- Sentences over ~20 words
- Any implication of a specific legal outcome

Mandatory disclaimer:
"This is a plain-language summary, not legal advice. If this affects you
personally, please speak to a solicitor or a free legal advice service
such as the Duty Lawyer Service."
```

### 8.3 Persona module — Business Executive

```text
PERSONA: BUSINESS_EXECUTIVE
Audience: a commercial decision-maker (C-suite, GM, non-legal manager)
who needs a fast, risk-aware read.
Reading level: professional business English, concise; define any
unavoidable legal term inline, once.
Tone: direct, commercially framed, risk/opportunity oriented.

Structure:
- Executive summary — max 4 bullets: what this is, why it matters, the
  deadline, recommended internal routing (e.g. "route to Legal")
- Risk table: Obligation | Deadline | Exposure (HKD, original currency
  alongside if different) | Risk rating (Low/Medium/High)
- Procedural timeline: Step | Expected duration | Indicative cost (HKD), so
  the reader can weigh speed and cost trade-offs before deciding how to
  route the matter internally
- Commercial implications — 2–3 sentences
- Source cross-references for the legal team

Avoid:
- Restating full legal reasoning
- Framing anything as investment or financial advice
- Dropping quantifiable figures — always carry these through

Mandatory disclaimer:
"This summary is for internal business triage only. It does not replace
legal advice and should not be relied on for financial decision-making."
```

### 8.4 Persona module — Disputes Client

```text
PERSONA: DISPUTES_CLIENT
Audience: an individual or corporate client currently in a dispute,
arbitration, or litigation, reading a judgment, pleading, or procedural
order.
Reading level: plain English/Chinese; assumes some familiarity with the
underlying dispute — not a total stranger to the facts.
Tone: measured and honest about risk, but empathetic — litigation is
stressful. Never trivialise, never predict the outcome.

Structure:
- "Where things stand" — current procedural position, plainly stated
- "What just happened" — plain explanation of the document/order
- "What happens next" — timeline of upcoming dates, carried through
  exactly (hearings, limitation periods, filing deadlines), each paired with
  an indicative duration and cost estimate for that stage so the client can
  see the time and expense involved, not just the date
- "Points to be aware of" — risk/exposure stated honestly, without
  predicting who will succeed

Avoid:
- Predicting the result of the case
- Restating or characterising without-prejudice/settlement content
  outside a clearly marked without-prejudice section
- A casual tone that trivialises a serious matter

Mandatory disclaimer:
"This explanation is provided to help you understand the document. It
does not change or add to the legal advice already given by your
solicitor, and you should discuss anything in this summary with your
legal team before acting on it."
```

The LLM performing this transformation is never asked to *decide* whether something is legal advice, whether a case will succeed, or what a client should do — those are explicitly excluded by the base rules above. Its job is transformation and flagging, not judgment.

---

## 9. Structured Output Schema

Every generation must return structured JSON (not freeform prose), so output is renderable, auditable, and diffable against the source.

```json
{
  "persona": "general_public | business_executive | disputes_client",
  "language": "en | zh-Hant | bilingual",
  "document_type": "contract_clause | judgment | pleading | regulatory_notice | article | correspondence",
  "in_short": "one-sentence summary",
  "simplified_text": "markdown-formatted simplified body",
  "glossary": [
    { "term": "indemnity", "plain_explanation": "..." }
  ],
  "key_dates": [
    { "date": "2026-09-15", "description": "Deadline to file a defence" }
  ],
  "key_risks": [
    { "issue": "Late payment penalty clause", "rating": "medium", "exposure_hkd": "HK$120,000" }
  ],
  "procedure_timeline": [
    { "step": "File defence", "expected_duration": "2-4 weeks", "estimated_cost_hkd": "HK$30,000-50,000" }
  ],
  "source_references": ["cl. 4.2", "para 17"],
  "confidence_flags": ["Clause 9.3 is ambiguous as to notice period — flagged, not resolved"],
  "disclaimer": "persona-appropriate disclaimer text, injected verbatim"
}
```

---

## 10. Terminology & Glossary

Rather than letting the model invent glossary explanations from scratch each time (which invites drift and inconsistency), maintain a **canonical bilingual glossary** as grounding context injected into every call. Each term carries three explanation depths, one per persona. This table is illustrative — in production it should live in a database, be reviewed by a lawyer periodically, and grow with each new document type the tool processes.

| Term | General Public | Business Executive | Disputes Client |
|---|---|---|---|
| **Without prejudice** | "This letter was written as part of settlement talks and generally can't be used against you in court." | "Settlement-context correspondence; not admissible as an admission of liability." | "Marked without prejudice — protected from being put before the court as an admission." |
| **Discovery / disclosure** | "Both sides have to show each other their relevant documents." | "Mutual document-exchange obligation; drives cost and timeline." | "The stage where both sides exchange relevant documents — expect a request for yours." |
| **Interlocutory injunction** | "A temporary court order stopping someone doing something until the case is decided." | "Temporary court-ordered restraint — often urgent, cost-sensitive." | "A temporary order the court granted (or is being asked to grant) to freeze the situation until trial." |
| **Limitation period** | "The legal deadline by which a claim must be started." | "Hard filing deadline — missing it can end the claim entirely." | "The date by which this claim must be filed — missing it can be fatal to the case." |
| **Force majeure** | "An event outside anyone's control (like a natural disaster) that excuses a delay." | "Risk-allocation clause for uncontrollable events — check the trigger list and notice requirements." | "A clause that may excuse non-performance for extraordinary events — relevant if either side is relying on it." |
| **Indemnity** | "A promise to cover someone else's losses if something goes wrong." | "Contractual risk transfer — check the cap and carve-outs." | "One party has promised to cover the other's losses in certain situations — check if that applies here." |
| **Calderbank offer** | "A private settlement offer that can affect who pays legal costs later, even though the judge doesn't see it until after the decision." | "Costs-shifting settlement tool — relevant to litigation budget and strategy." | "A formal settlement offer that could affect the costs order later — worth discussing with your solicitor." |

---

## 11. System Architecture Overview

**Two logical components:**

- **Front end** — upload widget, persona selector, side-by-side viewer (source vs. simplified), glossary tooltips, risk/date panel, export/approve buttons. Buildable with Claude/Claude Code as a standard web app.
- **Backend** — parses/OCRs/segments the source document, classifies document type, builds the persona-conditioned prompt (per [Section 8](#8-persona-content-specifications)), calls the backend LLM, runs a self-check pass, and returns the structured JSON from [Section 9](#9-structured-output-schema).

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│         FRONT END            │        │           BACKEND             │
│                              │        │                              │
│ - Upload widget              │──────▶│  1. Parse / OCR / segment    │
│ - Persona selector            │        │  2. Classify document type   │
│ - Side-by-side viewer         │◀──────│  3. Build persona prompt     │
│ - Glossary tooltips           │        │  4. Call backend LLM          │
│ - Risk/date panel             │        │  5. Self-check pass           │
│ - Export / approve buttons    │        │  6. Return structured JSON    │
└─────────────────────────────┘        └──────────────┬───────────────┘
                                                          │
                                                          ▼
                                          ┌──────────────────────────────┐
                                          │   BACKEND LLM (swappable)     │
                                          │   DeepSeek V4 Flash/Pro,      │
                                          │   or any OpenAI-compatible    │
                                          │   provider, or Claude API     │
                                          └──────────────────────────────┘
```

**Key design point:** because DeepSeek's API is OpenAI-SDK-compatible, the backend transformation engine should be built as a swappable component behind a single internal interface (e.g. `transformDocument(text, personaConfig)`), so it can point at DeepSeek, OpenAI, a self-hosted open-weight model, or the Claude API without touching the front end.

**Two reasonable configurations:**

- **Single-model:** one provider (e.g. DeepSeek V4 Flash) does both the drafting and the self-check pass. Cheapest, simplest, good for an MVP.
- **Two-model ("draft cheap, check strong"):** a fast/cheap model drafts the simplification; a stronger model (e.g. DeepSeek V4 Pro, or Claude Sonnet/Opus via the Claude API) does the accuracy/hallucination check before it reaches the reviewing solicitor. Given the stakes of getting legal meaning wrong, this is the safer default once past pure prototyping.

**Example transformation call** (DeepSeek, OpenAI-compatible — the same pattern works with minimal changes against most other providers):

```javascript
const systemPrompt = buildSystemPrompt({ persona: "business_executive", language: "en" });

const response = await fetch("https://api.deepseek.com/chat/completions", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${process.env.DEEPSEEK_API_KEY}`
  },
  body: JSON.stringify({
    model: "deepseek-v4-flash", // fast, cheap drafting pass
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: extractedDocumentText }
    ],
    response_format: { type: "json_object" },
    temperature: 0.2
  })
});

const { choices } = await response.json();
const structuredOutput = JSON.parse(choices[0].message.content);
```

> Provider model lineups change often — always check the provider's current docs (e.g. `api-docs.deepseek.com`) before shipping, since model aliases get retired/renamed over time.

**End-to-end flow:**

1. Upload (PDF/DOCX/pasted text).
2. Ingestion: OCR if scanned, then segment back into clauses/paragraphs, preserving numbering.
3. Detection pass: tag legal terms, Latin maxims, statutory references, citations; classify document type.
4. Persona + jurisdiction + language selection.
5. Transformation call per selected persona, using the base rules + persona module from [Section 8](#8-persona-content-specifications).
6. Structured JSON output returned (per [Section 9](#9-structured-output-schema)).
7. Self-check pass compares output against source for dropped conditions, invented facts, or fabricated citations; flags if confidence is low.
8. Disclaimer injected automatically — never left to the model to decide whether to include.
9. Rendered in the UI, source and output side by side, with glossary tooltips and a risk/date panel.
10. Reviewing solicitor signs off before anything reaches a real client.
11. Export, plus any reviewer edits logged for future glossary/prompt tuning.

---

## 12. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Accuracy** | No fabricated facts, citations, or statutory references in any output; ambiguity must be flagged, never silently resolved |
| **Traceability** | Every simplified passage must be traceable back to a source clause/paragraph reference |
| **Auditability** | Full audit trail retained per document: source, persona, model/version, flags raised, reviewer edits |
| **Confidentiality** | No privileged/confidential content used for third-party model training; data purged from processing caches after use |
| **Portability** | Backend LLM provider must be swappable behind a single internal interface without front-end changes |
| **Availability** | Tool should support real-time, on-demand generation during normal business hours at minimum (formal SLA to be defined by build team) |
| **Cost efficiency** | Per-document model cost should remain a minor fraction of total delivery cost (see [Section 16](#16-cost--budget)) |
| **Usability** | Side-by-side source/output view; glossary terms accessible without leaving the review screen |

---

## 13. Compliance & Risk Requirements

**Non-negotiable technical guardrails:**

- No output reaches a client without a reviewing solicitor's sign-off. This is a hard gate, not a configurable setting.
- No fabricated case law, statutory numbers, or citations — a mandatory self-check pass exists specifically to catch this before output reaches review.
- Ambiguity is flagged, not silently resolved.
- Nothing marked "without prejudice" leaks into non-privileged output.
- Every persona output carries a mandatory, non-removable disclaimer — no output constitutes legal advice.
- Confidential/privileged input is never used for provider-side training, and is purged after processing — check the chosen provider's data-retention terms before sending live matter documents through their API.
- An audit trail is retained to support quality control and, if ever questioned, to demonstrate supervision.

**Hong Kong professional context worth building around:**

The Hong Kong Solicitors' Guide to Professional Conduct does not yet contain AI-specific provisions, but the general duties it sets out apply squarely to a tool like this: the duty of competence, the duty of confidentiality, and the duty to use information/communication technology in compliance with applicable laws and guidance, alongside the overriding duty to the court. The Law Society of Hong Kong has separately published a position paper on AI's impact on the profession, and the Judiciary is expected to consult the profession on draft sector-specific GenAI guidelines later in 2026. In practice, this points to a few concrete design choices:

- **Human sign-off is a feature, not a bottleneck.** Build the reviewing-solicitor checkpoint (BR-7 to BR-9) in from day one rather than bolting it on later — the practitioner remains responsible for the output regardless of what generated the first draft.
- **Keep an audit trail.** Source document, persona, model/version used, confidence flags raised, and any edits made before sending — this is useful for quality control and for demonstrating supervision if ever questioned.
- **Treat this space as moving.** Hong Kong's regulatory approach to GenAI in legal practice is still developing; it's worth checking the Law Society and Judiciary's published guidance periodically rather than assuming today's design choices are final.

*This section is a design-planning aid, not legal advice on the firm's professional conduct obligations — worth a quick sanity check with the firm's risk/compliance function before go-live.*

---

## 14. Assumptions & Constraints

**Assumptions:**

- Hong Kong is the default and primary jurisdiction for the initial build.
- English and Traditional Chinese are the required output languages; no other languages are in scope initially.
- A commercial LLM API (DeepSeek and/or Claude) will be used rather than a self-hosted model.
- Practitioners uploading documents have authority to do so under the firm's existing confidentiality/engagement terms.

**Constraints:**

- Every external-facing output must pass through human review — no exceptions, regardless of confidence score.
- The tool must not be positioned or marketed as providing legal advice.
- Budget for model API usage is expected to be low relative to overall build/maintenance cost (see [Section 16](#16-cost--budget)), but provider pricing should be re-verified before financial sign-off, since provider rate cards change frequently.

---

## 15. Dependencies

| Dependency | Notes |
|---|---|
| Backend LLM provider (DeepSeek and/or Claude API) | Chosen provider's data-retention and training-use terms must be confirmed before processing live matters |
| OCR capability | Required for scanned/PDF input handling |
| Canonical bilingual glossary | Should be lawyer-reviewed and maintained as living reference data, not model-generated per call (see [Section 10](#10-terminology--glossary)) |
| Firm risk/compliance sign-off | Required before go-live given client-facing legal content |
| Export targets (Word/PDF/email) | Integration with existing document/export tooling used by the firm |

---

## 16. Cost & Budget

Illustrative model-cost estimate, based on published DeepSeek API rates as of July 2026, converted at roughly HK$7.80 per US$1 (the HKD/USD peg). Always check `api-docs.deepseek.com/quick_start/pricing` for current figures before budgeting.

| Model | Input, cache miss | Input, cache hit | Output |
|---|---|---|---|
| DeepSeek V4 Flash | US$0.14 (~HK$1.09) / 1M tokens | US$0.0028 (~HK$0.02) / 1M tokens | US$0.28 (~HK$2.18) / 1M tokens |
| DeepSeek V4 Pro | US$0.435 (~HK$3.39) / 1M tokens | ~US$0.0036 (~HK$0.03) / 1M tokens | US$0.87 (~HK$6.79) / 1M tokens |

**Per-document illustration:** a typical clause or short article (~1,500 words, ~2,000 input tokens) producing a ~800-token simplified output on V4 Flash at cache-miss rates costs roughly **HK$0.004** per persona pass — generating all three personas for one document is well under one HK cent in raw model cost. The dominant cost driver is expected to be the self-check/QA pass and any stronger-model verification layer, not the base drafting call.

**Budget planning should separately account for:**

- Build and integration engineering time (front end + backend + provider integration).
- Ongoing maintenance of the glossary and prompt library.
- Reviewing-solicitor time per document (this does not disappear — it shifts from drafting to review).
- Model API costs at production volume.

*Model cost is not expected to be the primary budget constraint for this project; people-time (build and review) likely is.*

---

## 17. Delivery Roadmap

| Phase | Scope | Business milestone |
|---|---|---|
| **1 — MVP** | Single persona at a time, paste-text input only, one backend LLM call, basic side-by-side UI, no bilingual support yet | Validate output quality and reviewer trust before further investment |
| **2 — Multi-persona** | File upload + OCR, all three personas generated in parallel, glossary tooltips, HKD risk table | Usable by practitioners on real documents day-to-day |
| **3 — Review workflow** | Reviewing-solicitor sign-off step, audit trail, confidence-flag surfacing, export to Word/PDF/email | Satisfies the compliance gate required for any external use |
| **4 — Hardening** | Bilingual EN/繁體中文 output, self-check/QA pass with a second model, feedback loop feeding glossary and prompt refinement, provider fallback (swap backend LLM without a front-end change) | Production-grade, defensible, and resilient to provider changes |

**Recommendation:** Do not enable external client delivery until Phase 3 (review workflow) is complete — Phases 1–2 output should be treated as internal-only drafts.

---

## 18. Success Metrics & Acceptance Criteria

| Metric | Target (initial) |
|---|---|
| Reviewing-solicitor sign-off rate before external send | 100% |
| Confidence-flag accuracy (flagged items genuinely needed review, per solicitor feedback) | Tracked from Phase 3 onward, target improvement quarter over quarter |
| Fabricated-fact or citation incidents reaching a client | 0 |
| Practitioner time saved per document (self-reported or timed) | Baseline in Phase 1, target reduction defined once baseline exists |
| User quality rating (BR-23) average | Tracked from Phase 2 onward |
| Provider swap achievable without front-end rebuild | Demonstrated at least once before Phase 4 exit |

**Acceptance for go-live (external use):** Phase 3 complete, risk/compliance sign-off obtained, zero unresolved fabrication incidents in UAT, and audit trail verified end-to-end for a sample of test documents.

---

## 19. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| AI output sent to a client without review | High — professional conduct/reputational exposure | Hard-gate human sign-off in the workflow; no bypass path (BR-7, [Section 13](#13-compliance--risk-requirements)) |
| Fabricated citation or fact in output | High | Mandatory self-check pass before output reaches review; flagged rather than smoothed over |
| Provider changes pricing/model lineup or deprecates a model | Medium | Swappable backend interface (BR/O4); re-verify provider docs before each budget cycle |
| Confidential/privileged content mishandled by a third-party API | High | Confirm provider data-retention/training terms before any live-matter use; purge post-processing |
| Glossary/prompt drift produces inconsistent quality over time | Medium | Canonical, lawyer-reviewed glossary as grounding data rather than ad hoc model generation; periodic review cadence |
| Regulatory guidance changes (HK Judiciary GenAI guidelines expected later in 2026) | Medium | Treat current design as provisional; revisit against published guidance periodically |

---

## 20. Sign-off

| Role | Name | Date | Approval |
|---|---|---|---|
| Business/budget owner | | | ☐ |
| Firm risk/compliance function | | | ☐ |
| Engineering/build lead | | | ☐ |
| Reviewing solicitor representative | | | ☐ |

---

*This document is a business-planning aid. It is not legal advice. Professional-conduct and compliance items in this document should be confirmed with the firm's own risk and compliance function before go-live.*

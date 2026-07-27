// Verbatim from business-specification.md §8.3 — do not paraphrase.
export const BUSINESS_EXECUTIVE_MODULE = `PERSONA: BUSINESS_EXECUTIVE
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
legal advice and should not be relied on for financial decision-making."`;

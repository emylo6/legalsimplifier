# UI Feedback — Main Page (Simplify screen)

Research date: 2026-07-26. Sources: web research on legal-software UX best practices, a survey of 12 legal AI products (Spellbook, Harvey, CoCounsel, Clio Duo, LegalOn, Luminance, Ironclad, Lexion, Juro, DoNotPay, ContractCrab, Legalese Decoder), and a code audit of `app/(app)/page.tsx`. Source URLs are cited inline; verify before relying on any single claim.

## What the page is today

A single centered column (`app/(app)/page.tsx`): an `<h1>` with no tagline, one dashed-border box holding a textarea + a native unstyled file input, persona checkboxes, a language `<select>`, and a Simplify button. Results render below on the same page as Original vs. Simplified columns with persona tabs. There is no empty state, no sample document, no page-level disclaimer, no file-size/format hints outside the textarea placeholder, and the browser-default file picker clashes with the otherwise Tailwind/shadcn-styled UI. Page metadata is still "Create Next App" boilerplate (`app/layout.tsx:16-17`).

The good news: the core layout choices are already right. Same-page results, original-left / simplified-right (matches the "left = before" mental model — sap.com/design-system comparison pattern), persona tabs, glossary tooltips, and the OCR warning banner are all consistent with what the researched products do. The problems are polish, trust signaling, and the blank first-run experience — not architecture.

## What the competition does (short version)

- Enterprise tools (Spellbook, LegalOn, Lexion, Ironclad) meet the document where it lives — Word add-ins and DMS integrations — with upload as fallback. Not relevant to copy directly, but it explains why their upload UIs are secondary.
- Almost none open on a blank input. The first screen is a structured choice: pick a skill (CoCounsel), pick a playbook (LegalOn), pick template-vs-upload (Juro), or pick an example query (Clio Duo). Our persona checkboxes are the seed of this pattern — they're just visually buried.
- Consumer plain-language tools (ContractCrab, Legalese Decoder) are the closest comparables: a single prominent upload/paste box as the hero of the page, a before/after side-by-side result, and a blunt "not legal advice — verify yourself" disclaimer. Legalese Decoder's side-by-side original/plain-English view with a glossary layer is nearly identical to what we already render.
- Trust signaling is universal: "we don't train on your data" / retention statements (all enterprise tools), accuracy disclaimers (consumer tools). We show a disclaimer only inside each result, sourced from the API — nothing at the point where the user decides whether to paste a confidential contract.

## Recommendations, prioritized

### High priority (cheap, addresses the "doesn't look good" complaint directly)

1. **Give the page a real header.** Add a one-line tagline under the `<h1>` saying what the tool does and for whom (e.g. "Paste or upload a legal document and get a plain-language explanation"). Also fix the `Create Next App` metadata title/description. First-impression polish reads as credibility to legal users before they test any feature (smotrow.com/insights/legal-software-ux).
2. **Make the drop zone look like a drop zone.** Right now drag-over only changes a border color. Add an upload icon, "Drag a file here or **browse**" text, and put the accepted formats and size limit *inside* the zone ("PDF, DOCX, TXT — max XMB") instead of buried in the textarea placeholder (pencilandpaper.io/articles/ux-pattern-drag-and-drop). Users should never learn the rules from a rejection.
3. **Replace the native `<input type="file">`** with a styled button/label. It's the one browser-default element on an otherwise design-token page and it's what makes the page look unfinished.
4. **Add a sample document.** A "Try a sample lease/NDA" link that fills the textarea kills blank-page anxiety and demos the product in one click — the Grammarly onboarding pattern (userpilot.com/blog/blank-slate-ui-design-examples). We have no empty state at all today; the results area is just absent, leaving dead vertical space.
5. **Put a short confidentiality + not-legal-advice line at the point of submission**, not only inside results. Something specific ("Documents are processed for this request and stored only in your review history — not used to train models. This is a plain-language explanation, not legal advice.") near the Simplify button. Proximity to the risky moment matters more than presence in a footer (Colorado Bar ethics guidance, cl.cobar.org; clio.com/resources/ai-for-lawyers/ai-data-privacy). Verify the wording against what the app actually does before shipping it.

### Medium priority

6. **Upload feedback should be specific.** After a parse, confirm "contract.pdf — 14 pages, 8,200 words" instead of silently filling the textarea; specificity reduces "did it get the whole file?" anxiety (blog.filestack.com upload UX). A word/character count on the textarea serves the same purpose for pasted text.
7. **Stage the loading states.** "Reading file…" and "Generating simplified version…" are the right idea; label the phases visibly (Extracting text → Simplifying) and keep them in one place instead of two different spots on the page (saasui.design file-upload patterns). A cancel control for in-flight requests is worth adding at the same time.
8. **Explain disabled states.** The Simplify button silently disables when text is empty or no persona is checked; add a one-line hint ("Select at least one audience"). Silent disabled buttons are a classic confusion point.
9. **Promote the persona choice visually.** Competitors make "who is this for / what do you want" the structured first step (CoCounsel skills, LegalOn playbooks, Clio Duo example queries). Plain checkboxes undersell what is actually our differentiating feature — consider labeled cards or segmented buttons with a one-line description per persona.
10. **Chunk the output.** Working-memory research says 4–7 chunks (lazarev.agency/articles/legaltech-design); our PersonaOutput already sections into summary/terms/risks/timeline, which is right — but consider progressive disclosure (collapsed sections, "In short" always open) rather than one long scroll (adamfard.com/blog/ux-strategies-for-legal-technology).

### Lower priority / later

11. **Sentence-level traceability.** Best-in-class tools let you click a sentence in the AI output and jump to the source passage (chatdoc.com on hallucination mitigation; Harvey's inline citations). Given measured legal-AI hallucination rates of 17–34% even in specialized tools (ailawlibrarians.com 2026-02-19), a "verify against the original" affordance is the strongest trust feature we could build. Big lift — needs span mapping from the LLM.
12. **Persistence.** Refreshing loses the pasted text and results (plain `useState`). localStorage for the draft text is a small win; results already land in the review queue, so link to it from the results view.
13. **Accessibility pass.** Target WCAG 2.1 AA: keyboard path for everything the drag-and-drop does (we have the file input, keep it), labels on the persona checkboxes and select, contrast check on the muted text, and an aria-live region for the loading/error messages (levelaccess.com; drag-and-drop is inherently inaccessible without a fallback — blog.logrocket.com).
14. **Typography.** Screen-first body text in sans-serif is fine (goconstellation.com/blog/best-fonts-legal-documents); consider a slightly larger base size (16–18px) for the simplified output since it's long-form reading (filevine.com legal document fonts), and let weight/size carry hierarchy rather than color, reserving color for risk/warning states (uxdesign.cc on data density).

## One caution from the research

Disclaimers don't eliminate unauthorized-practice-of-law exposure by themselves — regulators look at what the output functionally does (americanbar.org, Law Practice Magazine 2025). Keeping the output framed as "what this text means" rather than "what you should do" matters more than any banner. Our current persona prompts should be checked against that framing.

// ponytail: smallest runnable check for the Task 4.1 bilingual schema + prompt logic —
// not a full test suite. No API key needed, this only exercises local parsing/string logic.
import assert from "node:assert/strict";
import { StructuredOutputSchema, selectZhHantView } from "../lib/llm/schema.ts";
import { buildSystemPrompt } from "../lib/personas/index.ts";

const baseFields = {
  persona: "general_public" as const,
  document_type: "contract_clause" as const,
  source_references: ["cl. 4.2"],
  confidence_flags: [],
  in_short: "In short (EN).",
  simplified_text: "Simplified body (EN).",
  glossary: [{ term: "indemnity", plain_explanation: "EN explanation" }],
  key_dates: [{ date: "2026-09-15", description: "EN deadline" }],
  key_risks: [{ issue: "EN risk", rating: "medium" as const, exposure_hkd: "HK$1" }],
  procedure_timeline: [{ step: "EN step", expected_duration: "1 week", estimated_cost_hkd: "HK$1" }],
  disclaimer: "EN disclaimer",
};

// 1. Backward compatibility: existing single-language shape (no zh_hant) still validates.
const singleLanguageResult = StructuredOutputSchema.safeParse({ ...baseFields, language: "en" });
assert.ok(singleLanguageResult.success, "single-language output (no zh_hant) still validates");
if (singleLanguageResult.success) {
  assert.equal(selectZhHantView(singleLanguageResult.data), null, "no Chinese view without zh_hant");
}

// 2. Bilingual shape: top-level fields (English) plus a zh_hant object validate together.
const bilingualPayload = {
  ...baseFields,
  language: "bilingual",
  zh_hant: {
    in_short: "簡而言之 (中文)。",
    simplified_text: "簡化內容 (中文)。",
    glossary: [{ term: "彌償", plain_explanation: "中文解釋" }],
    key_dates: [{ date: "2026-09-15", description: "中文期限" }],
    key_risks: [{ issue: "中文風險", rating: "medium" as const, exposure_hkd: "HK$1" }],
    procedure_timeline: [{ step: "中文步驟", expected_duration: "1 week", estimated_cost_hkd: "HK$1" }],
    disclaimer: "中文免責聲明",
  },
};
const bilingualResult = StructuredOutputSchema.safeParse(bilingualPayload);
assert.ok(bilingualResult.success, "bilingual output (with zh_hant) validates");

if (bilingualResult.success) {
  const zhHantView = selectZhHantView(bilingualResult.data);
  assert.ok(zhHantView, "selectZhHantView returns a view when zh_hant is present");
  assert.equal(zhHantView!.simplified_text, "簡化內容 (中文)。", "Chinese view uses zh_hant's simplified_text");
  assert.equal(zhHantView!.in_short, "簡而言之 (中文)。", "Chinese view uses zh_hant's in_short");
  // Neutral fields (not language-dependent) carry over unchanged.
  assert.deepEqual(zhHantView!.source_references, ["cl. 4.2"], "Chinese view keeps shared source_references");
  assert.equal(bilingualResult.data.simplified_text, "Simplified body (EN).", "English top-level field is untouched");
}

// 3. Missing zh_hant on a "bilingual" language is still schema-valid (self-check pass / partial
// failures shouldn't hard-reject) but selectZhHantView correctly reports no second column.
const bilingualWithoutZhHant = StructuredOutputSchema.safeParse({ ...baseFields, language: "bilingual" });
assert.ok(bilingualWithoutZhHant.success, "bilingual language without zh_hant still validates (defensive)");
if (bilingualWithoutZhHant.success) {
  assert.equal(selectZhHantView(bilingualWithoutZhHant.data), null, "no Chinese view when zh_hant is absent");
}

// 4. Prompt content: bilingual system prompt names the zh_hant field and cites base rule 8's
// "same source pass" requirement instead of a translate-after-the-fact instruction.
const bilingualPrompt = buildSystemPrompt({ persona: "general_public", language: "bilingual" });
assert.ok(bilingualPrompt.includes('"zh_hant"'), "bilingual prompt names the zh_hant field");
assert.ok(bilingualPrompt.includes("never produced by translating"), "bilingual prompt forbids a translate-after pass");

const englishPrompt = buildSystemPrompt({ persona: "general_public", language: "en" });
assert.ok(!englishPrompt.includes("zh_hant"), "single-language prompt does not mention zh_hant");
assert.ok(englishPrompt.includes("Respond in language: en."), "single-language prompt keeps the plain instruction");

console.log("checkBilingual: all assertions passed");

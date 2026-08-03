// Self-check for the MOCK_LLM demo mode (lib/llm/mock.ts): every persona/language
// combination must produce schema-valid output. Run with: npx tsx scripts/checkMockLlm.mts
import assert from "node:assert/strict";
import { mockTransformDocument, mockSelfCheckFlags } from "../lib/llm/mock.ts";
import type { Language, Persona } from "../lib/personas/index.ts";

const personas: Persona[] = ["general_public", "business_executive", "disputes_client"];
const languages: Language[] = ["en", "zh-Hant", "bilingual"];

for (const persona of personas) {
  for (const language of languages) {
    // mockTransformDocument runs StructuredOutputSchema.parse internally, so reaching
    // the assertions below already proves schema validity.
    const output = await mockTransformDocument({ persona, language });
    assert.equal(output.persona, persona, "persona echoed back");
    assert.equal(output.language, language, "language echoed back");
    assert.equal(Boolean(output.zh_hant), language === "bilingual", "zh_hant present only for bilingual");
    console.log(`ok: ${persona} / ${language}`);
  }
}

assert.deepEqual(await mockSelfCheckFlags(), [], "mock self-check returns no flags");
console.log("ok: self-check flags");
console.log("All mock LLM checks passed.");

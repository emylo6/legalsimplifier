import { BASE_RULES } from "./base";
import { GENERAL_PUBLIC_MODULE } from "./generalPublic";
import { BUSINESS_EXECUTIVE_MODULE } from "./businessExecutive";
import { DISPUTES_CLIENT_MODULE } from "./disputesClient";
import { CANONICAL_GLOSSARY } from "../glossary/canonical";

export type Persona = "general_public" | "business_executive" | "disputes_client";
export type Language = "en" | "zh-Hant" | "bilingual";

export interface PersonaConfig {
  persona: Persona;
  language: Language;
}

function getPersonaModule(persona: Persona): string {
  switch (persona) {
    case "general_public":
      return GENERAL_PUBLIC_MODULE;
    case "business_executive":
      return BUSINESS_EXECUTIVE_MODULE;
    case "disputes_client":
      return DISPUTES_CLIENT_MODULE;
  }
}

// Grounding context (business-specification.md §10): the model must prefer these
// canonical explanations over inventing its own wording for the same terms.
function buildGlossaryContext(persona: Persona): string {
  const explanationKey =
    persona === "general_public"
      ? "generalPublic"
      : persona === "business_executive"
        ? "businessExecutive"
        : "disputesClient";
  const lines = CANONICAL_GLOSSARY.map((entry) => `- ${entry.term}: ${entry[explanationKey]}`);
  return `CANONICAL GLOSSARY — if any of these terms appear in the source text, use the explanation below verbatim (or near-verbatim) rather than inventing your own wording:\n${lines.join("\n")}`;
}

// Bilingual instruction (business-specification.md §8.1 base rule 8): the model must produce
// both languages from the same reading of the source in this one call, not translate the
// English fields afterward - so it needs to be told the exact second field to fill, since
// there's no separate translation pass to catch a missing one.
const BILINGUAL_CONTENT_FIELDS = "in_short, simplified_text, glossary, key_dates, key_risks, procedure_timeline, disclaimer";
const BILINGUAL_INSTRUCTION = `Respond in language: bilingual. Populate the top-level content fields (${BILINGUAL_CONTENT_FIELDS}) in English as normal. Additionally include a "zh_hant" object at the top level containing a Traditional Chinese version of exactly those same fields (${BILINGUAL_CONTENT_FIELDS}), written from the same reading of the source text in this same response - never produced by translating the English fields afterward.`;

export function buildSystemPrompt({ persona, language }: PersonaConfig): string {
  const personaModule = getPersonaModule(persona);
  const glossaryContext = buildGlossaryContext(persona);
  const languageInstruction = language === "bilingual" ? BILINGUAL_INSTRUCTION : `Respond in language: ${language}.`;
  return `${BASE_RULES}\n\n${personaModule}\n\n${glossaryContext}\n\n${languageInstruction}`;
}

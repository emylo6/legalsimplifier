import { BASE_RULES } from "./base";
import { GENERAL_PUBLIC_MODULE } from "./generalPublic";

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
      throw new Error("not implemented in MVP");
    case "disputes_client":
      throw new Error("not implemented in MVP");
  }
}

export function buildSystemPrompt({ persona, language }: PersonaConfig): string {
  const personaModule = getPersonaModule(persona);
  return `${BASE_RULES}\n\n${personaModule}\n\nRespond in language: ${language}.`;
}

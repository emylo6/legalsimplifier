import { BASE_RULES } from "./base";
import { GENERAL_PUBLIC_MODULE } from "./generalPublic";
import { BUSINESS_EXECUTIVE_MODULE } from "./businessExecutive";
import { DISPUTES_CLIENT_MODULE } from "./disputesClient";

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

export function buildSystemPrompt({ persona, language }: PersonaConfig): string {
  const personaModule = getPersonaModule(persona);
  return `${BASE_RULES}\n\n${personaModule}\n\nRespond in language: ${language}.`;
}

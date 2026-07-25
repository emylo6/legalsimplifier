import { buildSystemPrompt, type PersonaConfig } from "@/lib/personas";
import { StructuredOutputSchema, type StructuredOutput } from "./schema";
import { callDeepSeekJson } from "./deepseekClient";

export async function transformDocument(
  text: string,
  personaConfig: PersonaConfig
): Promise<StructuredOutput> {
  const systemPrompt = buildSystemPrompt(personaConfig);
  return callDeepSeekJson(systemPrompt, text, StructuredOutputSchema);
}

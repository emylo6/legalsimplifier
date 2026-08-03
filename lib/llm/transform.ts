import { buildSystemPrompt, type PersonaConfig } from "@/lib/personas";
import { StructuredOutputSchema, type StructuredOutput } from "./schema";
import { callLlmJson, resolveProvider } from "./provider";
import { isMockLlmEnabled, mockTransformDocument } from "./mock";

// Task 4.4: the drafting provider is selected via DRAFT_PROVIDER ("gemini" | "deepseek" |
// "claude", default "gemini"), so swapping providers is an env-only change - this function's
// signature and every caller (app/api/transform/route.ts) are untouched either way.
export async function transformDocument(
  text: string,
  personaConfig: PersonaConfig
): Promise<StructuredOutput> {
  // MOCK_LLM=1: canned demo output, no API key or network needed (lib/llm/mock.ts).
  if (isMockLlmEnabled()) return mockTransformDocument(personaConfig);
  const systemPrompt = buildSystemPrompt(personaConfig);
  const provider = resolveProvider(process.env.DRAFT_PROVIDER);
  return callLlmJson(provider, systemPrompt, text, StructuredOutputSchema);
}

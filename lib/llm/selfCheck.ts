import { z } from "zod";
import { callLlmJson, resolveProvider } from "./provider";
import { isMockLlmEnabled, mockSelfCheckFlags } from "./mock";
import type { StructuredOutput } from "./schema";

const SelfCheckResultSchema = z.object({
  confidence_flags: z.array(z.string()),
});

// Second pass per business-specification.md §11 step 7: compares the drafted output back
// against the source for dropped conditions, invented facts, or fabricated citations - the
// mandatory guardrail (§13, BR-9) that must run before a generation reaches a human reviewer.
// Task 4.2: provider is selected independently of the drafting pass via SELF_CHECK_PROVIDER
// ("gemini" | "deepseek" | "claude") - defaults to "gemini"; set to "claude" for §11's
// "two-model" (draft cheap, check strong) configuration.
const SELF_CHECK_SYSTEM_PROMPT = `You are a legal-accuracy checker, not a drafter. You will be given a source legal text and a structured plain-language simplification of it, as JSON with "source_text" and "structured_output" fields. Compare them carefully and identify only:

1. Any condition, exception, carve-out, deadline, or number present in the source text that was dropped or altered in structured_output.
2. Any fact, figure, or statement in structured_output that is not supported by the source text (invented or fabricated content).
3. Any case citation, statutory reference, or section number in structured_output that does not appear in the source text.

Do not rewrite or improve the simplification, and do not repeat problems already listed in structured_output.confidence_flags. Report only genuine problems you find, each as one short, specific sentence naming the clause/paragraph reference where possible (e.g. "cl. 4.2 drops the 14-day cure period stated in the source"). If you find nothing wrong, return an empty array.

Respond with JSON only, matching exactly this shape: {"confidence_flags": string[]}`;

export async function selfCheckOutput(sourceText: string, output: StructuredOutput): Promise<string[]> {
  // MOCK_LLM=1: canned demo result, no API key or network needed (lib/llm/mock.ts).
  if (isMockLlmEnabled()) return mockSelfCheckFlags();
  const userContent = JSON.stringify({ source_text: sourceText, structured_output: output });
  const provider = resolveProvider(process.env.SELF_CHECK_PROVIDER);
  const result = await callLlmJson(provider, SELF_CHECK_SYSTEM_PROMPT, userContent, SelfCheckResultSchema);
  return result.confidence_flags;
}

import type { z } from "zod";
import { callDeepSeekJson } from "./deepseekClient";
import { callClaudeJson } from "./anthropicClient";
import { callGeminiJson } from "./geminiClient";

export type LlmProvider = "deepseek" | "claude" | "gemini";

// Both the drafting pass (DRAFT_PROVIDER, Task 4.4) and the self-check pass
// (SELF_CHECK_PROVIDER, Task 4.2) resolve independently through this same switch, per
// business-specification.md §11's "two-model" configuration. Unset or unrecognised values
// default to "gemini" - now the baseline default provider - so a value of "gemini" and any
// typo/unset value behave identically.
export function resolveProvider(envValue: string | undefined): LlmProvider {
  if (envValue === "claude") return "claude";
  if (envValue === "deepseek") return "deepseek";
  return "gemini";
}

// The audit trail (BR-9) must record the model that actually drafted the output, so this
// resolves the same env var the active provider's client reads - not a hardcoded default one.
export function resolveModelName(provider: LlmProvider): string {
  // Keep the audit trail honest when the demo mock (MOCK_LLM=1) drafted the output.
  if (process.env.MOCK_LLM === "1") return "mock-demo";
  const modelName =
    provider === "claude"
      ? process.env.ANTHROPIC_MODEL
      : provider === "deepseek"
        ? process.env.DEEPSEEK_MODEL
        : process.env.GEMINI_MODEL;
  return modelName ?? "unknown";
}

// Single dispatch point so transformDocument and selfCheckOutput stay provider-agnostic -
// this is the seam Task 4.4 uses to prove transformDocument works unchanged regardless of
// which provider is behind it.
export function callLlmJson<T>(
  provider: LlmProvider,
  systemPrompt: string,
  userContent: string,
  schema: z.ZodType<T>
): Promise<T> {
  if (provider === "claude") return callClaudeJson(systemPrompt, userContent, schema);
  if (provider === "deepseek") return callDeepSeekJson(systemPrompt, userContent, schema);
  return callGeminiJson(systemPrompt, userContent, schema);
}

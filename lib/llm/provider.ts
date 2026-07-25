import type { z } from "zod";
import { callDeepSeekJson } from "./deepseekClient";
import { callClaudeJson } from "./anthropicClient";

export type LlmProvider = "deepseek" | "claude";

// Both the drafting pass (DRAFT_PROVIDER, Task 4.4) and the self-check pass
// (SELF_CHECK_PROVIDER, Task 4.2) resolve independently through this same switch, per
// business-specification.md §11's "two-model" configuration. Unset or unrecognised values
// default to "deepseek" - the Phase 0-3 baseline - so existing deployments need no env
// changes to keep working.
export function resolveProvider(envValue: string | undefined): LlmProvider {
  return envValue === "claude" ? "claude" : "deepseek";
}

// The audit trail (BR-9) must record the model that actually drafted the output, so this
// resolves the same env var the active provider's client reads - not a hardcoded DeepSeek one.
export function resolveModelName(provider: LlmProvider): string {
  const modelName = provider === "claude" ? process.env.ANTHROPIC_MODEL : process.env.DEEPSEEK_MODEL;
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
  return provider === "claude"
    ? callClaudeJson(systemPrompt, userContent, schema)
    : callDeepSeekJson(systemPrompt, userContent, schema);
}

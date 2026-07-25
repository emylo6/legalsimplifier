import type { z } from "zod";

const ANTHROPIC_BASE_URL = process.env.ANTHROPIC_BASE_URL ?? "https://api.anthropic.com";
const ANTHROPIC_API_VERSION = "2023-06-01";

// Bilingual output (Task 4.1) roughly doubles every content field, and structured legal
// output (glossary/key_dates/key_risks/procedure_timeline) can run long - this ceiling
// keeps a runaway response bounded without truncating a normal single-language answer.
const MAX_OUTPUT_TOKENS = 8192;

interface ClaudeContentBlock {
  type?: string;
  text?: string;
}

interface ClaudeMessagesResponse {
  content?: ClaudeContentBlock[];
  stop_reason?: string;
}

// The model is asked (base rule 10, business-specification.md §8.1) to return only JSON, but
// unlike DeepSeek's response_format: json_object, the Claude Messages API has no matching
// "raw JSON only" mode - so a stray ```json fence around otherwise-valid JSON is tolerated
// rather than treated as a hard failure.
function stripCodeFence(text: string): string {
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenced ? fenced[1] : text;
}

// Claude counterpart to callDeepSeekJson (deepseekClient.ts) - same request/response/validation
// shape, so both providers are interchangeable behind lib/llm/provider.ts's callLlmJson.
export async function callClaudeJson<T>(
  systemPrompt: string,
  userContent: string,
  schema: z.ZodType<T>
): Promise<T> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set");
  }

  const model = process.env.ANTHROPIC_MODEL;
  if (!model) {
    throw new Error("ANTHROPIC_MODEL is not set");
  }

  const response = await fetch(`${ANTHROPIC_BASE_URL}/v1/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_API_VERSION,
    },
    body: JSON.stringify({
      model,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: systemPrompt,
      messages: [{ role: "user", content: userContent }],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Claude API request failed (${response.status}): ${errorBody}`);
  }

  const { content, stop_reason }: ClaudeMessagesResponse = await response.json();

  if (stop_reason === "refusal") {
    throw new Error("Claude API declined to respond (safety refusal)");
  }

  const textBlock = content?.find((block) => block.type === "text");
  const rawContent = textBlock?.text;
  if (typeof rawContent !== "string") {
    throw new Error("Claude API response did not contain text content");
  }

  let parsedContent: unknown;
  try {
    parsedContent = JSON.parse(stripCodeFence(rawContent.trim()));
  } catch {
    throw new Error("Claude API response content was not valid JSON");
  }

  const result = schema.safeParse(parsedContent);
  if (!result.success) {
    throw new Error(`Claude API response did not match the expected schema: ${result.error.message}`);
  }

  return result.data;
}

import type { z } from "zod";

const GEMINI_BASE_URL = process.env.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com";

interface GeminiContentPart {
  text?: string;
}

interface GeminiCandidate {
  content?: { parts?: GeminiContentPart[] };
}

interface GeminiGenerateContentResponse {
  candidates?: GeminiCandidate[];
}

// Gemini has no response_format: json_object equivalent beyond responseMimeType, and models
// still occasionally wrap output in a ```json fence - same tolerance as callClaudeJson.
function stripCodeFence(text: string): string {
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenced ? fenced[1] : text;
}

// Gemini counterpart to callDeepSeekJson/callClaudeJson - same request/response/validation
// shape, so all three providers are interchangeable behind lib/llm/provider.ts's callLlmJson.
export async function callGeminiJson<T>(
  systemPrompt: string,
  userContent: string,
  schema: z.ZodType<T>
): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const model = process.env.GEMINI_MODEL;
  if (!model) {
    throw new Error("GEMINI_MODEL is not set");
  }

  const response = await fetch(`${GEMINI_BASE_URL}/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userContent }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Gemini API request failed (${response.status}): ${errorBody}`);
  }

  const { candidates }: GeminiGenerateContentResponse = await response.json();
  const rawContent = candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof rawContent !== "string") {
    throw new Error("Gemini API response did not contain text content");
  }

  let parsedContent: unknown;
  try {
    parsedContent = JSON.parse(stripCodeFence(rawContent.trim()));
  } catch {
    throw new Error("Gemini API response content was not valid JSON");
  }

  const result = schema.safeParse(parsedContent);
  if (!result.success) {
    throw new Error(`Gemini API response did not match the expected schema: ${result.error.message}`);
  }

  return result.data;
}

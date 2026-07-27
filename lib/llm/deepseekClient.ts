import type { z } from "zod";

const DEEPSEEK_BASE_URL = process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com";

// Shared by every DeepSeek chat-completions call (drafting pass + self-check pass) so the
// request/response/validation boilerplate lives in one place instead of duplicated per caller.
export async function callDeepSeekJson<T>(
  systemPrompt: string,
  userContent: string,
  schema: z.ZodType<T>
): Promise<T> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY is not set");
  }

  const model = process.env.DEEPSEEK_MODEL;
  if (!model) {
    throw new Error("DEEPSEEK_MODEL is not set");
  }

  const response = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`DeepSeek API request failed (${response.status}): ${errorBody}`);
  }

  const { choices } = await response.json();
  const rawContent = choices?.[0]?.message?.content;
  if (typeof rawContent !== "string") {
    throw new Error("DeepSeek API response did not contain message content");
  }

  let parsedContent: unknown;
  try {
    parsedContent = JSON.parse(rawContent);
  } catch {
    throw new Error("DeepSeek API response content was not valid JSON");
  }

  const result = schema.safeParse(parsedContent);
  if (!result.success) {
    throw new Error(`DeepSeek API response did not match the expected schema: ${result.error.message}`);
  }

  return result.data;
}

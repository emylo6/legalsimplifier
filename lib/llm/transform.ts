import { buildSystemPrompt, type PersonaConfig } from "@/lib/personas";
import { StructuredOutputSchema, type StructuredOutput } from "./schema";

const DEEPSEEK_BASE_URL = process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com";

export async function transformDocument(
  text: string,
  personaConfig: PersonaConfig
): Promise<StructuredOutput> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY is not set");
  }

  const model = process.env.DEEPSEEK_MODEL;
  if (!model) {
    throw new Error("DEEPSEEK_MODEL is not set");
  }

  const systemPrompt = buildSystemPrompt(personaConfig);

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
        { role: "user", content: text },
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

  const result = StructuredOutputSchema.safeParse(parsedContent);
  if (!result.success) {
    throw new Error(`DeepSeek API response did not match the expected schema: ${result.error.message}`);
  }

  return result.data;
}

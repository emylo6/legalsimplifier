import { NextResponse } from "next/server";
import { transformDocument } from "@/lib/llm/transform";

const MAX_TEXT_LENGTH = 20_000;

interface TransformRequestBody {
  text?: unknown;
  persona?: unknown;
  language?: unknown;
}

export async function POST(request: Request) {
  let body: TransformRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const { text, persona, language } = body;

  if (typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json({ error: "text must be a non-empty string" }, { status: 400 });
  }

  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `text must not exceed ${MAX_TEXT_LENGTH} characters` },
      { status: 400 }
    );
  }

  if (persona !== "general_public") {
    return NextResponse.json(
      { error: "persona must be 'general_public' (the only persona implemented in the MVP)" },
      { status: 400 }
    );
  }

  if (language !== "en") {
    return NextResponse.json(
      { error: "language must be 'en' (the only language implemented in the MVP)" },
      { status: 400 }
    );
  }

  try {
    const result = await transformDocument(text, { persona, language });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Transformation failed: ${message}` }, { status: 502 });
  }
}

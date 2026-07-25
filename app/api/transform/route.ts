import { NextResponse } from "next/server";
import { transformDocument } from "@/lib/llm/transform";
import type { Persona } from "@/lib/personas";
import type { StructuredOutput } from "@/lib/llm/schema";

const MAX_TEXT_LENGTH = 20_000;
const MAX_PERSONAS_PER_REQUEST = 3;
const VALID_PERSONAS: readonly Persona[] = ["general_public", "business_executive", "disputes_client"];

interface TransformRequestBody {
  text?: unknown;
  personas?: unknown;
  language?: unknown;
}

export interface PersonaResult {
  persona: Persona;
  success: boolean;
  data?: StructuredOutput;
  error?: string;
}

function isPersona(value: unknown): value is Persona {
  return typeof value === "string" && (VALID_PERSONAS as string[]).includes(value);
}

export async function POST(request: Request) {
  let body: TransformRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const { text, personas, language } = body;

  if (typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json({ error: "text must be a non-empty string" }, { status: 400 });
  }

  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `text must not exceed ${MAX_TEXT_LENGTH} characters` },
      { status: 400 }
    );
  }

  if (!Array.isArray(personas) || personas.length === 0 || personas.length > MAX_PERSONAS_PER_REQUEST) {
    return NextResponse.json(
      { error: `personas must be an array of 1 to ${MAX_PERSONAS_PER_REQUEST} persona names` },
      { status: 400 }
    );
  }

  if (!personas.every(isPersona)) {
    return NextResponse.json(
      { error: `each persona must be one of: ${VALID_PERSONAS.join(", ")}` },
      { status: 400 }
    );
  }

  const uniquePersonas = Array.from(new Set(personas as Persona[]));

  if (language !== "en") {
    return NextResponse.json(
      { error: "language must be 'en' (the only language implemented so far)" },
      { status: 400 }
    );
  }

  // Run every persona's transform independently so one failure doesn't drop the others.
  const results: PersonaResult[] = await Promise.all(
    uniquePersonas.map(async (persona): Promise<PersonaResult> => {
      try {
        const data = await transformDocument(text, { persona, language });
        return { persona, success: true, data };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return { persona, success: false, error: `Transformation failed: ${message}` };
      }
    })
  );

  return NextResponse.json({ results });
}

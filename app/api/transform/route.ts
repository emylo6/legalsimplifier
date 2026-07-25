import { NextResponse } from "next/server";
import { transformDocument } from "@/lib/llm/transform";
import { selfCheckOutput } from "@/lib/llm/selfCheck";
import { resolveModelName, resolveProvider } from "@/lib/llm/provider";
import { prisma } from "@/lib/db";
import { auth } from "@/auth";
import type { Language, Persona } from "@/lib/personas";
import type { StructuredOutput } from "@/lib/llm/schema";

const MAX_TEXT_LENGTH = 20_000;
const MAX_PERSONAS_PER_REQUEST = 3;
const VALID_PERSONAS: readonly Persona[] = ["general_public", "business_executive", "disputes_client"];
const VALID_LANGUAGES: readonly Language[] = ["en", "zh-Hant", "bilingual"];

// Hong Kong is the default/primary jurisdiction (business-specification.md §14).
const DEFAULT_JURISDICTION = "HK";

interface TransformRequestBody {
  text?: unknown;
  personas?: unknown;
  language?: unknown;
  fileName?: unknown;
  jurisdiction?: unknown;
}

export interface PersonaResult {
  persona: Persona;
  success: boolean;
  data?: StructuredOutput;
  error?: string;
  // Present on success only - lets the client (and the future review UI) address this generation directly.
  generationId?: string;
  reviewId?: string;
}

function isPersona(value: unknown): value is Persona {
  return typeof value === "string" && (VALID_PERSONAS as string[]).includes(value);
}

function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (VALID_LANGUAGES as string[]).includes(value);
}

export async function POST(request: Request) {
  // Middleware already rejects unauthenticated requests; re-fetching the session here
  // is what ties Document.uploaderId to a real user (BR-9), not just a gate.
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: TransformRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const { text, personas, language, fileName, jurisdiction } = body;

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

  if (!isLanguage(language)) {
    return NextResponse.json(
      { error: `language must be one of: ${VALID_LANGUAGES.join(", ")}` },
      { status: 400 }
    );
  }

  // BR-9 audit trail: persist the source once per request, regardless of how the
  // individual persona generations below turn out.
  const document = await prisma.document.create({
    data: {
      sourceText: text,
      fileName: typeof fileName === "string" && fileName.length > 0 ? fileName : null,
      jurisdiction: typeof jurisdiction === "string" && jurisdiction.length > 0 ? jurisdiction : DEFAULT_JURISDICTION,
      uploaderId: session.user.id,
    },
  });

  // Run every persona's transform independently so one failure doesn't drop the others.
  const results: PersonaResult[] = await Promise.all(
    uniquePersonas.map(async (persona): Promise<PersonaResult> => {
      try {
        const draft = await transformDocument(text, { persona, language });

        // Self-check pass (business-specification.md §11 step 7): must run before
        // persistence, but must never lose a generation if the check call itself fails -
        // record that instead so a reviewer knows the accuracy pass didn't happen.
        let confidenceFlags = draft.confidence_flags;
        try {
          const selfCheckFlags = await selfCheckOutput(text, draft);
          confidenceFlags = [...draft.confidence_flags, ...selfCheckFlags];
        } catch (selfCheckError) {
          const message = selfCheckError instanceof Error ? selfCheckError.message : "Unknown error";
          confidenceFlags = [...draft.confidence_flags, `Self-check pass could not run: ${message}`];
        }
        const data: StructuredOutput = { ...draft, confidence_flags: confidenceFlags };

        const generation = await prisma.generation.create({
          data: {
            documentId: document.id,
            persona,
            language,
            model: resolveModelName(resolveProvider(process.env.DRAFT_PROVIDER)),
            output: JSON.stringify(data),
            confidenceFlags: JSON.stringify(data.confidence_flags),
            review: { create: {} }, // defaults to status "pending", per BR-9
          },
          include: { review: true },
        });
        return { persona, success: true, data, generationId: generation.id, reviewId: generation.review!.id };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return { persona, success: false, error: `Transformation failed: ${message}` };
      }
    })
  );

  return NextResponse.json({ documentId: document.id, results });
}

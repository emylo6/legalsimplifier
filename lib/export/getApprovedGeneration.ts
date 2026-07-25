import { prisma } from "@/lib/db";
import { StructuredOutputSchema, type StructuredOutput } from "@/lib/llm/schema";

export interface ApprovedGeneration {
  documentFileName: string | null;
  persona: string;
  output: StructuredOutput;
  // Reviewer's correction if one was made, otherwise the original AI draft -
  // this is the text that gets exported.
  effectiveText: string;
}

export type GetApprovedGenerationResult =
  | { ok: true; data: ApprovedGeneration }
  | { ok: false; status: number; error: string };

// Task 3.5: "Export endpoints must return 403/409 for non-approved generations" -
// enforced once here so all three export routes share the same gate instead of
// each re-implementing the Review.status check.
export async function getApprovedGeneration(generationId: string): Promise<GetApprovedGenerationResult> {
  const review = await prisma.review.findUnique({
    where: { generationId },
    include: { generation: { include: { document: true } } },
  });

  if (!review) {
    return { ok: false, status: 404, error: "Generation not found" };
  }

  if (review.status !== "approved") {
    return { ok: false, status: 409, error: `Generation is not approved yet (status: ${review.status})` };
  }

  const parsed = StructuredOutputSchema.safeParse(JSON.parse(review.generation.output));
  if (!parsed.success) {
    return { ok: false, status: 500, error: "Stored generation output is corrupted" };
  }

  return {
    ok: true,
    data: {
      documentFileName: review.generation.document.fileName,
      persona: review.generation.persona,
      output: parsed.data,
      effectiveText: review.editedText ?? parsed.data.simplified_text,
    },
  };
}

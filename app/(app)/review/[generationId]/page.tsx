import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { PersonaOutputPanel } from "@/components/PersonaOutput";
import { ReviewActions } from "@/components/ReviewActions";
import { RatingForm } from "@/components/RatingForm";
import { StructuredOutputSchema } from "@/lib/llm/schema";
import type { ReviewStatus } from "@/lib/review/status";

const STATUS_LABELS: Record<ReviewStatus, string> = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  changes_requested: "Changes requested",
};

export default async function ReviewDetailPage({
  params,
}: {
  params: Promise<{ generationId: string }>;
}) {
  const { generationId } = await params;

  const generation = await prisma.generation.findUnique({
    where: { id: generationId },
    include: { document: true, review: true },
  });

  if (!generation || !generation.review) {
    notFound();
  }

  // Persisted from a validated LLM response (app/api/transform/route.ts) - re-validate
  // defensively rather than trusting the stored JSON blob is still well-formed.
  const output = StructuredOutputSchema.parse(JSON.parse(generation.output));
  const status = generation.review.status as ReviewStatus;
  // Reviewer's correction, if any, takes over the display and the export text -
  // the original AI draft (`output.simplified_text`) stays untouched in the audit trail.
  const displayData = generation.review.editedText
    ? { ...output, simplified_text: generation.review.editedText }
    : output;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">
          {generation.document.fileName ?? "(pasted text)"} &middot; {generation.persona}
        </h1>
        <span className="rounded-full border border-border px-3 py-1 text-xs font-medium">
          {STATUS_LABELS[status]}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">Source</h2>
          <div className="whitespace-pre-wrap rounded-lg border border-border bg-muted/30 p-4 text-sm">
            {generation.document.sourceText}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <PersonaOutputPanel data={displayData} />
          <ReviewActions generationId={generation.id} status={status} initialText={displayData.simplified_text} />

          {status === "approved" && (
            <div className="flex flex-col gap-2">
              <h2 className="text-sm font-medium text-muted-foreground">Export</h2>
              <div className="flex flex-wrap gap-3 text-sm">
                <a className="underline" href={`/api/export/${generation.id}/docx`}>
                  Word (.docx)
                </a>
                <a className="underline" href={`/api/export/${generation.id}/pdf`} target="_blank" rel="noreferrer">
                  Print / Save as PDF
                </a>
                <a className="underline" href={`/api/export/${generation.id}/text`}>
                  Copy for email
                </a>
              </div>
            </div>
          )}

          {status === "approved" && (
            <RatingForm
              generationId={generation.id}
              initialRating={generation.rating}
              initialComment={generation.ratingComment}
            />
          )}
        </div>
      </div>
    </div>
  );
}

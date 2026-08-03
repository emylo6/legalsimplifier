import { notFound } from "next/navigation";
import Link from "next/link";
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

// ponytail: duplicated in app/(app)/review/page.tsx rather than shared - two literals is a
// smaller diff than a new module, extract if a third screen needs the same pill.
const STATUS_PILL_CLASSES: Record<ReviewStatus, string> = {
  pending: "border-border bg-muted text-muted-foreground",
  approved: "border-transparent bg-accent text-accent-foreground",
  rejected: "border-destructive/30 bg-destructive/10 text-destructive",
  changes_requested: "border-amber-400/40 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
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
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 p-8">
      <header className="flex flex-col gap-3">
        <Link href="/review" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
          ← Review queue
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              {generation.document.fileName ?? "(pasted text)"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {generation.persona} &middot; {generation.language} &middot;{" "}
              {generation.createdAt.toLocaleString()}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${STATUS_PILL_CLASSES[status]}`}
          >
            {STATUS_LABELS[status]}
          </span>
        </div>
      </header>

      {output.confidence_flags.length > 0 && (
        <section className="rounded-xl border border-border border-l-4 border-l-primary bg-accent p-5 text-accent-foreground">
          <h2 className="text-sm font-semibold">Confidence flags</h2>
          <p className="mt-1 text-xs opacity-80">
            Points the model was unsure about. Check each one against the source before approving.
          </p>
          <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm">
            {output.confidence_flags.map((flag, index) => (
              <li key={index}>{flag}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Source</h2>
          <div className="max-h-[70vh] overflow-y-auto whitespace-pre-wrap rounded-xl border border-border bg-muted/30 p-5 text-sm leading-relaxed">
            {generation.document.sourceText}
          </div>
        </section>

        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Simplified output
            </h2>
            <div className="rounded-xl border border-border bg-card p-5">
              <PersonaOutputPanel data={displayData} hideUnmatchedFlags />
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <ReviewActions generationId={generation.id} status={status} initialText={displayData.simplified_text} />
          </section>

          {status === "approved" && (
            <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Export</h2>
              <div className="flex flex-wrap gap-2 text-sm">
                <a
                  className="rounded-lg border border-border px-3 py-1.5 font-medium transition-colors hover:bg-muted"
                  href={`/api/export/${generation.id}/docx`}
                >
                  Word (.docx)
                </a>
                <a
                  className="rounded-lg border border-border px-3 py-1.5 font-medium transition-colors hover:bg-muted"
                  href={`/api/export/${generation.id}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Print / Save as PDF
                </a>
                <a
                  className="rounded-lg border border-border px-3 py-1.5 font-medium transition-colors hover:bg-muted"
                  href={`/api/export/${generation.id}/text`}
                >
                  Copy for email
                </a>
              </div>
            </section>
          )}

          {status === "approved" && (
            <section className="rounded-xl border border-border bg-card p-5">
              <RatingForm
                generationId={generation.id}
                initialRating={generation.rating}
                initialComment={generation.ratingComment}
              />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { prisma } from "@/lib/db";
import type { ReviewStatus } from "@/lib/review/status";

const STATUS_LABELS: Record<ReviewStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  changes_requested: "Changes requested",
};

// ponytail: duplicated in the review detail page rather than shared - two literals is a
// smaller diff than a new module, extract if a third screen needs the same pill.
const STATUS_PILL_CLASSES: Record<ReviewStatus, string> = {
  pending: "border-border bg-muted text-muted-foreground",
  approved: "border-transparent bg-accent text-accent-foreground",
  rejected: "border-destructive/30 bg-destructive/10 text-destructive",
  changes_requested: "border-amber-400/40 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
};

const EXCERPT_LENGTH = 80;

function documentLabel(fileName: string | null, sourceText: string): string {
  if (fileName) return fileName;
  const excerpt = sourceText.trim().slice(0, EXCERPT_LENGTH);
  return excerpt.length < sourceText.trim().length ? `${excerpt}…` : excerpt || "(pasted text)";
}

export default async function ReviewQueuePage() {
  // Task 3.4: "listing pending generations" - the queue is what still needs a
  // reviewing solicitor's sign-off before anything can be sent externally.
  const pendingReviews = await prisma.review.findMany({
    where: { status: "pending" },
    include: { generation: { include: { document: true } } },
    orderBy: { generation: { createdAt: "asc" } },
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 p-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Review queue</h1>
        <p className="text-sm text-muted-foreground">
          Simplified documents waiting for a reviewer to approve, correct or reject.
        </p>
      </header>

      {pendingReviews.length === 0 ? (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-border bg-card p-8">
          <p className="text-sm font-medium">No generations yet</p>
          <p className="text-sm text-muted-foreground">
            Simplify a document to see it here.{" "}
            <Link href="/" className="font-medium text-primary underline underline-offset-4">
              Simplify a document
            </Link>
          </p>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {pendingReviews.map((review) => {
            const status = review.status as ReviewStatus;
            return (
              <li key={review.id}>
                <Link
                  href={`/review/${review.generation.id}`}
                  className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-muted/50"
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-sm font-medium">
                      {documentLabel(review.generation.document.fileName, review.generation.document.sourceText)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {review.generation.persona} &middot; {review.generation.language} &middot;{" "}
                      {review.generation.createdAt.toLocaleString()}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${STATUS_PILL_CLASSES[status]}`}
                  >
                    {STATUS_LABELS[status]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

import Link from "next/link";
import { prisma } from "@/lib/db";

export default async function ReviewQueuePage() {
  // Task 3.4: "listing pending generations" - the queue is what still needs a
  // reviewing solicitor's sign-off before anything can be sent externally.
  const pendingReviews = await prisma.review.findMany({
    where: { status: "pending" },
    include: { generation: { include: { document: true } } },
    orderBy: { generation: { createdAt: "asc" } },
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 p-8">
      <h1 className="text-xl font-semibold">Review queue</h1>

      {pendingReviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing waiting for review.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
          {pendingReviews.map((review) => (
            <li key={review.id}>
              <Link
                href={`/review/${review.generation.id}`}
                className="flex items-center justify-between gap-4 p-4 text-sm hover:bg-muted/40"
              >
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">
                    {review.generation.document.fileName ?? "(pasted text)"}
                  </span>
                  <span className="text-muted-foreground">
                    {review.generation.persona} &middot; {review.generation.createdAt.toLocaleString()}
                  </span>
                </span>
                <span className="text-muted-foreground">View →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

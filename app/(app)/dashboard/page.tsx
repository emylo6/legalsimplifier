import Link from "next/link";
import { prisma } from "@/lib/db";

// ponytail: fixed page size, no pagination UI - this is an internal glossary/prompt-gap
// finder, not a paginated report. Raise LOWEST_RATED_LIMIT if that stops being enough.
const LOWEST_RATED_LIMIT = 50;

// Task 4.3 / BR-23: lowest-rated recent generations, so glossary and prompt gaps can be
// spotted from reviewer feedback. Plain server-rendered table - no charting library.
export default async function DashboardPage() {
  const ratedGenerations = await prisma.generation.findMany({
    where: { rating: { not: null } },
    include: { document: true },
    orderBy: [{ rating: "asc" }, { createdAt: "desc" }],
    take: LOWEST_RATED_LIMIT,
  });

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 p-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Lowest-rated generations</h1>
        <p className="text-sm text-muted-foreground">
          Reviewer ratings, worst first — where the glossary and prompts need work.
        </p>
      </header>

      {ratedGenerations.length === 0 ? (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-border bg-card p-8">
          <p className="text-sm font-medium">No ratings submitted yet</p>
          <p className="text-sm text-muted-foreground">
            Approve and rate a generation in the{" "}
            <Link href="/review" className="font-medium text-primary underline underline-offset-4">
              review queue
            </Link>{" "}
            to see it here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 font-medium">Rating</th>
                <th className="px-4 py-3 font-medium">Document</th>
                <th className="px-4 py-3 font-medium">Persona</th>
                <th className="px-4 py-3 font-medium">Language</th>
                <th className="px-4 py-3 font-medium">Comment</th>
                <th className="px-4 py-3 font-medium">Generated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ratedGenerations.map((generation) => (
                <tr key={generation.id} className="transition-colors hover:bg-muted/40">
                  <td className="px-4 py-3 font-semibold text-primary">
                    {generation.rating}
                    <span className="text-xs font-normal text-muted-foreground"> / 5</span>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/review/${generation.id}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {generation.document.fileName ?? "(pasted text)"}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{generation.persona}</td>
                  <td className="px-4 py-3">{generation.language}</td>
                  <td className="px-4 py-3 text-muted-foreground">{generation.ratingComment ?? "—"}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                    {generation.createdAt.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

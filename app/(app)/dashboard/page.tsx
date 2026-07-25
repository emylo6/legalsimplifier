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
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-8">
      <h1 className="text-xl font-semibold">Lowest-rated generations</h1>

      {ratedGenerations.length === 0 ? (
        <p className="text-sm text-muted-foreground">No ratings submitted yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40">
              <tr>
                <th className="p-3 font-medium">Rating</th>
                <th className="p-3 font-medium">Document</th>
                <th className="p-3 font-medium">Persona</th>
                <th className="p-3 font-medium">Language</th>
                <th className="p-3 font-medium">Comment</th>
                <th className="p-3 font-medium">Generated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ratedGenerations.map((generation) => (
                <tr key={generation.id}>
                  <td className="p-3 font-medium">{generation.rating} / 5</td>
                  <td className="p-3">
                    <Link href={`/review/${generation.id}`} className="underline">
                      {generation.document.fileName ?? "(pasted text)"}
                    </Link>
                  </td>
                  <td className="p-3">{generation.persona}</td>
                  <td className="p-3">{generation.language}</td>
                  <td className="p-3 text-muted-foreground">{generation.ratingComment ?? "—"}</td>
                  <td className="p-3 text-muted-foreground">{generation.createdAt.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

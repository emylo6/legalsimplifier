import { NextResponse } from "next/server";
import { getApprovedGeneration } from "@/lib/export/getApprovedGeneration";

// Task 3.5: "copy for email" plain-text/markdown export.
export async function GET(_request: Request, { params }: { params: Promise<{ generationId: string }> }) {
  const { generationId } = await params;
  const result = await getApprovedGeneration(generationId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const { output, effectiveText } = result.data;

  const glossarySection =
    output.glossary.length > 0
      ? `\n\n## Key terms explained\n${output.glossary.map((entry) => `- **${entry.term}:** ${entry.plain_explanation}`).join("\n")}`
      : "";

  const markdown = `# ${output.in_short}\n\n${effectiveText}${glossarySection}\n\n---\n\n*${output.disclaimer}*\n`;

  return new NextResponse(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `inline; filename="simplified-${generationId}.md"`,
    },
  });
}

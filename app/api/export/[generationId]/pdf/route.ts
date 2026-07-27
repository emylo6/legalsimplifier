import { NextResponse } from "next/server";
import { getApprovedGeneration } from "@/lib/export/getApprovedGeneration";

// Task 3.5: "a print-friendly HTML route the browser prints to PDF is acceptable" -
// simplest working approach per the build plan, so this serves HTML rather than
// generating actual PDF bytes; the reviewer uses the browser's own print-to-PDF.
const HTML_ESCAPE_MAP: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };
function escapeHtml(value: string): string {
  return value.replace(/[&<>]/g, (character) => HTML_ESCAPE_MAP[character]);
}

export async function GET(_request: Request, { params }: { params: Promise<{ generationId: string }> }) {
  const { generationId } = await params;
  const result = await getApprovedGeneration(generationId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const { output, effectiveText, documentFileName } = result.data;

  const glossaryItems = output.glossary
    .map(
      (entry) =>
        `<li><strong>${escapeHtml(entry.term)}:</strong> ${escapeHtml(entry.plain_explanation)}</li>`
    )
    .join("\n");

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(documentFileName ?? "Simplified document")}</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 40rem; margin: 2rem auto; line-height: 1.5; color: #111; }
  h1 { font-size: 1.25rem; }
  .simplified-text { white-space: pre-wrap; }
  .disclaimer { font-style: italic; color: #444; margin-top: 2rem; }
  .print-button { margin-bottom: 1.5rem; }
  @media print { .print-button { display: none; } }
</style>
</head>
<body>
<button class="print-button" onclick="window.print()">Print / Save as PDF</button>
<h1>${escapeHtml(output.in_short)}</h1>
<p class="simplified-text">${escapeHtml(effectiveText)}</p>
${output.glossary.length > 0 ? `<h2>Key terms explained</h2><ul>${glossaryItems}</ul>` : ""}
<p class="disclaimer">${escapeHtml(output.disclaimer)}</p>
</body>
</html>`;

  return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

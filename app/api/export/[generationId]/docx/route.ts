import { NextResponse } from "next/server";
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from "docx";
import { getApprovedGeneration } from "@/lib/export/getApprovedGeneration";

// Task 3.5: Word export of an approved generation.
// ponytail: paragraphs split on blank lines, no markdown-to-docx conversion -
// the reviewer already approved this exact text; upgrade to real markdown
// rendering only if formatted (headings/lists) export is actually requested.
export async function GET(_request: Request, { params }: { params: Promise<{ generationId: string }> }) {
  const { generationId } = await params;
  const result = await getApprovedGeneration(generationId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const { output, effectiveText } = result.data;

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: output.in_short, heading: HeadingLevel.HEADING_1 }),
          ...effectiveText
            .split(/\n+/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => new Paragraph({ text: line })),
          new Paragraph({ text: "Key terms explained", heading: HeadingLevel.HEADING_2 }),
          ...output.glossary.map(
            (entry) =>
              new Paragraph({
                children: [
                  new TextRun({ text: `${entry.term}: `, bold: true }),
                  new TextRun({ text: entry.plain_explanation }),
                ],
              })
          ),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: output.disclaimer, italics: true })] }),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="simplified-${generationId}.docx"`,
    },
  });
}

// ponytail: smallest runnable check for lib/parsing/extractText.ts — not a full test suite.
// Exercises the real dispatch + txt/docx/pdf handlers against hand-built minimal fixtures.
// Does NOT exercise actual OCR (needs network access to fetch tesseract traineddata); that
// path should be verified manually against a real scanned PDF per the build plan's QA step.
import assert from "node:assert/strict";
import JSZip from "jszip";
import { extractDocumentText, hasMeaningfulText } from "../lib/parsing/extractText.ts";

async function buildMinimalDocx(paragraphs: string[]): Promise<Buffer> {
  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );
  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );
  const body = paragraphs.map((p) => `<w:p><w:r><w:t>${p}</w:t></w:r></w:p>`).join("");
  zip.file(
    "word/document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`
  );
  return zip.generateAsync({ type: "nodebuffer" });
}

// Minimal single-page PDF with a real text-drawing operator, byte-exact xref table.
function buildMinimalPdf(text: string): Buffer {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 1000 200] /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  const stream = `BT /F1 10 Tf 20 100 Td (${text}) Tj ET`;
  const streamObj = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;

  let body = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((obj, index) => {
    offsets.push(body.length);
    body += `${index + 1} 0 obj\n${obj}\nendobj\n`;
  });
  offsets.push(body.length);
  body += `5 0 obj\n${streamObj}\nendobj\n`;

  const xrefStart = body.length;
  let xref = `xref\n0 6\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    xref += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  }
  body += xref;
  body += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(body, "latin1");
}

async function main() {
  // .txt: passthrough, no library involved.
  const txtResult = await extractDocumentText("notice.txt", Buffer.from("Hello clause 1.\nClause 2.", "utf-8"));
  assert.equal(txtResult.text, "Hello clause 1.\nClause 2.");
  assert.equal(txtResult.ocrUsed, false);

  // .docx: paragraph breaks must survive as double newlines (clause numbering not collapsed).
  const docxBuffer = await buildMinimalDocx(["Clause 1. Introduction.", "Clause 2. Definitions."]);
  const docxResult = await extractDocumentText("contract.docx", docxBuffer);
  assert.equal(docxResult.ocrUsed, false);
  assert.match(docxResult.text, /Clause 1\. Introduction\.\s*\n\s*\n\s*Clause 2\. Definitions\./);

  // .pdf with a real text layer: extracted directly, no OCR needed.
  const pdfBuffer = buildMinimalPdf("Clause 1. Introduction to this contract.");
  const pdfResult = await extractDocumentText("contract.pdf", pdfBuffer);
  assert.equal(pdfResult.ocrUsed, false);
  assert.match(pdfResult.text, /Clause 1\. Introduction to this contract\./);

  // Unsupported extension is rejected, not silently ignored.
  await assert.rejects(() => extractDocumentText("contract.rtf", Buffer.from("x")), /Unsupported file type/);

  // hasMeaningfulText is the OCR-trigger threshold: verify its edge cases directly,
  // since exercising the real OCR path needs network access for tesseract traineddata.
  assert.equal(hasMeaningfulText(""), false);
  assert.equal(hasMeaningfulText("   \n\n  "), false);
  assert.equal(hasMeaningfulText("short"), false);
  assert.equal(hasMeaningfulText("this is definitely long enough to count as real text"), true);

  console.log("checkParsing: all checks passed");
}

main().catch((error) => {
  console.error("checkParsing: FAILED");
  console.error(error);
  process.exitCode = 1;
});

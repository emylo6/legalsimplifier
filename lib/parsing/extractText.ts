import { tmpdir } from "node:os";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { createWorker } from "tesseract.js";

export interface ExtractedDocument {
  text: string;
  /** True when the text came from OCR rather than a native text layer — callers should warn the user to check for errors. */
  ocrUsed: boolean;
}

// Below this many non-whitespace characters, a PDF's "text layer" is almost always stray
// metadata/watermark noise rather than real content, so treat it as scanned and OCR it.
const MIN_MEANINGFUL_PDF_TEXT_CHARS = 20;

export function hasMeaningfulText(text: string): boolean {
  return text.replace(/\s+/g, "").length >= MIN_MEANINGFUL_PDF_TEXT_CHARS;
}

export async function extractDocumentText(fileName: string, buffer: Buffer): Promise<ExtractedDocument> {
  const extension = fileName.toLowerCase().split(".").pop();
  switch (extension) {
    case "txt":
      return extractFromTxt(buffer);
    case "docx":
      return extractFromDocx(buffer);
    case "pdf":
      return extractFromPdf(buffer);
    default:
      throw new Error(`Unsupported file type: .${extension ?? "unknown"}. Upload a .docx, .pdf, or .txt file.`);
  }
}

function extractFromTxt(buffer: Buffer): ExtractedDocument {
  return { text: buffer.toString("utf-8"), ocrUsed: false };
}

async function extractFromDocx(buffer: Buffer): Promise<ExtractedDocument> {
  // mammoth separates each paragraph with two newlines, which keeps clause numbering intact.
  const { value } = await mammoth.extractRawText({ buffer });
  return { text: value, ocrUsed: false };
}

async function extractFromPdf(buffer: Buffer): Promise<ExtractedDocument> {
  const parser = new PDFParse({ data: buffer });
  try {
    // Default pageJoiner injects "-- page N of M --" markers between pages, which would leak
    // into the LLM prompt as noise; use a plain paragraph break instead, matching docx handling.
    const result = await parser.getText({ pageJoiner: "\n\n" });
    if (hasMeaningfulText(result.text)) {
      return { text: result.text, ocrUsed: false };
    }
    // No usable text layer - this is a scanned PDF. Render pages to images and OCR them
    // rather than returning empty text.
    return await ocrPdfPages(parser);
  } finally {
    await parser.destroy();
  }
}

async function ocrPdfPages(parser: PDFParse): Promise<ExtractedDocument> {
  const screenshot = await parser.getScreenshot({ scale: 2 });
  if (screenshot.pages.length === 0) {
    throw new Error("This PDF has no extractable text and no pages could be rendered for OCR.");
  }

  // Cache the downloaded language data in the OS temp dir, not the working directory - the
  // working directory may be read-only in production (e.g. serverless deployments).
  const worker = await createWorker("eng", undefined, { cachePath: tmpdir() });
  try {
    const pageTexts: string[] = [];
    for (const page of screenshot.pages) {
      const { data } = await worker.recognize(Buffer.from(page.data));
      pageTexts.push(data.text.trim());
    }
    // Two newlines between pages, matching the paragraph-break convention used for docx.
    const text = pageTexts.join("\n\n").trim();
    if (!hasMeaningfulText(text)) {
      throw new Error(
        "This looks like a scanned PDF, and OCR could not extract any readable text from it. Try a clearer scan or paste the text manually."
      );
    }
    return { text, ocrUsed: true };
  } finally {
    await worker.terminate();
  }
}

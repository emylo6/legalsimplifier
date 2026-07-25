import { NextResponse } from "next/server";
import { extractDocumentText } from "@/lib/parsing/extractText";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB - generous for legal docs, bounds OCR cost/time
const ALLOWED_EXTENSIONS = ["docx", "pdf", "txt"];

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Request must be multipart/form-data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "A file field is required" }, { status: 400 });
  }

  const extension = file.name.toLowerCase().split(".").pop();
  if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
    return NextResponse.json(
      { error: `Unsupported file type. Upload a .${ALLOWED_EXTENSIONS.join(", .")} file.` },
      { status: 400 }
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: `File is too large; the limit is ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB.` },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const { text, ocrUsed } = await extractDocumentText(file.name, buffer);
    return NextResponse.json({ text, ocrUsed });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Could not read this file: ${message}` }, { status: 400 });
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/auth";
import { isReviewAction, statusForAction } from "@/lib/review/status";

interface ReviewRequestBody {
  action?: unknown;
  editedText?: unknown;
}

// Task 3.4: Approve / Request changes / Reject, optionally carrying the reviewer's
// corrected text. Enforced here, not just in the UI - once approved, a generation is
// locked (§13: "no output reaches a client without a reviewing solicitor's sign-off").
export async function PATCH(request: Request, { params }: { params: Promise<{ generationId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { generationId } = await params;

  let body: ReviewRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const { action, editedText } = body;
  if (!isReviewAction(action)) {
    return NextResponse.json(
      { error: "action must be one of: approve, reject, request_changes" },
      { status: 400 }
    );
  }

  if (editedText !== undefined && typeof editedText !== "string") {
    return NextResponse.json({ error: "editedText must be a string" }, { status: 400 });
  }

  const review = await prisma.review.findUnique({ where: { generationId } });
  if (!review) {
    return NextResponse.json({ error: "Generation not found" }, { status: 404 });
  }

  if (review.status === "approved") {
    return NextResponse.json(
      { error: "This generation is already approved and locked from further changes" },
      { status: 409 }
    );
  }

  const updated = await prisma.review.update({
    where: { generationId },
    data: {
      status: statusForAction(action),
      reviewerId: session.user.id,
      reviewedAt: new Date(),
      ...(typeof editedText === "string" && editedText.trim().length > 0 ? { editedText } : {}),
    },
  });

  return NextResponse.json({ review: updated });
}

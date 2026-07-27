import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/auth";
import { isValidRating } from "@/lib/review/rating";

interface RatingRequestBody {
  rating?: unknown;
  comment?: unknown;
}

// Task 4.3 / BR-23: 1-5 quality rating + optional comment, only on generations that
// have already cleared review - rating a draft that hasn't been signed off yet isn't
// meaningful feedback on the output actually sent.
export async function PATCH(request: Request, { params }: { params: Promise<{ generationId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { generationId } = await params;

  let body: RatingRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const { rating, comment } = body;
  if (!isValidRating(rating)) {
    return NextResponse.json({ error: "rating must be an integer from 1 to 5" }, { status: 400 });
  }

  if (comment !== undefined && typeof comment !== "string") {
    return NextResponse.json({ error: "comment must be a string" }, { status: 400 });
  }

  const review = await prisma.review.findUnique({ where: { generationId } });
  if (!review) {
    return NextResponse.json({ error: "Generation not found" }, { status: 404 });
  }

  if (review.status !== "approved") {
    return NextResponse.json({ error: "Only approved generations can be rated" }, { status: 409 });
  }

  const updated = await prisma.generation.update({
    where: { id: generationId },
    data: {
      rating,
      ratingComment: typeof comment === "string" && comment.trim().length > 0 ? comment : null,
    },
  });

  return NextResponse.json({ rating: updated.rating, ratingComment: updated.ratingComment });
}

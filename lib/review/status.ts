// Review.status values (see prisma/schema.prisma) and the reviewer actions that
// produce them. Shared between the review API route and the review UI so the two
// don't drift.

export type ReviewStatus = "pending" | "approved" | "rejected" | "changes_requested";

export type ReviewAction = "approve" | "reject" | "request_changes";

const ACTION_TO_STATUS: Record<ReviewAction, ReviewStatus> = {
  approve: "approved",
  reject: "rejected",
  request_changes: "changes_requested",
};

const VALID_ACTIONS = Object.keys(ACTION_TO_STATUS) as ReviewAction[];

export function isReviewAction(value: unknown): value is ReviewAction {
  return typeof value === "string" && (VALID_ACTIONS as string[]).includes(value);
}

export function statusForAction(action: ReviewAction): ReviewStatus {
  return ACTION_TO_STATUS[action];
}

// No auth yet (Task 3.6 will replace this), matching the PLACEHOLDER_UPLOADER
// pattern already used for Document.uploader in app/api/transform/route.ts.
export const PLACEHOLDER_REVIEWER = "local-dev-reviewer";

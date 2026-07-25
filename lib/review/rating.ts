// BR-23 feedback loop (Task 4.3): 1-5 quality rating on an approved generation.
// Shared between the rating API route and the rating UI so the two don't drift.

export const RATING_MIN = 1;
export const RATING_MAX = 5;

export function isValidRating(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= RATING_MIN && value <= RATING_MAX;
}

// ponytail: smallest runnable check for lib/review/rating.ts — not a full test suite.
import assert from "node:assert/strict";
import { isValidRating, RATING_MIN, RATING_MAX } from "../lib/review/rating.ts";

assert.equal(RATING_MIN, 1, "rating floor is 1");
assert.equal(RATING_MAX, 5, "rating ceiling is 5");

for (const value of [1, 2, 3, 4, 5]) {
  assert.ok(isValidRating(value), `${value} is a valid rating`);
}

assert.ok(!isValidRating(0), "0 is below the floor");
assert.ok(!isValidRating(6), "6 is above the ceiling");
assert.ok(!isValidRating(3.5), "non-integer rating is rejected");
assert.ok(!isValidRating("3"), "string rating is rejected");
assert.ok(!isValidRating(null), "null rating is rejected");
assert.ok(!isValidRating(undefined), "undefined rating is rejected");

console.log("checkRating: all assertions passed");

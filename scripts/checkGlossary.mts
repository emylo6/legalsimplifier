// ponytail: smallest runnable check for lib/glossary/highlightTerms.ts — not a full test suite.
import assert from "node:assert/strict";
import { wrapGlossaryTerms } from "../lib/glossary/highlightTerms.ts";

// Basic term present, case-insensitive match, original casing preserved in output.
const out1 = wrapGlossaryTerms("This clause is Without Prejudice and binding.", [
  { term: "without prejudice", plain_explanation: "settlement talk" },
]);
assert.ok(out1.includes('data-term="without prejudice"'), "wraps a case-insensitive match");
assert.ok(out1.includes(">Without Prejudice<"), "preserves original casing of the matched text");

// Term with a slash in the middle still matches via word-boundary anchors at the edges.
const out2 = wrapGlossaryTerms("Both sides must complete Discovery / disclosure by Friday.", [
  { term: "Discovery / disclosure", plain_explanation: "document exchange" },
]);
assert.ok(out2.includes('data-term="Discovery / disclosure"'), "matches a term containing a slash");

// Term not present in the text is left untouched (no stray span).
const out3 = wrapGlossaryTerms("No relevant terms here.", [{ term: "Force majeure", plain_explanation: "..." }]);
assert.ok(!out3.includes("data-term"), "does not wrap a term that never appears in the text");

// Quotes in the explanation are escaped so they cannot break out of the data attribute.
const out4 = wrapGlossaryTerms("Indemnity applies.", [
  { term: "Indemnity", plain_explanation: 'A "promise" to cover losses.' },
]);
assert.ok(out4.includes("&quot;promise&quot;"), "escapes double quotes in the explanation");
assert.ok(!out4.includes('data-explanation="A "promise"'), "does not leak an unescaped quote into the attribute");

// Only the first occurrence gets wrapped (documented ponytail simplification).
const out5 = wrapGlossaryTerms("Indemnity. Indemnity again.", [{ term: "Indemnity", plain_explanation: "..." }]);
assert.equal((out5.match(/data-term="Indemnity"/g) ?? []).length, 1, "wraps only the first occurrence per term");

console.log("checkGlossary: all assertions passed");

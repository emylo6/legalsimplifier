import { escapeRegExp } from "@/lib/glossary/highlightTerms";

// Matches the clause/paragraph reference vocabulary used in source_references
// (business-specification.md §9), e.g. "cl. 4.2", "para 17", "§9.3".
const CLAUSE_REFERENCE_WORDS = "cl\\.?|clause|para\\.?|paragraph|section|s\\.?|§";

function extractClauseNumber(flagText: string): string | null {
  const match = flagText.match(new RegExp(`(?:${CLAUSE_REFERENCE_WORDS})\\s*(\\d+(?:\\.\\d+)*)`, "i"));
  return match ? match[1] : null;
}

export interface AnnotatedConfidenceFlags {
  annotatedText: string;
  // Flags that don't cite a clause/paragraph reference, or whose reference wasn't found
  // in the body text - still surfaced by the caller, just not inline.
  unmatchedFlags: string[];
}

// BR-9/§13: reviewers must not have to hunt for what needs double-checking. This inserts an
// inline warning badge right after the clause/paragraph reference each confidence flag names,
// so the warning sits next to the text it concerns instead of in a separate list.
// ponytail: matches on the flag's clause number against the first occurrence of the same
// reference in the body text - flags are written to cite the exact clause, same convention
// already used for source_references, so this is enough without a location field in the schema.
export function annotateConfidenceFlags(markdownText: string, confidenceFlags: string[]): AnnotatedConfidenceFlags {
  const unmatchedFlags: string[] = [];

  const annotatedText = confidenceFlags.reduce((text, flag) => {
    const clauseNumber = extractClauseNumber(flag);
    if (!clauseNumber) {
      unmatchedFlags.push(flag);
      return text;
    }

    const pattern = new RegExp(`((?:${CLAUSE_REFERENCE_WORDS})\\s*${escapeRegExp(clauseNumber)}\\b)`, "i");
    if (!pattern.test(text)) {
      unmatchedFlags.push(flag);
      return text;
    }

    const escapedFlag = flag.replace(/"/g, "&quot;");
    return text.replace(
      pattern,
      `$1<span class="ml-1 inline-flex cursor-help items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 align-middle text-[10px] font-semibold leading-none text-amber-900 dark:bg-amber-900 dark:text-amber-100" title="${escapedFlag}">⚠ review</span>`
    );
  }, markdownText);

  return { annotatedText, unmatchedFlags };
}

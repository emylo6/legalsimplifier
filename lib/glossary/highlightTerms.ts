import type { GlossaryEntry } from "@/lib/llm/schema";

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Wraps the first occurrence of each glossary term in the source markdown with an
// inline span carrying the term + explanation, so the rendered output can show a
// tooltip. ponytail: first occurrence only, exact-text match — good enough for the
// terms a single generation actually surfaces; revisit if fuzzy/plural matching
// turns out to be needed.
export function wrapGlossaryTerms(markdownText: string, glossary: GlossaryEntry[]): string {
  return glossary.reduce((text, entry) => {
    const pattern = new RegExp(`\\b(${escapeRegExp(entry.term)})\\b`, "i");
    if (!pattern.test(text)) return text;
    const term = entry.term.replace(/"/g, "&quot;");
    const explanation = entry.plain_explanation.replace(/"/g, "&quot;");
    return text.replace(
      pattern,
      `<span class="cursor-help underline decoration-dotted underline-offset-2" data-term="${term}" data-explanation="${explanation}">$1</span>`
    );
  }, markdownText);
}

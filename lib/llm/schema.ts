import { z } from "zod";

// Matches the structured output schema in business-specification.md §9 exactly.

export const GlossaryEntrySchema = z.object({
  term: z.string(),
  plain_explanation: z.string(),
});

export const KeyDateSchema = z.object({
  date: z.string(),
  description: z.string(),
});

export const KeyRiskSchema = z.object({
  issue: z.string(),
  rating: z.enum(["low", "medium", "high"]),
  exposure_hkd: z.string(),
});

export const ProcedureTimelineEntrySchema = z.object({
  step: z.string(),
  expected_duration: z.string(),
  estimated_cost_hkd: z.string(),
});

// The reader-facing content fields that vary by language. Shared by the top-level
// (English, or the single language requested) fields and by the `zh_hant` field below -
// for bilingual output both are populated from the same model call (business-specification.md
// §8.1 base rule 8), never by translating one into the other afterward.
const TranslatableContentSchema = z.object({
  in_short: z.string(),
  simplified_text: z.string(),
  glossary: z.array(GlossaryEntrySchema),
  key_dates: z.array(KeyDateSchema),
  key_risks: z.array(KeyRiskSchema),
  procedure_timeline: z.array(ProcedureTimelineEntrySchema),
  disclaimer: z.string(),
});

export const StructuredOutputSchema = z.object({
  persona: z.enum(["general_public", "business_executive", "disputes_client"]),
  language: z.enum(["en", "zh-Hant", "bilingual"]),
  document_type: z.enum([
    "contract_clause",
    "judgment",
    "pleading",
    "regulatory_notice",
    "article",
    "correspondence",
  ]),
  source_references: z.array(z.string()),
  confidence_flags: z.array(z.string()),
  // Present only when language === "bilingual" - the Traditional Chinese counterpart of the
  // top-level content fields below. Optional so single-language output (the existing shape)
  // keeps validating unchanged.
  zh_hant: TranslatableContentSchema.optional(),
}).merge(TranslatableContentSchema);

export type GlossaryEntry = z.infer<typeof GlossaryEntrySchema>;
export type KeyDate = z.infer<typeof KeyDateSchema>;
export type KeyRisk = z.infer<typeof KeyRiskSchema>;
export type ProcedureTimelineEntry = z.infer<typeof ProcedureTimelineEntrySchema>;
export type StructuredOutput = z.infer<typeof StructuredOutputSchema>;

// Builds a StructuredOutput-shaped view of the Traditional Chinese content for rendering -
// overlays zh_hant's translated fields onto the (otherwise English) top-level ones. Returns
// null when the generation isn't bilingual, so callers can fall back to a single-column view.
export function selectZhHantView(data: StructuredOutput): StructuredOutput | null {
  if (!data.zh_hant) return null;
  return { ...data, ...data.zh_hant };
}

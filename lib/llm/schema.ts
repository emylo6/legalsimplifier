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
  in_short: z.string(),
  simplified_text: z.string(),
  glossary: z.array(GlossaryEntrySchema),
  key_dates: z.array(KeyDateSchema),
  key_risks: z.array(KeyRiskSchema),
  procedure_timeline: z.array(ProcedureTimelineEntrySchema),
  source_references: z.array(z.string()),
  confidence_flags: z.array(z.string()),
  disclaimer: z.string(),
});

export type GlossaryEntry = z.infer<typeof GlossaryEntrySchema>;
export type KeyDate = z.infer<typeof KeyDateSchema>;
export type KeyRisk = z.infer<typeof KeyRiskSchema>;
export type ProcedureTimelineEntry = z.infer<typeof ProcedureTimelineEntrySchema>;
export type StructuredOutput = z.infer<typeof StructuredOutputSchema>;

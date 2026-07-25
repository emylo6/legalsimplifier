// Verbatim from business-specification.md §10 — do not paraphrase.
// A plain data file, per Task 2.5 (a Prisma-backed table is only worth it once
// this needs lawyer-editable updates without a redeploy — not yet).
export interface CanonicalGlossaryTerm {
  term: string;
  generalPublic: string;
  businessExecutive: string;
  disputesClient: string;
}

export const CANONICAL_GLOSSARY: CanonicalGlossaryTerm[] = [
  {
    term: "Without prejudice",
    generalPublic:
      "This letter was written as part of settlement talks and generally can't be used against you in court.",
    businessExecutive: "Settlement-context correspondence; not admissible as an admission of liability.",
    disputesClient: "Marked without prejudice — protected from being put before the court as an admission.",
  },
  {
    term: "Discovery / disclosure",
    generalPublic: "Both sides have to show each other their relevant documents.",
    businessExecutive: "Mutual document-exchange obligation; drives cost and timeline.",
    disputesClient: "The stage where both sides exchange relevant documents — expect a request for yours.",
  },
  {
    term: "Interlocutory injunction",
    generalPublic: "A temporary court order stopping someone doing something until the case is decided.",
    businessExecutive: "Temporary court-ordered restraint — often urgent, cost-sensitive.",
    disputesClient:
      "A temporary order the court granted (or is being asked to grant) to freeze the situation until trial.",
  },
  {
    term: "Limitation period",
    generalPublic: "The legal deadline by which a claim must be started.",
    businessExecutive: "Hard filing deadline — missing it can end the claim entirely.",
    disputesClient: "The date by which this claim must be filed — missing it can be fatal to the case.",
  },
  {
    term: "Force majeure",
    generalPublic: "An event outside anyone's control (like a natural disaster) that excuses a delay.",
    businessExecutive: "Risk-allocation clause for uncontrollable events — check the trigger list and notice requirements.",
    disputesClient:
      "A clause that may excuse non-performance for extraordinary events — relevant if either side is relying on it.",
  },
  {
    term: "Indemnity",
    generalPublic: "A promise to cover someone else's losses if something goes wrong.",
    businessExecutive: "Contractual risk transfer — check the cap and carve-outs.",
    disputesClient:
      "One party has promised to cover the other's losses in certain situations — check if that applies here.",
  },
  {
    term: "Calderbank offer",
    generalPublic:
      "A private settlement offer that can affect who pays legal costs later, even though the judge doesn't see it until after the decision.",
    businessExecutive: "Costs-shifting settlement tool — relevant to litigation budget and strategy.",
    disputesClient:
      "A formal settlement offer that could affect the costs order later — worth discussing with your solicitor.",
  },
];

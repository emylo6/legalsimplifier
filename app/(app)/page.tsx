"use client";

import { useState, type ChangeEvent, type DragEvent, type MouseEvent as ReactMouseEvent } from "react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { Tooltip } from "@base-ui/react/tooltip";
import { Button } from "@/components/ui/button";
import { wrapGlossaryTerms } from "@/lib/glossary/highlightTerms";
import { annotateConfidenceFlags } from "@/lib/llm/confidenceFlags";
import type { GlossaryEntry, StructuredOutput } from "@/lib/llm/schema";
import type { Persona } from "@/lib/personas";
import type { PersonaResult } from "@/app/api/transform/route";

const PERSONA_LABELS: Record<Persona, string> = {
  general_public: "General Public",
  business_executive: "Business Executive",
  disputes_client: "Disputes Client",
};

const PERSONA_OPTIONS = Object.keys(PERSONA_LABELS) as Persona[];

function renderMarkdown(text: string, glossary: GlossaryEntry[]): string {
  return DOMPurify.sanitize(marked.parse(wrapGlossaryTerms(text, glossary), { async: false }) as string);
}

function findGlossaryTermElement(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>("[data-term]") : null;
}

function PersonaOutput({ data }: { data: StructuredOutput }) {
  const [tooltip, setTooltip] = useState<{ anchor: HTMLElement; term: string; explanation: string } | null>(null);
  // BR-9/§13: confidence flags must be visible next to the text they concern, not buried.
  // Flags citing a clause/paragraph reference get an inline badge there; anything that can't
  // be located inline still surfaces, in the panel below, rather than being dropped.
  const { annotatedText, unmatchedFlags } = annotateConfidenceFlags(data.simplified_text, data.confidence_flags);

  function openTooltipFor(element: HTMLElement) {
    setTooltip({
      anchor: element,
      term: element.dataset.term ?? "",
      explanation: element.dataset.explanation ?? "",
    });
  }

  function handleMouseOver(event: ReactMouseEvent<HTMLDivElement>) {
    const element = findGlossaryTermElement(event.target);
    if (element) openTooltipFor(element);
  }

  function handleMouseOut(event: ReactMouseEvent<HTMLDivElement>) {
    if (findGlossaryTermElement(event.relatedTarget)) return; // still within the same term
    setTooltip(null);
  }

  function handleClick(event: ReactMouseEvent<HTMLDivElement>) {
    const element = findGlossaryTermElement(event.target);
    if (!element) return;
    // Tap-to-toggle for mobile, where hover events never fire.
    setTooltip((current) => (current?.anchor === element ? null : { anchor: element, term: element.dataset.term ?? "", explanation: element.dataset.explanation ?? "" }));
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-medium text-muted-foreground">In short</h2>
        <p className="text-base font-medium">{data.in_short}</p>
      </div>

      {unmatchedFlags.length > 0 && (
        <div className="flex flex-col gap-2 rounded-lg border border-amber-400 bg-amber-50 p-3 dark:border-amber-700 dark:bg-amber-950">
          <h2 className="text-sm font-medium text-amber-900 dark:text-amber-200">Flagged for review</h2>
          <div className="flex flex-wrap gap-2">
            {unmatchedFlags.map((flag, index) => (
              <span
                key={index}
                className="inline-flex items-center rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900 dark:bg-amber-900 dark:text-amber-100"
              >
                ⚠ {flag}
              </span>
            ))}
          </div>
        </div>
      )}

      <div
        onMouseOver={handleMouseOver}
        onMouseOut={handleMouseOut}
        onClick={handleClick}
        className="rounded-lg border border-border bg-background p-4 text-sm leading-relaxed [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:mb-1 [&_p]:mb-2 [&_strong]:font-semibold [&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(annotatedText, data.glossary) }}
      />

      <Tooltip.Root open={tooltip !== null} onOpenChange={(open) => !open && setTooltip(null)}>
        <Tooltip.Portal>
          <Tooltip.Positioner anchor={tooltip?.anchor ?? null} side="top" sideOffset={6}>
            <Tooltip.Popup className="max-w-64 rounded-lg border border-border bg-background p-2 text-xs shadow-md">
              <p className="font-medium">{tooltip?.term}</p>
              <p className="text-muted-foreground">{tooltip?.explanation}</p>
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>

      {data.glossary.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">Key terms explained</h2>
          <dl className="flex flex-col gap-2 text-sm">
            {data.glossary.map((entry) => (
              <div key={entry.term}>
                <dt className="font-medium">{entry.term}</dt>
                <dd className="text-muted-foreground">{entry.plain_explanation}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {data.key_risks.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">Risk table</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-1 pr-2 font-medium">Issue</th>
                <th className="py-1 pr-2 font-medium">Rating</th>
                <th className="py-1 font-medium">Exposure (HKD)</th>
              </tr>
            </thead>
            <tbody>
              {data.key_risks.map((risk, index) => (
                <tr key={index} className="border-b border-border/50">
                  <td className="py-1 pr-2">{risk.issue}</td>
                  <td className="py-1 pr-2 capitalize">{risk.rating}</td>
                  <td className="py-1">{risk.exposure_hkd}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.procedure_timeline.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">Procedural timeline</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-1 pr-2 font-medium">Step</th>
                <th className="py-1 pr-2 font-medium">Expected duration</th>
                <th className="py-1 font-medium">Estimated cost (HKD)</th>
              </tr>
            </thead>
            <tbody>
              {data.procedure_timeline.map((step, index) => (
                <tr key={index} className="border-b border-border/50">
                  <td className="py-1 pr-2">{step.step}</td>
                  <td className="py-1 pr-2">{step.expected_duration}</td>
                  <td className="py-1">{step.estimated_cost_hkd}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs italic text-muted-foreground">{data.disclaimer}</p>
    </div>
  );
}

const ACCEPTED_FILE_EXTENSIONS = [".docx", ".pdf", ".txt"];

export default function Home() {
  const [sourceText, setSourceText] = useState("");
  const [selectedPersonas, setSelectedPersonas] = useState<Persona[]>(["general_public"]);
  const [results, setResults] = useState<PersonaResult[] | null>(null);
  const [activeTab, setActiveTab] = useState<Persona | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [ocrUsed, setOcrUsed] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  function togglePersona(persona: Persona) {
    setSelectedPersonas((current) =>
      current.includes(persona) ? current.filter((entry) => entry !== persona) : [...current, persona]
    );
  }

  async function handleFileUpload(file: File) {
    setUploading(true);
    setError(null);
    setOcrUsed(false);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/parse", { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Could not read this file");
      }
      setSourceText(data.text as string);
      setOcrUsed(Boolean(data.ocrUsed));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read this file");
    } finally {
      setUploading(false);
    }
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file later
    if (file) void handleFileUpload(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDraggingFile(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void handleFileUpload(file);
  }

  async function handleSimplify() {
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const response = await fetch("/api/transform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sourceText, personas: selectedPersonas, language: "en" }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Something went wrong");
      }
      const personaResults = data.results as PersonaResult[];
      setResults(personaResults);
      setActiveTab(personaResults[0]?.persona ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const activeResult = results?.find((result) => result.persona === activeTab) ?? null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-8">
      <h1 className="text-xl font-semibold">Legal Language Simplifier</h1>

      <div className="flex flex-col gap-3">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={handleDrop}
          className={`flex flex-col gap-2 rounded-lg border border-dashed p-3 transition-colors ${
            isDraggingFile ? "border-foreground bg-muted/40" : "border-border"
          }`}
        >
          <textarea
            className="min-h-40 w-full rounded-lg border border-border bg-background p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            placeholder="Paste the source text you want simplified, or drag a .docx/.pdf/.txt file here..."
            value={sourceText}
            onChange={(event) => {
              setSourceText(event.target.value);
              setOcrUsed(false);
            }}
          />
          <div className="flex items-center gap-3">
            <label className="text-sm text-muted-foreground">
              <input
                type="file"
                accept={ACCEPTED_FILE_EXTENSIONS.join(",")}
                onChange={handleFileInputChange}
                className="text-sm"
              />
            </label>
            {uploading && <span className="text-sm text-muted-foreground">Reading file…</span>}
          </div>
        </div>

        {ocrUsed && (
          <p className="rounded-md border border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
            This document was OCR&apos;d — please check for extraction errors.
          </p>
        )}

        <div className="flex flex-wrap gap-4">
          {PERSONA_OPTIONS.map((persona) => (
            <label key={persona} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selectedPersonas.includes(persona)}
                onChange={() => togglePersona(persona)}
              />
              {PERSONA_LABELS[persona]}
            </label>
          ))}
        </div>

        <div>
          <Button
            onClick={handleSimplify}
            disabled={loading || uploading || sourceText.trim().length === 0 || selectedPersonas.length === 0}
          >
            {loading ? "Simplifying..." : "Simplify"}
          </Button>
        </div>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Generating simplified version…</p>}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {results && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">Original</h2>
            <div className="whitespace-pre-wrap rounded-lg border border-border bg-muted/30 p-4 text-sm">
              {sourceText}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex gap-2 border-b border-border">
              {results.map((result) => (
                <button
                  key={result.persona}
                  type="button"
                  onClick={() => setActiveTab(result.persona)}
                  className={`px-3 py-2 text-sm font-medium ${
                    activeTab === result.persona
                      ? "border-b-2 border-foreground text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {PERSONA_LABELS[result.persona]}
                  {!result.success && " ⚠"}
                </button>
              ))}
            </div>

            {activeResult && activeResult.success && activeResult.data && (
              <PersonaOutput data={activeResult.data} />
            )}

            {activeResult && !activeResult.success && (
              <p className="text-sm text-destructive">{activeResult.error}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

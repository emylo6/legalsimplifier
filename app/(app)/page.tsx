"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PersonaOutputPanel } from "@/components/PersonaOutput";
import { SAMPLE_DOCUMENT } from "@/lib/sampleDocument";
import type { Language, Persona } from "@/lib/personas";
import type { PersonaResult } from "@/app/api/transform/route";

const PERSONA_LABELS: Record<Persona, string> = {
  general_public: "General Public",
  business_executive: "Business Executive",
  disputes_client: "Disputes Client",
};

// One-line intent per persona, pulled from lib/personas/*.ts audience/tone descriptions.
const PERSONA_DESCRIPTIONS: Record<Persona, string> = {
  general_public: "Everyday plain language and analogies, for someone reading a notice or contract addressed to them.",
  business_executive: "Commercial risk, deadlines, and exposure at a glance, for a non-legal decision-maker.",
  disputes_client: "Where things stand and what happens next, for a client in an active dispute or litigation.",
};

const PERSONA_OPTIONS = Object.keys(PERSONA_LABELS) as Persona[];

const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  "zh-Hant": "Traditional Chinese",
  bilingual: "Bilingual (English + Traditional Chinese)",
};

const LANGUAGE_OPTIONS = Object.keys(LANGUAGE_LABELS) as Language[];

const ACCEPTED_FILE_EXTENSIONS = [".docx", ".pdf", ".txt"];

// Matches the /api/parse limit (app/api/parse/route.ts MAX_FILE_SIZE_BYTES) - shown here so
// the user knows the ceiling before they upload, not just after a rejection.
const MAX_FILE_SIZE_LABEL = "PDF, DOCX, TXT — max 10 MB";

const SOURCE_TEXT_STORAGE_KEY = "legalsimplifier:sourceText";

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}

// ponytail: local presentational helper, not a shared component - only this page has steps.
function StepHeading({ step, title, children }: { step: number; title: string; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
      >
        {step}
      </span>
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </div>
  );
}

export default function Home() {
  const [sourceText, setSourceText] = useState("");
  const [selectedPersonas, setSelectedPersonas] = useState<Persona[]>(["general_public"]);
  const [language, setLanguage] = useState<Language>("en");
  const [results, setResults] = useState<PersonaResult[] | null>(null);
  const [activeTab, setActiveTab] = useState<Persona | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [ocrUsed, setOcrUsed] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Draft persistence: restore on mount, save on every change. No clear needed per spec.
  useEffect(() => {
    const saved = localStorage.getItem(SOURCE_TEXT_STORAGE_KEY);
    if (saved) setSourceText(saved);
  }, []);

  useEffect(() => {
    localStorage.setItem(SOURCE_TEXT_STORAGE_KEY, sourceText);
  }, [sourceText]);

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
      setFileName(file.name);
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

  function fillSampleDocument() {
    setSourceText(SAMPLE_DOCUMENT);
    setFileName(null);
    setOcrUsed(false);
    setError(null);
  }

  async function handleSimplify() {
    setLoading(true);
    setError(null);
    setResults(null);
    const controller = new AbortController();
    abortControllerRef.current = controller;
    try {
      const response = await fetch("/api/transform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sourceText, personas: selectedPersonas, language }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Something went wrong");
      }
      const personaResults = data.results as PersonaResult[];
      setResults(personaResults);
      setActiveTab(personaResults[0]?.persona ?? null);
    } catch (err) {
      // ponytail: AbortError means the user hit Cancel - a silent no-op, not a reportable error.
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }

  function handleCancelSimplify() {
    abortControllerRef.current?.abort();
  }

  const activeResult = results?.find((result) => result.persona === activeTab) ?? null;
  const statusMessage = uploading ? "Extracting text…" : loading ? "Simplifying…" : null;
  const disabledReason =
    sourceText.trim().length === 0
      ? "Paste or upload a document first"
      : selectedPersonas.length === 0
        ? "Select at least one audience"
        : null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 p-6 sm:p-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
          Legal Language Simplifier
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Paste or upload a legal document and get a plain-language explanation for the audience you choose.
        </p>
      </div>

      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-3">
          <StepHeading step={1} title="Add your document">
            <Button variant="outline" size="sm" onClick={fillSampleDocument} className="ml-auto">
              Try a sample document
            </Button>
          </StepHeading>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={handleDrop}
            className={`flex flex-col gap-4 rounded-xl border p-4 transition-colors ${
              isDraggingFile ? "border-primary bg-accent" : "border-border bg-card"
            }`}
          >
            <div className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-border px-4 py-6 text-center">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="size-9 text-primary"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 16V4m0 0 4 4m-4-4-4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
                />
              </svg>
              <p className="text-sm font-medium">
                Drag a file here or{" "}
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer rounded-sm font-semibold text-primary underline underline-offset-2 focus-within:ring-3 focus-within:ring-ring/50"
                >
                  browse
                </label>
                <input
                  id="file-upload"
                  type="file"
                  accept={ACCEPTED_FILE_EXTENSIONS.join(",")}
                  onChange={handleFileInputChange}
                  className="sr-only"
                />
              </p>
              <p className="text-xs text-muted-foreground">{MAX_FILE_SIZE_LABEL}</p>
              {fileName && (
                <p className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                  {fileName} — {countWords(sourceText)} words
                </p>
              )}
            </div>

            <textarea
              className="min-h-44 w-full rounded-lg border border-border bg-background p-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
              placeholder="…or paste the source text you want simplified here."
              value={sourceText}
              onChange={(event) => {
                setSourceText(event.target.value);
                setOcrUsed(false);
              }}
            />

            <span className="text-xs text-muted-foreground">
              {countWords(sourceText)} words · {sourceText.length} characters
            </span>
          </div>

          {ocrUsed && (
            <p className="rounded-lg border border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
              This document was OCR&apos;d — please check for extraction errors.
            </p>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <StepHeading step={2} title="Choose your reader" />

          <fieldset className="flex flex-col gap-3">
            <legend className="sr-only">Who is this explanation for?</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {PERSONA_OPTIONS.map((persona) => (
                <label
                  key={persona}
                  className="flex cursor-pointer flex-col gap-1.5 rounded-xl border border-border bg-card p-4 text-sm transition-colors hover:border-primary/50 has-[:checked]:border-primary has-[:checked]:bg-accent has-[:checked]:text-accent-foreground has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={selectedPersonas.includes(persona)}
                      onChange={() => togglePersona(persona)}
                    />
                    {PERSONA_LABELS[persona]}
                  </span>
                  <span className="text-xs text-muted-foreground">{PERSONA_DESCRIPTIONS[persona]}</span>
                </label>
              ))}
            </div>

            <label htmlFor="language-select" className="flex items-center gap-2 text-sm font-medium">
              Language
              <select
                id="language-select"
                className="rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                value={language}
                onChange={(event) => setLanguage(event.target.value as Language)}
              >
                {LANGUAGE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {LANGUAGE_LABELS[option]}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
        </section>

        <section className="flex flex-col gap-3">
          <StepHeading step={3} title="Simplify" />

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                className="h-11 px-6 text-base"
                onClick={handleSimplify}
                disabled={loading || uploading || sourceText.trim().length === 0 || selectedPersonas.length === 0}
              >
                {loading ? "Simplifying..." : "Simplify"}
              </Button>
              {disabledReason && !loading && !uploading && (
                <p className="text-sm text-muted-foreground">{disabledReason}</p>
              )}
            </div>

            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="mt-px size-4 shrink-0"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3 5 6v5.5c0 4.2 2.9 8.1 7 9.5 4.1-1.4 7-5.3 7-9.5V6l-7-3Z"
                />
                <path strokeLinecap="round" strokeLinejoin="round" d="m9.5 12 1.8 1.8 3.5-3.6" />
              </svg>
              <span className="max-w-2xl">
                Your document is processed for this request and saved to your review history — it is not used to
                train AI models. Output is a plain-language explanation, not legal advice.
              </span>
            </p>
          </div>
        </section>
      </div>

      <div aria-live="polite" className="flex flex-col gap-2">
        {statusMessage && (
          <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-3 text-sm font-medium">
              <span>{statusMessage}</span>
              {loading && (
                <Button variant="outline" size="sm" onClick={handleCancelSimplify} className="ml-auto">
                  Cancel
                </Button>
              )}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div className="h-full w-1/3 animate-pulse rounded-full bg-primary" />
            </div>
          </div>
        )}
        {error && (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>

      {results && (
        <div className="flex flex-col gap-4">
          <Link href="/review" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
            Saved to your review history →
          </Link>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Original</h2>
              <div className="whitespace-pre-wrap rounded-xl border border-border bg-muted/30 p-4 text-sm">
                {sourceText}
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Simplified</h2>
              <div className="flex gap-1 border-b border-border">
                {results.map((result) => (
                  <button
                    key={result.persona}
                    type="button"
                    onClick={() => setActiveTab(result.persona)}
                    className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                      activeTab === result.persona
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {PERSONA_LABELS[result.persona]}
                    {!result.success && (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        className="size-4 text-destructive"
                        aria-label="failed"
                        role="img"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 4.5 2.5 20h19L12 4.5Zm0 5.5v5m0 3h.01"
                        />
                      </svg>
                    )}
                  </button>
                ))}
              </div>

              {activeResult && activeResult.success && activeResult.data && (
                <div className="rounded-xl border border-border bg-card p-4">
                  <PersonaOutputPanel data={activeResult.data} />
                </div>
              )}

              {activeResult && !activeResult.success && (
                <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {activeResult.error}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

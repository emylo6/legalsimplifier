"use client";

import { useState, type ChangeEvent, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { PersonaOutputPanel } from "@/components/PersonaOutput";
import type { Language, Persona } from "@/lib/personas";
import type { PersonaResult } from "@/app/api/transform/route";

const PERSONA_LABELS: Record<Persona, string> = {
  general_public: "General Public",
  business_executive: "Business Executive",
  disputes_client: "Disputes Client",
};

const PERSONA_OPTIONS = Object.keys(PERSONA_LABELS) as Persona[];

const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  "zh-Hant": "Traditional Chinese",
  bilingual: "Bilingual (English + Traditional Chinese)",
};

const LANGUAGE_OPTIONS = Object.keys(LANGUAGE_LABELS) as Language[];

const ACCEPTED_FILE_EXTENSIONS = [".docx", ".pdf", ".txt"];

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
        body: JSON.stringify({ text: sourceText, personas: selectedPersonas, language }),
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

        <label className="flex items-center gap-2 text-sm">
          Language
          <select
            className="rounded-md border border-border bg-background px-2 py-1 text-sm"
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
              <PersonaOutputPanel data={activeResult.data} />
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

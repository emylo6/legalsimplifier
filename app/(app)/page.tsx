"use client";

import { useState } from "react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { Button } from "@/components/ui/button";
import type { StructuredOutput } from "@/lib/llm/schema";

export default function Home() {
  const [sourceText, setSourceText] = useState("");
  const [result, setResult] = useState<StructuredOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSimplify() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch("/api/transform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sourceText, persona: "general_public", language: "en" }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Something went wrong");
      }
      setResult(data as StructuredOutput);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const simplifiedHtml = result
    ? DOMPurify.sanitize(marked.parse(result.simplified_text, { async: false }) as string)
    : "";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-8">
      <h1 className="text-xl font-semibold">Legal Language Simplifier</h1>

      <div className="flex flex-col gap-3">
        <textarea
          className="min-h-40 w-full rounded-lg border border-border bg-background p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          placeholder="Paste the source text you want simplified..."
          value={sourceText}
          onChange={(event) => setSourceText(event.target.value)}
        />
        <div>
          <Button onClick={handleSimplify} disabled={loading || sourceText.trim().length === 0}>
            {loading ? "Simplifying..." : "Simplify"}
          </Button>
        </div>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Generating simplified version…</p>}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {result && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">Original</h2>
            <div className="whitespace-pre-wrap rounded-lg border border-border bg-muted/30 p-4 text-sm">
              {sourceText}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <h2 className="text-sm font-medium text-muted-foreground">In short</h2>
              <p className="text-base font-medium">{result.in_short}</p>
            </div>

            <div
              className="rounded-lg border border-border bg-background p-4 text-sm leading-relaxed [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:mb-1 [&_p]:mb-2 [&_strong]:font-semibold [&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5"
              dangerouslySetInnerHTML={{ __html: simplifiedHtml }}
            />

            {result.glossary.length > 0 && (
              <div className="flex flex-col gap-2">
                <h2 className="text-sm font-medium text-muted-foreground">Key terms explained</h2>
                <dl className="flex flex-col gap-2 text-sm">
                  {result.glossary.map((entry) => (
                    <div key={entry.term}>
                      <dt className="font-medium">{entry.term}</dt>
                      <dd className="text-muted-foreground">{entry.plain_explanation}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <p className="text-xs italic text-muted-foreground">{result.disclaimer}</p>
          </div>
        </div>
      )}
    </div>
  );
}

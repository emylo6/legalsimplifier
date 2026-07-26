"use client";

import { useEffect, useState, type MouseEvent as ReactMouseEvent } from "react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { Tooltip } from "@base-ui/react/tooltip";
import { wrapGlossaryTerms } from "@/lib/glossary/highlightTerms";
import { annotateConfidenceFlags } from "@/lib/llm/confidenceFlags";
import { selectZhHantView, type GlossaryEntry, type StructuredOutput } from "@/lib/llm/schema";

function renderMarkdown(text: string, glossary: GlossaryEntry[]): string {
  return DOMPurify.sanitize(marked.parse(wrapGlossaryTerms(text, glossary), { async: false }) as string);
}

function findGlossaryTermElement(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>("[data-term]") : null;
}

// Shared between the persona-comparison view (app/(app)/page.tsx) and the review
// screen (app/(app)/review/[generationId]/page.tsx) - both render the same
// structured output with inline confidence flags and glossary tooltips.
export function PersonaOutput({ data }: { data: StructuredOutput }) {
  const [tooltip, setTooltip] = useState<{ anchor: HTMLElement; term: string; explanation: string } | null>(null);
  // BR-9/§13: confidence flags must be visible next to the text they concern, not buried.
  // Flags citing a clause/paragraph reference get an inline badge there; anything that can't
  // be located inline still surfaces, in the panel below, rather than being dropped.
  const { annotatedText, unmatchedFlags } = annotateConfidenceFlags(data.simplified_text, data.confidence_flags);

  // DOMPurify needs a real DOM to sanitize, which isn't available during server-side
  // rendering (this component now also renders on the review screen, where Next.js
  // SSRs real data on first paint, not just after a client-side fetch). Render nothing
  // server-side and fill in the sanitized HTML once mounted in the browser, rather than
  // ever putting unsanitized HTML into the SSR output.
  const [renderedHtml, setRenderedHtml] = useState("");
  useEffect(() => {
    setRenderedHtml(renderMarkdown(annotatedText, data.glossary));
  }, [annotatedText, data.glossary]);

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
        className="rounded-lg border border-border bg-background p-4 text-base leading-relaxed [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:mb-1 [&_p]:mb-2 [&_strong]:font-semibold [&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: renderedHtml }}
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
        <details className="flex flex-col gap-2">
          <summary className="cursor-pointer text-sm font-medium text-muted-foreground marker:text-muted-foreground">
            Key terms explained
          </summary>
          <dl className="flex flex-col gap-2 text-sm">
            {data.glossary.map((entry) => (
              <div key={entry.term}>
                <dt className="font-medium">{entry.term}</dt>
                <dd className="text-muted-foreground">{entry.plain_explanation}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      {data.key_risks.length > 0 && (
        <details className="flex flex-col gap-2">
          <summary className="cursor-pointer text-sm font-medium text-muted-foreground marker:text-muted-foreground">
            Risk table
          </summary>
          <div className="overflow-x-auto">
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
        </details>
      )}

      {data.procedure_timeline.length > 0 && (
        <details className="flex flex-col gap-2">
          <summary className="cursor-pointer text-sm font-medium text-muted-foreground marker:text-muted-foreground">
            Procedural timeline
          </summary>
          <div className="overflow-x-auto">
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
        </details>
      )}

      <p className="text-xs italic text-muted-foreground">{data.disclaimer}</p>
    </div>
  );
}

// Task 4.1: bilingual generations carry English (top-level fields) and Traditional Chinese
// (zh_hant) from the same model call - shown side by side rather than as separate tabs, so a
// reviewer can compare them directly. Falls back to the plain single-column view otherwise.
export function PersonaOutputPanel({ data }: { data: StructuredOutput }) {
  const zhHantView = selectZhHantView(data);
  if (!zhHantView) return <PersonaOutput data={data} />;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">English</h3>
        <PersonaOutput data={data} />
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">繁體中文</h3>
        <PersonaOutput data={zhHantView} />
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { ReviewAction, ReviewStatus } from "@/lib/review/status";

interface ReviewActionsProps {
  generationId: string;
  status: ReviewStatus;
  initialText: string;
}

// Task 3.4: reviewer decision + optional text correction, submitted together so a
// solicitor can fix the draft and approve it in one action.
export function ReviewActions({ generationId, status, initialText }: ReviewActionsProps) {
  const router = useRouter();
  const [text, setText] = useState(initialText);
  const [pendingAction, setPendingAction] = useState<ReviewAction | null>(null);
  const [error, setError] = useState<string | null>(null);

  const locked = status === "approved";

  async function submit(action: ReviewAction) {
    setPendingAction(action);
    setError(null);
    try {
      const response = await fetch(`/api/review/${generationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        // Only send editedText when the reviewer actually changed it, so an
        // untouched draft doesn't get duplicated into Review.editedText (BR-9:
        // that field records what was *changed*, not a copy of every approval).
        body: JSON.stringify({ action, ...(text !== initialText ? { editedText: text } : {}) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Something went wrong");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPendingAction(null);
    }
  }

  if (locked) {
    return (
      <p className="rounded-lg border border-emerald-500/30 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 dark:border-emerald-700/50 dark:bg-emerald-950 dark:text-emerald-200">
        Approved and locked — no further changes accepted.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Correct before approving (optional)
        </h2>
        <textarea
          className="min-h-40 w-full rounded-lg border border-border bg-background p-3 text-sm leading-relaxed outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => submit("approve")} disabled={pendingAction !== null}>
          {pendingAction === "approve" ? "Approving…" : "Approve"}
        </Button>
        <Button variant="outline" onClick={() => submit("request_changes")} disabled={pendingAction !== null}>
          {pendingAction === "request_changes" ? "Requesting…" : "Request changes"}
        </Button>
        <Button variant="destructive" onClick={() => submit("reject")} disabled={pendingAction !== null}>
          {pendingAction === "reject" ? "Rejecting…" : "Reject"}
        </Button>
      </div>
    </div>
  );
}

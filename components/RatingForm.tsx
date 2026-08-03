"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { RATING_MAX, RATING_MIN } from "@/lib/review/rating";

interface RatingFormProps {
  generationId: string;
  initialRating: number | null;
  initialComment: string | null;
}

const RATING_VALUES = Array.from({ length: RATING_MAX - RATING_MIN + 1 }, (_, index) => RATING_MIN + index);

// Task 4.3 / BR-23: quality rating a reviewer leaves on an already-approved generation,
// feeding the low-rated-generations dashboard so glossary/prompt gaps surface over time.
export function RatingForm({ generationId, initialRating, initialComment }: RatingFormProps) {
  const router = useRouter();
  const [rating, setRating] = useState<number | null>(initialRating);
  const [comment, setComment] = useState(initialComment ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (rating === null) {
      setError("Pick a rating from 1 to 5 first");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/rating/${generationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Something went wrong");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Rate this output</h2>
      <div className="flex gap-2">
        {RATING_VALUES.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setRating(value)}
            aria-pressed={rating === value}
            className={`h-9 w-9 rounded-lg border text-sm font-medium transition-colors ${
              rating === value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background hover:bg-muted"
            }`}
          >
            {value}
          </button>
        ))}
      </div>
      <textarea
        className="min-h-20 w-full rounded-lg border border-border bg-background p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        placeholder="Optional comment - what was wrong, what glossary term was missing, etc."
        value={comment}
        onChange={(event) => setComment(event.target.value)}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div>
        <Button onClick={submit} disabled={submitting}>
          {submitting ? "Saving…" : initialRating !== null ? "Update rating" : "Submit rating"}
        </Button>
      </div>
    </div>
  );
}

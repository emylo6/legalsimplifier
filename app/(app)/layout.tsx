import Link from "next/link";

// Minimal nav so the review queue (Task 3.4) is reachable from the main UI.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <nav className="flex gap-4 border-b border-border px-8 py-3 text-sm">
        <Link href="/" className="font-medium hover:underline">
          Simplify
        </Link>
        <Link href="/review" className="text-muted-foreground hover:underline">
          Review queue
        </Link>
      </nav>
      {children}
    </div>
  );
}

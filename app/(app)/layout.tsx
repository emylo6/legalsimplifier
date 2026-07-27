import Link from "next/link";
import { auth } from "@/auth";
import { SignOutButton } from "@/components/SignOutButton";

// Minimal nav so the review queue (Task 3.4) is reachable from the main UI.
// Middleware already blocks unauthenticated requests, so `session` here is
// only used to show who's signed in - not as the auth check itself.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <div className="flex flex-1 flex-col">
      <nav className="flex items-center gap-4 border-b border-border px-8 py-3 text-sm">
        <Link href="/" className="font-medium hover:underline">
          Simplify
        </Link>
        <Link href="/review" className="text-muted-foreground hover:underline">
          Review queue
        </Link>
        <Link href="/dashboard" className="text-muted-foreground hover:underline">
          Dashboard
        </Link>
        <span className="ml-auto flex items-center gap-4 text-muted-foreground">
          {session?.user?.email}
          <SignOutButton />
        </span>
      </nav>
      {children}
    </div>
  );
}

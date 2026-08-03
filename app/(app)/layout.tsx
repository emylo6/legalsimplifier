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
      <header className="bg-primary text-primary-foreground">
        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 px-8 py-3 text-sm">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 4v16" />
              <path d="M7 20h10" />
              <path d="M4 8h16" />
              <path d="M4 8l-2 5a3 3 0 0 0 6 0Z" />
              <path d="M20 8l2 5a3 3 0 0 1-6 0Z" />
            </svg>
            Legal Simplifier
          </Link>
          <span className="flex items-center gap-5 text-primary-foreground/80">
            <Link href="/" className="hover:text-primary-foreground hover:underline">
              Simplify
            </Link>
            <Link href="/review" className="hover:text-primary-foreground hover:underline">
              Review queue
            </Link>
            <Link href="/dashboard" className="hover:text-primary-foreground hover:underline">
              Dashboard
            </Link>
          </span>
          {/* SignOutButton hardcodes text-muted-foreground, which is illegible on navy;
              override it here rather than editing the shared component. */}
          <span className="ml-auto flex items-center gap-4 text-primary-foreground/80 [&_button]:text-primary-foreground/80 [&_button:hover]:text-primary-foreground">
            {session?.user?.email}
            <SignOutButton />
          </span>
        </nav>
      </header>
      {children}
    </div>
  );
}

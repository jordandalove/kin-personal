import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { KinLogo } from "@/components/kin-logo";

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-foreground/10 bg-surface/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            aria-label="Back to Kin"
            className="flex items-center gap-2 transition-transform active:scale-95"
          >
            <KinLogo variant="icon" size={28} />
            <span className="font-display text-xl font-medium tracking-tight text-foreground">
              Kin
            </span>
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-foreground/70 transition hover:bg-hover/60 hover:text-foreground"
          >
            <ArrowLeft size={14} aria-hidden />
            Back to app
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
        <article className="legal-prose">{children}</article>
      </main>

      <footer className="border-t border-foreground/10 px-4 py-6 text-center text-xs text-foreground/40">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <Link href="/privacy" className="hover:text-foreground/70">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-foreground/70">
            Terms
          </Link>
          <span>© {new Date().getFullYear()} Kin</span>
        </div>
      </footer>
    </div>
  );
}

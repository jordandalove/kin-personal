import Link from "next/link";
import { KinLogo } from "@/components/kin-logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-8 flex flex-col items-center gap-2">
        <KinLogo variant="icon" size={56} />
        <h1 className="font-display text-3xl font-medium tracking-tight text-foreground">
          Kin
        </h1>
        <p className="font-display text-sm italic text-foreground/60">
          Money, made for your people.
        </p>
      </div>
      <div className="w-full max-w-sm">{children}</div>
      <footer className="mt-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-foreground/40">
        <Link href="/privacy" className="hover:text-foreground/70">
          Privacy
        </Link>
        <Link href="/terms" className="hover:text-foreground/70">
          Terms
        </Link>
        <span>© {new Date().getFullYear()} Kin</span>
      </footer>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/", label: "Policies" },
  { href: "/verify", label: "Verify a Record" },
];

export function NavBar() {
  const pathname = usePathname();

  return (
    <header className="border-b border-ink-800/80 bg-ink-950/80 backdrop-blur-sm">
      <nav className="mx-auto flex max-w-5xl items-center gap-8 px-6 py-4">
        <Link href="/" className="font-mono text-sm font-semibold tracking-tight text-white">
          Warrant
        </Link>
        <div className="flex gap-6">
          {LINKS.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "text-sm font-medium transition-colors",
                  active ? "text-signal-400" : "text-slate-400 hover:text-slate-200",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}

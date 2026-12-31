"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { getAuth, signOut } from "firebase/auth";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/watch", label: "Watch" },
  { href: "/memories", label: "Memories" },
];

export function Navbar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const onHome = pathname === "/";
  const onMemories = pathname?.startsWith("/memories");

  // Text-only navigation, as in the mockups: no pill over the design.
  // White over the home photos; diary ink on Memories; theme ink elsewhere.
  const tone = onHome
    ? "text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.6)]"
    : onMemories
      ? "text-[#3a2f28] dark:text-[#e8e4f5]"
      : "text-ink dark:text-white";

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className={cn("flex items-start justify-between px-6 pt-5 md:px-12 md:pt-7", tone)}>
        <Link
          href="/"
          className={cn(
            "uppercase",
            onHome
              ? "font-poster text-lg font-semibold tracking-[0.14em] md:text-xl"
              : "font-display text-[15px] italic normal-case tracking-tight"
          )}
        >
          {onHome ? "Two Story" : "two story"}
        </Link>

        <nav className="flex items-center gap-5 md:gap-7">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "font-display text-base transition-opacity hover:opacity-70 md:text-lg",
                pathname === link.href && "underline underline-offset-4"
              )}
            >
              {link.label}
            </Link>
          ))}
          <button
            aria-label="Toggle theme"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="grid h-7 w-7 place-items-center transition-opacity hover:opacity-70"
          >
            <Sun className="hidden h-4 w-4 dark:block" />
            <Moon className="block h-4 w-4 dark:hidden" />
          </button>
          <button
            onClick={() => signOut(getAuth())}
            className="font-display text-sm italic opacity-60 transition-opacity hover:opacity-100"
          >
            Sign out
          </button>
        </nav>
      </div>
    </header>
  );
}

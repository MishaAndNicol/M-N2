"use client";

import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();
  // Home is a clean full screen and Memories is the diary spread:
  // no footer under either, as in the mockups.
  if (pathname === "/" || pathname?.startsWith("/memories") || pathname?.startsWith("/watch")) return null;

  return (
    <footer className="border-t border-[var(--season-divider)]">
      <div className="container-page flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center">
        <div>
          <p className="font-display italic">two story</p>
          <p className="mt-1 text-sm text-mist">Made by us, for us.</p>
          <p className="mt-0.5 text-xs italic text-mist/70">Duae urbes. Unum filum.</p>
        </div>
      </div>
    </footer>
  );
}

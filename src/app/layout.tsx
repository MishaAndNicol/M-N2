import type { Metadata } from "next";
import { Playfair_Display, Work_Sans, IBM_Plex_Mono, Caveat, Oswald } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { Navbar } from "@/components/layout/navbar"; import { WatchAuthGate } from "@/components/sections/watch-auth-gate";
import { Footer } from "@/components/layout/footer";
import { ReloadToHome } from "@/components/layout/reload-to-home";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
});

// Work Sans instead of Inter - same neutrality where it needs to disappear
// (body copy), but warmer, more humanist letterforms than Inter's very
// standard, very "default UI" shapes.
const workSans = Work_Sans({
  subsets: ["latin"],
  variable: "--font-work-sans",
});

const caveat = Caveat({ subsets: ["latin"], variable: "--font-hand", weight: ["400", "600", "700"] });
const oswald = Oswald({ subsets: ["latin"], variable: "--font-poster", weight: ["400", "600", "700"] });
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Every story starts somewhere.",
  description: "The story of two people, two countries, and everything in between.",
  robots: { index: false, follow: false },  metadataBase: new URL("https://example.com"),
  openGraph: {
    title: "Every story starts somewhere.",
    description: "The story of two people, two countries, and everything in between.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${playfair.variable} ${workSans.variable} ${mono.variable} ${caveat.variable} ${oswald.variable}`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <ReloadToHome />
          <WatchAuthGate><Navbar />
          <main>{children}</main>
          <Footer /></WatchAuthGate>
        </ThemeProvider>
      </body>
    </html>
  );
}

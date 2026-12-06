import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./globals.css";
import "./story-themes.css";

export const metadata: Metadata = {
  title: "LinkedIn Wrapped 2026",
  description: "The people you met, the ideas you shared, and the moments that shaped your year on LinkedIn.",
  icons: { icon: "/mark.svg" },
};
export const viewport: Viewport = { themeColor: "#f2e8d8", colorScheme: "light" };

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

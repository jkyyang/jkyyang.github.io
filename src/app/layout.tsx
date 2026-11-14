import type { Metadata } from "next";
import { Barlow } from "next/font/google";
import "./globals.css";
import { aboutMe } from "@/data/aboutme";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const description = aboutMe.slogan.map((clause) => clause.map(({ text }) => text).join("")).join(" ");

export const metadata: Metadata = {
  metadataBase: new URL("https://jkyyang.github.io"),
  title: aboutMe.fullName,
  description,
  openGraph: {
    title: aboutMe.fullName,
    description,
    images: ["/images/turnerbox.webp"],
  },
};

/** A new visit opens on the résumé, below the game. Nothing is painted until `OPEN` in modules.tsx has moved there. */
const HIDE = `if(performance.getEntriesByType("navigation")[0]?.type==="navigate")document.documentElement.classList.add("opening")`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HIDE }} />
      </head>
      <body className={`${barlow.variable} bg-white font-sans text-[17px] leading-relaxed text-ink antialiased`}>
        {children}
      </body>
    </html>
  );
}

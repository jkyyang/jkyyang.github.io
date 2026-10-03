import type { Metadata } from "next";
import { Barlow } from "next/font/google";
import "./globals.css";
import { aboutMe } from "@/data/aboutme";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://jkyyang.github.io"),
  title: aboutMe.fullName,
  description: aboutMe.intro,
  openGraph: {
    title: aboutMe.fullName,
    description: aboutMe.intro,
    images: ["/images/turnerbox.webp"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="scroll-smooth motion-reduce:scroll-auto">
      <body className={`${barlow.variable} bg-white font-sans text-[17px] leading-relaxed text-ink antialiased`}>
        {children}
      </body>
    </html>
  );
}

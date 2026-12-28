import type { Metadata } from "next";
import { Barlow, Jersey_10 } from "next/font/google";
import "./globals.css";
import "./game.css";
import { aboutMe } from "@/data/aboutme";
import { NIGHT } from "@/lib/night";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

/** For all words in the game. src/app/game.css gives it only sizes at which its pixels are whole. */
const pixel = Jersey_10({ variable: "--font-pixel", subsets: ["latin"], weight: "400" });

const description = aboutMe.slogan.join(" ");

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

/**
 * For some minutes after a deploy GitHub Pages can answer 404 for the new scripts, and a kept page can ask for scripts that are gone. If a
 * script fails, this waits until the newest page and all its scripts are there, and loads the page again, once a minute at most.
 */
const MEND = `{const recent=()=>{try{return Date.now()-sessionStorage.getItem("again")<60000}catch{return true}};
let waiting=false;
addEventListener("error",({target})=>{
if(waiting||target.tagName!=="SCRIPT"||!target.src.includes("/_next/")||recent())return;
waiting=true;
const get=async url=>{const answer=await fetch(url,{cache:"reload"});if(!answer.ok)throw 0;return answer.text()};
const retry=async left=>{try{const page=await get(location.pathname);await Promise.all([...new Set(page.match(/\\/_next\\/static\\/[^"\\\\]+\\.js/g))].map(get));sessionStorage.setItem("again",Date.now());location.reload()}catch{if(left)setTimeout(retry,4000,left-1)}};
retry(60)},true)}`;

/** A page loaded at the game, as after a refresh, shows it from the first paint, without the résumé's opening before it. The game was once at "/". */
const FIRST = `if(location.hash==="#game")if(location.pathname==="/")location.replace("/full#game");else if(location.pathname==="/full")document.documentElement.setAttribute("data-first","")`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: NIGHT }} />
        <script dangerouslySetInnerHTML={{ __html: FIRST }} />
        <script dangerouslySetInnerHTML={{ __html: MEND }} />
      </head>
      <body className={`${barlow.variable} ${pixel.variable} bg-paper font-sans text-[17px] leading-relaxed text-ink antialiased`}>
        {children}
      </body>
    </html>
  );
}

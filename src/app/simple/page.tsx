import type { Metadata } from "next";
import { Simple } from "@/components/simple/simple";
import { aboutMe } from "@/data/aboutme";

/** The same résumé without trains, planes and the game. Search engines are sent to the full page. */
export const metadata: Metadata = { title: aboutMe.fullName, alternates: { canonical: "/" } };

export default function Page() {
  return <Simple />;
}

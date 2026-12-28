import type { Metadata } from "next";
import { Game } from "@/components/game";
import { Modules } from "@/components/modules";
import { Resume } from "@/components/resume";
import { aboutMe } from "@/data/aboutme";

/** The same résumé with trains, planes and the game. Search engines are sent to the simple page. */
export const metadata: Metadata = { title: aboutMe.fullName, alternates: { canonical: "/" } };

export default function Page() {
  return (
    <Modules game={<Game />}>
      <Resume />
    </Modules>
  );
}

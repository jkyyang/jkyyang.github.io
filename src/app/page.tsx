import { Game } from "@/components/game";
import { Modules } from "@/components/modules";
import { Resume } from "@/components/resume";

export default function Home() {
  return (
    <Modules game={<Game />}>
      <Resume />
    </Modules>
  );
}

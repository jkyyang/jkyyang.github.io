import { service } from "@/data/aboutme";
import { ROUND } from "./game";

export interface Row {
  name: string;
  city: string | null;
  country: string | null;
  score: number;
}

/** The id of this browser's timed score. The key without a number held one from before rounds had an end. */
const ID = "transport-game-player-2";
const NAME = "transport-game-name";
export const NAME_LENGTH = 20;

const read = (key: string) => {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is blocked. The next visit starts a new row.
  }
};

export const lastName = () => read(NAME);
export const keepName = (name: string) => write(NAME, name);

async function ask(method: "GET" | "POST", query = "", body?: object) {
  const response = await fetch(`${service}/api/scores${query}`, {
    method,
    signal: AbortSignal.timeout(8000),
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const answer = await response.json();
  if (!response.ok) throw new Error(answer.error);
  return answer;
}

export const topScores = (): Promise<Row[]> => ask("GET", `?round=${ROUND}`);

/** For this visit, also when storage is blocked. */
let own = "";

/** Only called when the visitor presses the button. The id is a secret that lets this browser update its own row. */
export async function addScore(name: string, score: number): Promise<Row> {
  // Kept before the request: if the answer is lost, the next try updates the same row.
  own ||= read(ID) || crypto.randomUUID();
  write(ID, own);
  const row = await ask("POST", "", { id: own, name, score, round: ROUND });
  keepName(row.name);
  return row;
}

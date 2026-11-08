import { service } from "@/data/aboutme";

export interface Row {
  name: string;
  city: string | null;
  country: string | null;
  score: number;
}

const ID = "transport-game-player";
const NAME = "transport-game-name";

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
    // Storage is blocked. The next score will be a new row.
  }
};

export const lastName = () => read(NAME);

async function ask(method: "GET" | "POST", body?: object) {
  const response = await fetch(`${service}/api/scores`, {
    method,
    signal: AbortSignal.timeout(8000),
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const answer = await response.json();
  if (!response.ok) throw new Error(answer.error);
  return answer;
}

export const topScores = (): Promise<Row[]> => ask("GET");

/** Only called when the visitor presses the button. The id is a secret that lets this browser update its own row. */
export async function addScore(name: string, score: number): Promise<Row> {
  const id = read(ID) || crypto.randomUUID();
  const row = await ask("POST", { id, name, score: Math.min(1_000_000, Math.max(0, Math.round(score))) });
  write(ID, id);
  write(NAME, row.name);
  return row;
}

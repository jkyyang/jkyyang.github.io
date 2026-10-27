import type { Order, Service } from "./game";

/** What a refresh keeps, in this browser only. */
export interface Save {
  balance: number;
  delivered: number;
  stamps: string[];
  waiting: Order[];
  /** Vehicles on the way, with the hours each has been going. */
  services: Service[];
  turns: { train: number; plane: number };
  /** Orders so far. */
  count: number;
}

/** Change the number when the shape of a save changes. Old saves are then ignored. */
const KEY = "transport-game-1";

export function loadGame(): Save | null {
  try {
    const save: Save | null = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const whole =
      save &&
      [save.balance, save.delivered, save.count, save.turns?.train, save.turns?.plane].every(Number.isFinite) &&
      [save.stamps, save.waiting, save.services].every(Array.isArray);
    return whole ? save : null;
  } catch {
    return null; // Storage is blocked, or the save is damaged. Start afresh.
  }
}

export function saveGame(save: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage is blocked or full. The game still works, it just starts afresh next time.
  }
}

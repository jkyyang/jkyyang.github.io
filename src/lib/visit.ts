/** This opening of the page, as Jack's service knows it. The name is the one given in the game. */
export const visit = { id: "", name: "" };

/** Adds the visitor's nickname to the record. src/components/visit.tsx hears it and sends it. */
export function nameVisit(name: string) {
  visit.name = name;
  window.dispatchEvent(new Event("visit"));
}

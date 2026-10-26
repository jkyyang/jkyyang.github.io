/**
 * The vehicles a visitor can run. Drawings: public/art/vehicles/<id>.svg, from scripts/draw_vehicles.py.
 * `body` and `nose` colour the small one on the map (for a plane: body and tail). `line` is its route.
 */
export const vehicles = [
  { id: "via", name: "VIA Rail", kind: "train", body: "#8b939e", nose: "#ffc72c", line: "#343b46" },
  { id: "go", name: "GO Transit", kind: "train", body: "#6cb33f", nose: "#ffffff", line: "#00693e" },
  { id: "ttc", name: "TTC streetcar", kind: "train", body: "#ffffff", nose: "#d5202a", line: "#d5202a" },
  { id: "northlander", name: "Northlander", kind: "train", body: "#17243f", nose: "#f5a623", line: "#e8871e" },
  { id: "rocky", name: "Rocky Mountaineer", kind: "train", body: "#a9c6e6", nose: "#14295c", line: "#14295c" },
  { id: "amtrak", name: "Amtrak", kind: "train", body: "#cfd5dd", nose: "#14467c", line: "#1a5fa8" },
  { id: "acela", name: "Acela", kind: "train", body: "#2c6d8f", nose: "#ffffff", line: "#c8202f" },
  { id: "brightline", name: "Brightline", kind: "train", body: "#ffffff", nose: "#ffe100", line: "#ff6d3a" },
  { id: "aircanada", name: "Air Canada", kind: "plane", body: "#ffffff", nose: "#1c1c1e", line: "#ffffff" },
  { id: "westjet", name: "WestJet", kind: "plane", body: "#ffffff", nose: "#00a3a1", line: "#ffffff" },
  { id: "porter", name: "Porter", kind: "plane", body: "#ffffff", nose: "#0c2340", line: "#ffffff" },
  { id: "united", name: "United", kind: "plane", body: "#ffffff", nose: "#0033a0", line: "#ffffff" },
  { id: "delta", name: "Delta", kind: "plane", body: "#ffffff", nose: "#c8102e", line: "#ffffff" },
  { id: "american", name: "American", kind: "plane", body: "#d3d8de", nose: "#0b4f9e", line: "#ffffff" },
  { id: "alaska", name: "Alaska", kind: "plane", body: "#ffffff", nose: "#01426a", line: "#ffffff" },
  { id: "southwest", name: "Southwest", kind: "plane", body: "#304cb2", nose: "#e4002b", line: "#ffffff" },
  { id: "ana", name: "ANA", kind: "plane", body: "#ffffff", nose: "#13448f", line: "#ffffff" },
  { id: "jal", name: "JAL", kind: "plane", body: "#ffffff", nose: "#cc0000", line: "#ffffff" },
  { id: "singapore", name: "Singapore", kind: "plane", body: "#ffffff", nose: "#1b2a5c", line: "#ffffff" },
  { id: "cathay", name: "Cathay Pacific", kind: "plane", body: "#f2f4f4", nose: "#006564", line: "#ffffff" },
  { id: "korean", name: "Korean Air", kind: "plane", body: "#9fd0ea", nose: "#00508f", line: "#ffffff" },
  { id: "chinaairlines", name: "China Airlines", kind: "plane", body: "#ffffff", nose: "#b56a9c", line: "#ffffff" },
  { id: "eva", name: "EVA Air", kind: "plane", body: "#ffffff", nose: "#00693f", line: "#ffffff" },
  { id: "starlux", name: "STARLUX", kind: "plane", body: "#ffffff", nose: "#3b3230", line: "#ffffff" },
  { id: "airchina", name: "Air China", kind: "plane", body: "#ffffff", nose: "#d7000f", line: "#ffffff" },
  { id: "sichuan", name: "Sichuan Airlines", kind: "plane", body: "#ffffff", nose: "#c8161d", line: "#ffffff" },
] as const;

export type Vehicle = (typeof vehicles)[number];

export const vehicleById = (id: string): Vehicle => vehicles.find((v) => v.id === id) ?? vehicles[0];

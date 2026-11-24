/**
 * The vehicles a visitor can run. Drawings: public/art/vehicles/<id>.svg, from scripts/draw_vehicles.py.
 * `body` and `nose` colour the small one on the map (for a plane: body and tail). `line` is its route.
 * `speed` is an average in km/h: real or close to it for planes, scaled up for trains. `perKm` is a made-up cost in dollars.
 */
export const vehicles = [
  { id: "via", name: "VIA Rail", kind: "train", role: "passenger", speed: 125, perKm: 0.095, body: "#8b939e", nose: "#ffc72c", line: "#343b46" },
  { id: "go", name: "GO Transit", kind: "train", role: "passenger", speed: 59, perKm: 0.04, body: "#6cb33f", nose: "#ffffff", line: "#00693e" },
  { id: "ttc", name: "TTC streetcar", kind: "train", role: "passenger", speed: 45, perKm: 0.03, body: "#ffffff", nose: "#d5202a", line: "#d5202a" },
  { id: "northlander", name: "Northlander", kind: "train", role: "passenger", speed: 70, perKm: 0.06, body: "#17243f", nose: "#f5a623", line: "#e8871e" },
  { id: "rocky", name: "Rocky Mountaineer", kind: "train", role: "passenger", speed: 63, perKm: 0.05, body: "#a9c6e6", nose: "#14295c", line: "#14295c" },
  { id: "amtrak", name: "Amtrak", kind: "train", role: "passenger", speed: 96, perKm: 0.075, body: "#cfd5dd", nose: "#14467c", line: "#1a5fa8" },
  { id: "acela", name: "Acela", kind: "train", role: "passenger", speed: 138, perKm: 0.135, body: "#2c6d8f", nose: "#ffffff", line: "#c8202f" },
  { id: "brightline", name: "Brightline", kind: "train", role: "passenger", speed: 132, perKm: 0.115, body: "#ffffff", nose: "#ffe100", line: "#ff6d3a" },
  { id: "aircanada", name: "Air Canada", kind: "plane", role: "passenger", speed: 844, perKm: 0.21, body: "#ffffff", nose: "#1c1c1e", line: "#ffffff" },
  { id: "westjet", name: "WestJet", kind: "plane", role: "passenger", speed: 835, perKm: 0.18, body: "#ffffff", nose: "#00a3a1", line: "#ffffff" },
  { id: "porter", name: "Porter", kind: "plane", role: "passenger", speed: 824, perKm: 0.15, body: "#ffffff", nose: "#0c2340", line: "#ffffff" },
  { id: "united", name: "United", kind: "plane", role: "passenger", speed: 841, perKm: 0.2, body: "#ffffff", nose: "#0033a0", line: "#ffffff" },
  { id: "delta", name: "Delta", kind: "plane", role: "passenger", speed: 828, perKm: 0.16, body: "#ffffff", nose: "#c8102e", line: "#ffffff" },
  { id: "american", name: "American", kind: "plane", role: "passenger", speed: 838, perKm: 0.19, body: "#d3d8de", nose: "#0b4f9e", line: "#ffffff" },
  { id: "alaska", name: "Alaska", kind: "plane", role: "passenger", speed: 853, perKm: 0.22, body: "#ffffff", nose: "#01426a", line: "#ffffff" },
  { id: "southwest", name: "Southwest", kind: "plane", role: "passenger", speed: 832, perKm: 0.17, body: "#304cb2", nose: "#e4002b", line: "#ffffff" },
  { id: "ana", name: "ANA", kind: "plane", role: "passenger", speed: 907, perKm: 0.31, body: "#ffffff", nose: "#13448f", line: "#ffffff" },
  { id: "jal", name: "JAL", kind: "plane", role: "passenger", speed: 905, perKm: 0.3, body: "#ffffff", nose: "#cc0000", line: "#ffffff" },
  { id: "singapore", name: "Singapore", kind: "plane", role: "passenger", speed: 909, perKm: 0.32, body: "#ffffff", nose: "#1b2a5c", line: "#ffffff" },
  { id: "cathay", name: "Cathay Pacific", kind: "plane", role: "passenger", speed: 903, perKm: 0.29, body: "#f2f4f4", nose: "#006564", line: "#ffffff" },
  { id: "korean", name: "Korean Air", kind: "plane", role: "passenger", speed: 897, perKm: 0.26, body: "#9fd0ea", nose: "#00508f", line: "#ffffff" },
  { id: "chinaairlines", name: "China Airlines", kind: "plane", role: "passenger", speed: 895, perKm: 0.25, body: "#ffffff", nose: "#b56a9c", line: "#ffffff" },
  { id: "eva", name: "EVA Air", kind: "plane", role: "passenger", speed: 899, perKm: 0.27, body: "#ffffff", nose: "#00693f", line: "#ffffff" },
  { id: "starlux", name: "STARLUX", kind: "plane", role: "passenger", speed: 901, perKm: 0.28, body: "#ffffff", nose: "#3b3230", line: "#ffffff" },
  { id: "airchina", name: "Air China", kind: "plane", role: "passenger", speed: 893, perKm: 0.24, body: "#ffffff", nose: "#d7000f", line: "#ffffff" },
  { id: "sichuan", name: "Sichuan Airlines", kind: "plane", role: "passenger", speed: 891, perKm: 0.23, body: "#ffffff", nose: "#c8161d", line: "#ffffff" },
  { id: "cn", name: "CN", kind: "train", role: "freight", speed: 68, perKm: 0.05, body: "#20242b", nose: "#d5281e", line: "#d5281e" },
  { id: "cpkc", name: "CPKC", kind: "train", role: "freight", speed: 63, perKm: 0.04, body: "#20242b", nose: "#c1121f", line: "#c1121f" },
  { id: "bnsf", name: "BNSF", kind: "train", role: "freight", speed: 75, perKm: 0.08, body: "#20242b", nose: "#f26a21", line: "#f26a21" },
  { id: "up", name: "Union Pacific", kind: "train", role: "freight", speed: 72, perKm: 0.065, body: "#8d949c", nose: "#ffd200", line: "#6d5a00" },
  { id: "fedex", name: "FedEx", kind: "plane", role: "freight", speed: 890, perKm: 0.28, body: "#ffffff", nose: "#4d148c", line: "#ffffff" },
  { id: "ups", name: "UPS", kind: "plane", role: "freight", speed: 861, perKm: 0.23, body: "#ffffff", nose: "#4a2511", line: "#ffffff" },
  { id: "cargojet", name: "Cargojet", kind: "plane", role: "freight", speed: 848, perKm: 0.18, body: "#ffffff", nose: "#1b1b1f", line: "#ffffff" },
  { id: "jet-white", name: "Gulfstream G650", kind: "plane", role: "private", speed: 901, perKm: 0.75, body: "#ffffff", nose: "#17243f", line: "#ffffff" },
  { id: "jet-navy", name: "Gulfstream G550", kind: "plane", role: "private", speed: 850, perKm: 0.55, body: "#1c2c52", nose: "#c9d0da", line: "#ffffff" },
] as const;

export type Vehicle = (typeof vehicles)[number];

export const vehicleById = (id: string): Vehicle => vehicles.find((v) => v.id === id) ?? vehicles[0];

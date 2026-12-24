/**
 * The vehicles a visitor can run. Drawings: public/art/vehicles/<id>.svg, from scripts/draw_vehicles.py.
 * `speed` is an average in km/h: real or close to it for planes, scaled up for trains. `perKm` is a made-up cost in dollars.
 */
export const vehicles = [
  { id: "via", name: "VIA Rail", kind: "train", role: "passenger", speed: 125, perKm: 0.095 },
  { id: "go", name: "GO Transit", kind: "train", role: "passenger", speed: 59, perKm: 0.04 },
  { id: "ttc", name: "TTC streetcar", kind: "train", role: "passenger", speed: 45, perKm: 0.03 },
  { id: "northlander", name: "Northlander", kind: "train", role: "passenger", speed: 70, perKm: 0.06 },
  { id: "rocky", name: "Rocky Mountaineer", kind: "train", role: "passenger", speed: 63, perKm: 0.05 },
  { id: "amtrak", name: "Amtrak", kind: "train", role: "passenger", speed: 96, perKm: 0.075 },
  { id: "acela", name: "Acela", kind: "train", role: "passenger", speed: 138, perKm: 0.135 },
  { id: "brightline", name: "Brightline", kind: "train", role: "passenger", speed: 132, perKm: 0.115 },
  { id: "aircanada", name: "Air Canada", kind: "plane", role: "passenger", speed: 844, perKm: 0.42 },
  { id: "westjet", name: "WestJet", kind: "plane", role: "passenger", speed: 835, perKm: 0.36 },
  { id: "porter", name: "Porter", kind: "plane", role: "passenger", speed: 824, perKm: 0.3 },
  { id: "united", name: "United", kind: "plane", role: "passenger", speed: 841, perKm: 0.4 },
  { id: "delta", name: "Delta", kind: "plane", role: "passenger", speed: 828, perKm: 0.32 },
  { id: "american", name: "American", kind: "plane", role: "passenger", speed: 838, perKm: 0.38 },
  { id: "alaska", name: "Alaska", kind: "plane", role: "passenger", speed: 853, perKm: 0.44 },
  { id: "southwest", name: "Southwest", kind: "plane", role: "passenger", speed: 832, perKm: 0.34 },
  { id: "ana", name: "ANA", kind: "plane", role: "passenger", speed: 907, perKm: 0.62 },
  { id: "jal", name: "JAL", kind: "plane", role: "passenger", speed: 905, perKm: 0.6 },
  { id: "singapore", name: "Singapore", kind: "plane", role: "passenger", speed: 909, perKm: 0.64 },
  { id: "cathay", name: "Cathay Pacific", kind: "plane", role: "passenger", speed: 903, perKm: 0.58 },
  { id: "korean", name: "Korean Air", kind: "plane", role: "passenger", speed: 897, perKm: 0.52 },
  { id: "chinaairlines", name: "China Airlines", kind: "plane", role: "passenger", speed: 895, perKm: 0.5 },
  { id: "eva", name: "EVA Air", kind: "plane", role: "passenger", speed: 899, perKm: 0.54 },
  { id: "starlux", name: "STARLUX", kind: "plane", role: "passenger", speed: 901, perKm: 0.56 },
  { id: "airchina", name: "Air China", kind: "plane", role: "passenger", speed: 893, perKm: 0.48 },
  { id: "sichuan", name: "Sichuan Airlines", kind: "plane", role: "passenger", speed: 891, perKm: 0.46 },
  { id: "cn", name: "CN", kind: "train", role: "freight", speed: 68, perKm: 0.05 },
  { id: "cpkc", name: "CPKC", kind: "train", role: "freight", speed: 63, perKm: 0.04 },
  { id: "bnsf", name: "BNSF", kind: "train", role: "freight", speed: 75, perKm: 0.08 },
  { id: "up", name: "Union Pacific", kind: "train", role: "freight", speed: 72, perKm: 0.065 },
  { id: "fedex", name: "FedEx", kind: "plane", role: "freight", speed: 890, perKm: 0.56 },
  { id: "ups", name: "UPS", kind: "plane", role: "freight", speed: 861, perKm: 0.46 },
  { id: "cargojet", name: "Cargojet", kind: "plane", role: "freight", speed: 848, perKm: 0.36 },
  { id: "jet-white", name: "Gulfstream G650", kind: "plane", role: "private", speed: 901, perKm: 0.75 },
  { id: "jet-navy", name: "Gulfstream G550", kind: "plane", role: "private", speed: 850, perKm: 0.55 },
] as const;

export type Vehicle = (typeof vehicles)[number];


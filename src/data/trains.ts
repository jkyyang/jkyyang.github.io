/** The trains a visitor can put on the track. Drawings: public/art/trains/<id>.svg, from scripts/draw_trains.py. */
export const trains = [
  { id: "via", name: "VIA Rail", body: "#8b939e", nose: "#ffc72c" },
  { id: "go", name: "GO Transit", body: "#6cb33f", nose: "#ffffff" },
  { id: "ttc", name: "TTC streetcar", body: "#ffffff", nose: "#d5202a" },
  { id: "northlander", name: "Northlander", body: "#17243f", nose: "#f5a623" },
  { id: "rocky", name: "Rocky Mountaineer", body: "#a9c6e6", nose: "#14295c" },
  { id: "amtrak", name: "Amtrak", body: "#cfd5dd", nose: "#14467c" },
  { id: "acela", name: "Acela", body: "#2c6d8f", nose: "#ffffff" },
  { id: "brightline", name: "Brightline", body: "#ffffff", nose: "#ffe100" },
];

export type Train = (typeof trains)[number];

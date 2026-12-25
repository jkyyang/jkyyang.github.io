import type { Vehicle } from "./vehicles";

type Train = Extract<Vehicle, { kind: "train" }>["id"];
type Plane = Exclude<Extract<Vehicle, { kind: "plane" }>, { role: "private" }>["id"];

/**
 * What comes to a city on the first screen, by the file name of its skyline: the first of each on the first visit, the next on the next. In
 * Canada and the US the railway really runs there, and every airline flies to its city. No railway of the fleet runs in Asia, so the trains
 * of the five cities there are guests.
 */
export const rides: Record<string, { trains: Train[]; planes: Plane[] }> = {
  toronto: { trains: ["cpkc", "ttc", "via", "northlander"], planes: ["porter", "delta", "aircanada"] },
  mississauga: { trains: ["go", "cn"], planes: ["westjet", "fedex", "korean"] },
  hamilton: { trains: ["cn", "go"], planes: ["cargojet", "ups", "porter"] },
  chicago: { trains: ["amtrak", "bnsf", "up"], planes: ["united", "southwest", "american"] },
  vancouver: { trains: ["rocky", "via", "cpkc"], planes: ["aircanada", "alaska", "chinaairlines"] },
  hongkong: { trains: ["via", "acela"], planes: ["cathay", "starlux", "eva"] },
  shanghai: { trains: ["brightline", "bnsf"], planes: ["airchina", "jal", "ana"] },
  chongqing: { trains: ["bnsf", "cn"], planes: ["sichuan", "airchina"] },
  chengdu: { trains: ["acela", "brightline"], planes: ["singapore", "sichuan"] },
  lanzhou: { trains: ["up", "rocky"], planes: ["airchina", "sichuan"] },
};

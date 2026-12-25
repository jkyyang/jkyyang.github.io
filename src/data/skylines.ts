/** Written by scripts/draw_skylines.py: change the drawings, not this file. All numbers are in units of a drawing, 1600 by 480, from its top left. */

/** Left, top, width, height. */
type Box = [number, number, number, number];

/** Something that lives in a city: /art/skylines/live/<file>.svg, and <file>-night.svg. */
export type Living = {
  file: string;
  /** Where it rests. */
  box: Box;
  /** It is seen only inside this box. */
  window?: Box;
  /** It lies behind the picture of the city. The others lie over it, in their order. */
  behind?: true;
  /** One round. Without it the thing stands, in front of the one before it. */
  seconds?: number;
  /** Where it is during a round: the share of the time, units right and units down from its resting place. Without it the thing turns once against the clock. */
  path?: [number, number, number][];
  /** How it goes from one point of the path to the next. */
  ease?: string;
};

export type Skyline = {
  name: string;
  /** /art/skylines/<file>.svg is the whole picture, with what lives there at rest. Also -night, and -dark, -w1, -w2 and -mark, which together are the still night. */
  file: string;
  /** The picture to lay `living` over, and -night: the whole one where nothing of it shows at rest. */
  still: string;
  /** The middle of its best part. */
  middle: number;
  living: Living[];
};

/** In the order of the visit. */
export const skylines: Skyline[] = [
  { name: "Toronto", file: "toronto", still: "toronto", middle: 740, living: [
      { file: "toronto", box: [594, 181.3, 7, 9], window: [594, 191.3, 7, 192.7], seconds: 22, ease: "ease-in-out", path: [[0, 0, 0], [0.04, 0, 0], [0.36, 0, 193.7], [0.46, 0, 193.7], [0.78, 0, 0], [1, 0, 0]] },
    ] },
  { name: "Mississauga", file: "mississauga", still: "mississauga", middle: 955, living: [
      { file: "mississauga", box: [615, 95, 46, 18], window: [615, 95, 985, 18], behind: true, seconds: 40, ease: "linear", path: [[0, 0, 0], [0.6, 985, 0], [1, 985, 0]] },
    ] },
  { name: "Hamilton", file: "hamilton", still: "hamilton", middle: 980, living: [] },
  { name: "Chicago", file: "chicago", still: "chicago-still", middle: 1050, living: [
      { file: "chicago", box: [1286, 304, 80, 80], behind: true, seconds: 60 },
    ] },
  { name: "Vancouver", file: "vancouver", still: "vancouver-still", middle: 950, living: [
      { file: "vancouver", box: [1124, 313, 97, 17], window: [1122, 313, 100, 17], seconds: 20, ease: "ease-in-out", path: [[0, 0, 0], [0.12, 0, 0], [0.42, 147.0, 0], [0.42, -148.5, 0], [0.5, -148.5, 0], [0.8, 0, 0], [1, 0, 0]] },
      { file: "vancouver-2", box: [1216, 313, 6, 17] },
    ] },
  { name: "Hong Kong", file: "hongkong", still: "hongkong", middle: 805, living: [] },
  { name: "Shanghai", file: "shanghai", still: "shanghai", middle: 800, living: [] },
  { name: "Chongqing", file: "chongqing", still: "chongqing-still", middle: 1040, living: [
      { file: "chongqing", box: [1170, 286, 109, 14], window: [1110, 286, 256, 14], seconds: 24, ease: "ease-in-out", path: [[0, 0, 0], [0.12, 0, 0], [0.42, 294.0, 0], [0.42, -253.5, 0], [0.5, -253.5, 0], [0.8, 0, 0], [1, 0, 0]] },
    ] },
  { name: "Chengdu", file: "chengdu", still: "chengdu-still", middle: 1030, living: [
      { file: "chengdu", box: [848, 280, 72, 100], seconds: 9, ease: "ease-in-out", path: [[0, 0, 0], [0.14, 0, 0], [0.3, 0, -9], [0.52, 0, -9], [0.74, 0, 0], [1, 0, 0]] },
      { file: "chengdu-2", box: [856, 298, 56, 32] },
    ] },
  { name: "Lanzhou", file: "lanzhou", still: "lanzhou-still", middle: 875, living: [
      { file: "lanzhou", box: [1121, 297, 114, 114], seconds: 52 },
      { file: "lanzhou-2", box: [1035, 327, 86, 86], seconds: 38 },
    ] },
];

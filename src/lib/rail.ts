/** The graph in public/rail/network.json, written by scripts/build_rail_network.py. */
export interface Network {
  width: number;
  height: number;
  carriers: string[];
  nodes: number;
  /** Moves projected coordinates into drawing units. See src/lib/flight.ts. */
  projection: { x0: number; y0: number; scale: number };
  /** City name to [node, x, y, longitude, latitude]. */
  cities: Record<string, [number, number, number, number, number]>;
  /** [node a, node b, km, railroad bit mask, line as x,y,x,y… in tenths of a drawing unit from a to b]. */
  edges: [number, number, number, number, number[]][];
}

export interface Route {
  km: number;
  carriers: string[];
  path: string;
}

/** A change of railroad is worth this much extra distance to avoid. */
const INTERCHANGE_KM = 250;

/**
 * What one stretch of track costs the planner, in km. The cheapest total wins.
 * `interchange` is true when the train is handed to a different railroad to run on this stretch.
 */
export function stretchCost(km: number, interchange: boolean): number {
  return interchange ? km + INTERCHANGE_KM : km;
}

/** Gives back the cheapest state first. A state may be in it twice; the dearer copy comes out later and is skipped. */
class Heap {
  private items: [cost: number, state: number][] = [];

  push(state: number, cost: number) {
    const { items } = this;
    let i = items.push([cost, state]) - 1;
    for (let up = (i - 1) >> 1; i > 0 && items[up][0] > items[i][0]; i = up, up = (i - 1) >> 1) {
      [items[up], items[i]] = [items[i], items[up]];
    }
  }

  pop(): number | undefined {
    const { items } = this;
    const top = items[0];
    const last = items.pop();
    if (items.length && last) {
      items[0] = last;
      for (let i = 0; ; ) {
        const [l, r] = [2 * i + 1, 2 * i + 2];
        let least = i;
        if (l < items.length && items[l][0] < items[least][0]) least = l;
        if (r < items.length && items[r][0] < items[least][0]) least = r;
        if (least === i) break;
        [items[i], items[least]] = [items[least], items[i]];
        i = least;
      }
    }
    return top?.[1];
  }
}

/** Dijkstra over (junction, railroad) pairs, so that a change of railroad can carry a cost. */
export function findRoute(network: Network, from: string, to: string): Route | null {
  const railroads = network.carriers.length;
  const start = network.cities[from][0];
  const goal = network.cities[to][0];

  const touching: number[][] = Array.from({ length: network.nodes }, () => []);
  network.edges.forEach(([a, b], i) => {
    touching[a].push(i);
    touching[b].push(i);
  });

  const cost = new Float64Array(network.nodes * railroads).fill(Infinity);
  const done = new Uint8Array(cost.length);
  const cameBy = new Map<number, { state: number; edge: number }>();
  const open = new Heap();
  for (let r = 0; r < railroads; r++) {
    cost[start * railroads + r] = 0;
    open.push(start * railroads + r, 0);
  }

  for (let state = open.pop(); state !== undefined; state = open.pop()) {
    if (done[state]) continue;
    done[state] = 1;
    const node = Math.floor(state / railroads);
    if (node === goal) return trace(network, state, cameBy);

    for (const edge of touching[node]) {
      const [a, b, km, mask] = network.edges[edge];
      const other = a === node ? b : a;
      for (let r = 0; r < railroads; r++) {
        if (!(mask & (1 << r))) continue;
        const next = other * railroads + r;
        const total = cost[state] + stretchCost(km, r !== state % railroads);
        if (total < cost[next]) {
          cost[next] = total;
          cameBy.set(next, { state, edge });
          open.push(next, total);
        }
      }
    }
  }
  return null;
}

function trace(
  network: Network,
  goal: number,
  cameBy: Map<number, { state: number; edge: number }>,
): Route {
  const railroads = network.carriers.length;
  const points: string[] = [];
  const carriers: string[] = [];
  let km = 0;
  let state = goal;
  for (let step = cameBy.get(state); step; step = cameBy.get(state)) {
    const [a, , length, , line] = network.edges[step.edge];
    const pairs: string[] = [];
    for (let i = 0; i < line.length; i += 2) pairs.push(`${line[i] / 10} ${line[i + 1] / 10}`);
    // Walking back from the goal: the line must end where this step started.
    if (a === Math.floor(step.state / railroads)) pairs.reverse();
    points.push(...pairs);
    km += length;
    const carrier = network.carriers[state % railroads];
    if (carriers[0] !== carrier) carriers.unshift(carrier);
    state = step.state;
  }
  return { km, carriers, path: points.length ? `M${points.reverse().join("L")}` : "" };
}

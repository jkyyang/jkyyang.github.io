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
  const cameBy = new Map<number, { state: number; edge: number }>();
  const open = new Set<number>();
  for (let r = 0; r < railroads; r++) {
    cost[start * railroads + r] = 0;
    open.add(start * railroads + r);
  }

  while (open.size > 0) {
    let state = -1;
    for (const s of open) if (state < 0 || cost[s] < cost[state]) state = s;
    open.delete(state);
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
          open.add(next);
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

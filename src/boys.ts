import { edges, nodes, rooms } from "./house.ts";

const SPEED = 300; // world px/s
const byId = new Map(nodes.map((n) => [n.id, n]));
const adj = new Map<string, string[]>();
for (const [a, b] of edges) {
  adj.set(a, [...(adj.get(a) ?? []), b]);
  adj.set(b, [...(adj.get(b) ?? []), a]);
}

export type Pose = "run" | "jump" | "crouch";
export type Boy = { from: string; to: string; d: number; pause: number; pose: Pose; face: 1 | -1 };

const dist = (a: string, b: string) =>
  Math.hypot(byId.get(a)!.x - byId.get(b)!.x, byId.get(a)!.y - byId.get(b)!.y);

/** First hop on a shortest path from `a` to `goal` (BFS), or undefined. */
function hopToward(a: string, goal: string): string | undefined {
  const prev = new Map([[a, a]]);
  for (const q = [a]; q.length;) {
    const c = q.shift()!;
    if (c === goal) {
      let h = c;
      while (prev.get(h) !== a) h = prev.get(h)!;
      return h === a ? undefined : h;
    }
    for (const n of adj.get(c) ?? [])
      if (!prev.has(n)) {
        prev.set(n, c);
        q.push(n);
      }
  }
}

export const makeBoy = (at: string): Boy => ({
  from: at,
  to: at,
  d: 0,
  pause: 0,
  pose: "run",
  face: 1,
});

/** Advance one boy by dt seconds. `chase` = node id to bias toward. Mutates and returns s. */
export function step(s: Boy, dt: number, rand: () => number, chase?: string): Boy {
  if (s.pause > 0) {
    s.pause -= dt;
    if (s.pause > 0) return s;
    s.pose = "run";
  }
  let left = dt;
  while (left > 0) {
    const len = dist(s.from, s.to);
    if (s.from === s.to || s.d >= len) {
      // arrived: choose next node along an edge
      const at = s.to;
      const ns = adj.get(at) ?? [];
      if (!ns.length) return s;
      const hop = chase && rand() < 0.6 ? hopToward(at, chase) : undefined;
      const next =
        hop ?? ns.filter((n) => n !== s.from)[Math.floor(rand() * (ns.length - 1 || 1))] ?? ns[0];
      s.from = at;
      s.to = next;
      s.d = 0;
      const dx = byId.get(next)!.x - byId.get(at)!.x;
      if (dx) s.face = dx > 0 ? 1 : -1;
      const r = rand();
      if (r < 0.15) {
        s.pose = r < 0.08 ? "jump" : "crouch";
        s.pause = 0.6 + rand() * 0.8;
        return s;
      }
      continue;
    }
    const go = Math.min(left * SPEED, len - s.d);
    s.d += go;
    left -= go / SPEED;
  }
  return s;
}

export const pos = (s: Boy) => {
  const a = byId.get(s.from)!;
  const b = byId.get(s.to)!;
  const len = dist(s.from, s.to);
  const t = len ? Math.min(s.d / len, 1) : 0;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
};

const state = { david: makeBoy("about-mid"), ethan: makeBoy("family-mid") };
const names = ["david", "ethan"] as const;

/** World positions and rooms for the minimap. */
export function positions() {
  return names.map((name) => {
    const s = state[name];
    return { name, ...pos(s), room: byId.get(s.d * 2 < dist(s.from, s.to) ? s.from : s.to)!.room };
  });
}

const roomOf = (id: string) => byId.get(id)!.room as string;
const nearRooms = (active: string) => {
  const set = new Set([active]);
  for (const [a, b] of edges) {
    if (roomOf(a) === active) set.add(roomOf(b));
    if (roomOf(b) === active) set.add(roomOf(a));
  }
  return set;
};

export function initBoys(world: HTMLElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const els = names.map((name) => {
    const el = document.createElement("div");
    el.className = `boy boy-${name}`;
    el.dataset.boy = name;
    const img = document.createElement("img");
    img.alt = "";
    img.addEventListener("error", () => el.classList.add("noimg"));
    el.append(img);
    world.append(el);
    return { name, el, img };
  });
  const rand = Math.random;
  let near = new Set<string>();
  let raf = 0;
  let last = 0;

  let started = !!document.querySelector(".room[data-active]"); // pose art waits for the first roomchange
  const render = () => {
    for (const { name, el, img } of els) {
      const s = state[name];
      const p = pos(s);
      const room = rooms.find((r) => r.id === roomOf(s.to));
      const t = room ? (p.y - room.rect.y) / room.rect.h : 0.85;
      const f = room
        ? Math.min(Math.max((t * 100 - room.floor.y0) / (room.floor.y1 - room.floor.y0), 0), 1)
        : 0.5;
      el.style.height = `${(room ? 0.65 * room.rect.h * (room.dad.h / 100) : 300) * (0.85 + 0.3 * f)}px`;
      el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%) scaleX(${s.face})`;
      el.style.zIndex = String(Math.round(p.y));
      const pose = reduced
        ? "jump"
        : s.pose === "run"
          ? `run${(Math.floor(performance.now() / 120) % 2) + 1}`
          : s.pose;
      const src = `/game/characters/${name}-${pose}.webp`;
      if (started && !img.src.endsWith(src)) img.src = src;
    }
  };
  const advance = (dt: number) => {
    step(state.david, dt, rand);
    step(state.ethan, dt, rand, state.david.to);
  };
  const isNear = () => names.some((n) => near.has(roomOf(state[n].to)));
  const loop = (now: number) => {
    advance(Math.min((now - last) / 1000, 0.1));
    last = now;
    render();
    raf = isNear() ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (raf || !isNear()) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };

  render();
  if (reduced) return;
  // Cheap logical advance while nothing is on screen; also re-checks proximity.
  setInterval(() => {
    if (raf) return;
    advance(0.5);
    wake();
  }, 500);
  addEventListener("roomchange", (e) => {
    started = true;
    near = nearRooms((e as CustomEvent<{ id: string }>).detail.id);
    wake();
  });
}

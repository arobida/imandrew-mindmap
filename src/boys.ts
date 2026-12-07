import { edges, nodes, rooms } from "./house.ts";
import { loadSheet } from "./sheet.ts";

const SPEED = 300; // world px/s
const BASE_H = 300; // layout height of .boy (style.css); render() scales from it
const STRIDE = 55; // world px per run frame
const FRAME = { run: 0, jump: 2, crouch: 3 } as const; // cells in <name>-sheet.webp
// Squash/stretch played once on entering a pose (transform, separate from scale/translate bob).
const POSE_FX: Record<Pose, Keyframe[]> = {
  run: [{ transform: "scale(0.94,1.08)" }, { transform: "none" }],
  jump: [
    { transform: "none" },
    { transform: "scale(1.14,0.84)", offset: 0.15 },
    { transform: "translateY(-28%) scale(0.9,1.12)", offset: 0.45, easing: "ease-in" },
    { transform: "scale(1.12,0.88)", offset: 0.75 },
    { transform: "none" },
  ],
  crouch: [
    { transform: "none" },
    { transform: "scale(1.1,0.86)", offset: 0.3 },
    { transform: "scale(1.06,0.92)" },
  ],
};
const POSE_MS: Record<Pose, number> = { run: 220, jump: 620, crouch: 500 };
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
    const sheet = document.createElement("span");
    sheet.className = "sheet";
    sheet.style.setProperty("--n", "4");
    el.append(sheet);
    world.append(el);
    return {
      name,
      el,
      sheet,
      loaded: false,
      odo: 0,
      lastX: NaN,
      lastY: NaN,
      pose: "" as Pose | "",
      since: 0,
    };
  });
  const rand = Math.random;
  let near = new Set<string>();
  let raf = 0;
  let last = 0;

  let started = !!document.querySelector(".room[data-active]"); // pose art waits for the first roomchange
  const render = () => {
    for (const b of els) {
      const { name, el, sheet } = b;
      const s = state[name];
      const p = pos(s);
      const room = rooms.find((r) => r.id === roomOf(s.to));
      const t = room ? (p.y - room.rect.y) / room.rect.h : 0.85;
      const f = room
        ? Math.min(Math.max((t * 100 - room.floor.y0) / (room.floor.y1 - room.floor.y0), 0), 1)
        : 0.5;
      // Size via scale (compositor only) instead of per-frame height changes.
      const k =
        ((room ? 0.65 * room.rect.h * (room.dad.h / 100) : 300) * (0.85 + 0.3 * f)) / BASE_H;
      // 2.5D: ride the room's parallax (depth.ts sets --ox/--oy). Floor depth runs ~0.45 at the
      // back wall to ~0.86 at the front edge, so a floor point at f shifts by (depth - 0.5).
      const el3d = room && document.getElementById(room.id);
      const z = -0.05 + 0.41 * f;
      const dx = el3d?.hasAttribute("data-depth")
        ? parseFloat(el3d.style.getPropertyValue("--ox")) * z || 0
        : 0;
      const dy = el3d?.hasAttribute("data-depth")
        ? parseFloat(el3d.style.getPropertyValue("--oy")) * z || 0
        : 0;
      el.style.transform = `translate(${p.x + dx}px,${p.y + dy}px) translate(-50%,-100%) scale(${k * s.face},${k})`;
      el.style.zIndex = String(Math.round(p.y));
      // Odometer drives the run cycle so feet don't slide at any speed.
      const moved = Number.isNaN(b.lastX) ? 0 : Math.hypot(p.x - b.lastX, p.y - b.lastY);
      b.lastX = p.x;
      b.lastY = p.y;
      if (s.pose === "run") b.odo += moved;
      if (s.pose !== b.pose && !reduced) {
        if (b.pose)
          sheet.animate(POSE_FX[s.pose], {
            duration: POSE_MS[s.pose],
            easing: "ease-out",
            fill: "forwards",
          });
        b.pose = s.pose;
        b.since = performance.now();
      }
      const phase = b.odo / STRIDE;
      // Jumps open on the crouch cell as anticipation.
      const windup = s.pose === "jump" && performance.now() - b.since < 0.15 * POSE_MS.jump;
      const frame = reduced
        ? 2
        : s.pose === "run"
          ? Math.floor(phase) % 2
          : windup
            ? 3
            : FRAME[s.pose];
      const lift = s.pose === "run" && !reduced ? Math.abs(Math.sin(phase * Math.PI)) : 1;
      sheet.style.setProperty("--f", String(frame));
      // Run bob: up mid-stride, slight squash on each footfall.
      sheet.style.translate = `0 ${-lift * 0.04 * BASE_H * (s.pose === "run" ? 1 : 0)}px`;
      sheet.style.scale =
        s.pose === "run" && !reduced ? `${1 + 0.04 * (1 - lift)} ${1 - 0.05 * (1 - lift)}` : "";
      if (started && !b.loaded) {
        b.loaded = true;
        loadSheet(sheet, `/game/characters/${name}-sheet.webp`, () => el.classList.add("noimg"));
      }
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

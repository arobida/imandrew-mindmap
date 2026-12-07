import { edges, nodes, rooms } from "./house.ts";

const SPEED = 300; // world px/s
const byId = new Map(nodes.map((n) => [n.id, n]));
const adj = new Map<string, string[]>();
for (const [a, b] of edges) {
  (adj.get(a) ?? adj.set(a, []).get(a)!).push(b);
  (adj.get(b) ?? adj.set(b, []).get(b)!).push(a);
}

/** BFS shortest path between two floor nodes (small graph — fine each call). */
export function route(from: string, to: string): string[] {
  if (from === to) return [from];
  const prev = new Map([[from, ""]]);
  const q = [from];
  for (let i = 0; i < q.length; i++) {
    for (const n of adj.get(q[i]) ?? []) {
      if (prev.has(n)) continue;
      prev.set(n, q[i]);
      if (n === to) {
        const path = [n];
        while (path[0] !== from) path.unshift(prev.get(path[0])!);
        return path;
      }
      q.push(n);
    }
  }
  return [from];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Walker = {
  el: HTMLImageElement;
  roomEl: HTMLElement;
  node: string;
  path: string[];
  t: number; // progress along current segment
  moving: boolean;
  pose: string;
};

const walkers = new Map<string, Walker>();
let raf = 0;
let last = 0;

function setPose(w: Walker, pose: string, flip: boolean) {
  if (w.pose !== pose) {
    w.pose = pose;
    w.el.src = pose;
  }
  w.el.classList.toggle("flip", flip);
}

function place(w: Walker) {
  const node = byId.get(w.node)!;
  w.el.style.left = `${node.x}%`;
  w.el.style.top = `${node.y}%`;
}

function step(w: Walker, dt: number) {
  if (w.path.length < 2) {
    if (w.moving) {
      w.moving = false;
      setPose(w, rooms.find((r) => r.id === w.roomEl.dataset.room)?.dad.pose ?? w.pose, false);
      w.roomEl.dispatchEvent(
        new CustomEvent("walkdone", { bubbles: true, detail: { who: w.el.dataset.who } }),
      );
    }
    return;
  }
  const a = byId.get(w.path[0])!;
  const b = byId.get(w.path[1])!;
  const roomW = w.roomEl.clientWidth || 1;
  const dx = ((b.x - a.x) / 100) * roomW;
  const dy = ((b.y - a.y) / 100) * roomW;
  const len = Math.hypot(dx, dy) || 1;
  w.t += (SPEED * dt) / len;
  setPose(w, "/game/characters/dad-walk.webp", b.x < a.x);
  if (w.t >= 1) {
    w.t = 0;
    w.path.shift();
    w.node = w.path[0];
  } else {
    w.el.style.left = `${lerp(a.x, b.x, w.t)}%`;
    w.el.style.top = `${lerp(a.y, b.y, w.t)}%`;
  }
}

function tick(now: number) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  for (const w of walkers.values()) step(w, dt);
  raf = requestAnimationFrame(tick);
}

/** One dad walks from his current node to `dest`, then emits walkdone. */
export function walkTo(roomEl: HTMLElement, dest: string) {
  const w = walkers.get(roomEl.dataset.room!);
  if (!w) return;
  w.path = route(w.path[0] ?? w.node, dest).slice();
  if (w.path.length < 2) return step(w, 0);
  w.t = 0;
  w.moving = true;
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
}

/** Where dad is (node id) in a room — used by the minimap. */
export function dadAt(roomId: string): string | undefined {
  return walkers.get(roomId)?.path[0] ?? walkers.get(roomId)?.node;
}

/** Mount dad + kids in every room; click a hotspot node to walk there. */
export function initBoys(world: HTMLElement, onArrive: (roomId: string, node: string) => void) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const room of rooms) {
    const roomEl = world.querySelector<HTMLElement>(`[data-room="${room.id}"]`);
    const floor = roomEl?.querySelector<HTMLElement>(".floor");
    if (!roomEl || !floor) continue;
    const el = document.createElement("img");
    el.className = "dad";
    el.dataset.who = "dad";
    el.src = room.dad.pose;
    el.alt = "Andrew";
    floor.append(el);
    const w: Walker = {
      el,
      roomEl,
      node: room.dad.node,
      path: [room.dad.node],
      t: 0,
      moving: false,
      pose: room.dad.pose,
    };
    walkers.set(room.id, w);
    place(w);
    roomEl.addEventListener("walkdone", () => onArrive(room.id, w.node));
    roomEl.addEventListener("goto", (e) => {
      const node = (e as CustomEvent<string>).detail;
      if (reduced) {
        w.node = node;
        w.path = [node];
        place(w);
        onArrive(room.id, node);
      } else walkTo(roomEl, node);
    });
  }
}

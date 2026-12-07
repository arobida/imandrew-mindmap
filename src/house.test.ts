import { expect, test } from "vite-plus/test";
import { RECTS, edges, nodes, rooms } from "./house.ts";

type R = { x: number; y: number; w: number; h: number };
const ov = (a: R, b: R) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
// Neighbours across a wall: gap of at most 120px on both axes.
const touch = (a: R, b: R) => {
  const gx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
  const gy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
  return gx <= 120 && gy <= 120; // diagonal ok: the staircase links family to the landing
};
const rects = Object.entries(RECTS);
const byId = new Map(nodes.map((n) => [n.id, n]));

test("rooms do not overlap", () => {
  for (const [i, [ia, a]] of rects.entries())
    for (const [ib, b] of rects.slice(i + 1)) expect(ov(a, b), `${ia} vs ${ib}`).toBe(false);
});

test("edges join nodes in the same or touching rooms", () => {
  for (const [a, b] of edges) {
    const [na, nb] = [byId.get(a)!, byId.get(b)!];
    expect(na && nb, `${a}-${b}`).toBeTruthy();
    expect(na.room === nb.room || touch(RECTS[na.room], RECTS[nb.room]), `${a}-${b}`).toBe(true);
  }
});

test("nodes sit inside their room", () => {
  for (const n of nodes) {
    const r = RECTS[n.room];
    expect(n.x >= r.x && n.x <= r.x + r.w && n.y >= r.y && n.y <= r.y + r.h, n.id).toBe(true);
  }
});

test("graph is connected", () => {
  const seen = new Set([nodes[0].id]);
  for (let grew = true; grew;) {
    grew = false;
    for (const [a, b] of edges)
      if (seen.has(a) !== seen.has(b)) {
        seen.add(a);
        seen.add(b);
        grew = true;
      }
  }
  expect(seen.size).toBe(nodes.length);
});

test("hotspots in bounds, ids unique, panels non-empty", () => {
  expect(new Set(nodes.map((n) => n.id)).size).toBe(nodes.length);
  expect(new Set(rooms.map((r) => r.id)).size).toBe(rooms.length);
  for (const r of rooms) {
    expect(new Set(r.hotspots.map((h) => h.id)).size).toBe(r.hotspots.length);
    for (const h of r.hotspots) {
      expect(h.panel.trim().length, `${r.id}/${h.id}`).toBeGreaterThan(0);
      expect(h.depth >= 0 && h.depth <= 1).toBe(true);
      expect(h.x >= 0 && h.y >= 0 && h.x + h.w <= 100 && h.y + h.h <= 100, `${r.id}/${h.id}`).toBe(
        true,
      );
    }
  }
});

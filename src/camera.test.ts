import { expect, test } from "vite-plus/test";
import { HOUSE, rooms } from "./house.ts";
import { cameraAt, clipAt } from "./camera.ts";

const [vw, vh] = [1600, 900];

test("t=0 contains the whole house", () => {
  const { x, y, s } = cameraAt(0, vw, vh);
  expect(x).toBeGreaterThanOrEqual(-1e-6);
  expect(y).toBeGreaterThanOrEqual(-1e-6);
  expect(x + HOUSE.w * s).toBeLessThanOrEqual(vw + 1e-6);
  expect(y + HOUSE.h * s).toBeLessThanOrEqual(vh + 1e-6);
});

test("t=k shows all of room k and never past the house edge", () => {
  rooms.forEach((r, i) => {
    const { x, y, s } = cameraAt(i + 1, vw, vh);
    expect(x + r.rect.x * s).toBeGreaterThanOrEqual(-1e-6);
    expect(y + r.rect.y * s).toBeGreaterThanOrEqual(-1e-6);
    expect(x + (r.rect.x + r.rect.w) * s).toBeLessThanOrEqual(vw + 1e-6);
    expect(y + (r.rect.y + r.rect.h) * s).toBeLessThanOrEqual(vh + 1e-6);
    expect(x).toBeLessThanOrEqual(1e-6);
    expect(y).toBeLessThanOrEqual(1e-6);
    expect(x + HOUSE.w * s).toBeGreaterThanOrEqual(vw - 1e-6);
    expect(y + HOUSE.h * s).toBeGreaterThanOrEqual(vh - 1e-6);
  });
});

test("continuous between stops, clamped outside", () => {
  let prev = cameraAt(0, vw, vh);
  for (let t = 0.01; t <= rooms.length; t += 0.01) {
    const c = cameraAt(t, vw, vh);
    expect(Math.abs(c.x - prev.x)).toBeLessThan(400);
    expect(Math.abs(c.y - prev.y)).toBeLessThan(400);
    prev = c;
  }
  expect(cameraAt(-5, vw, vh)).toEqual(cameraAt(0, vw, vh));
  expect(cameraAt(99, vw, vh)).toEqual(cameraAt(rooms.length, vw, vh));
});

test("each segment is monotone per axis", () => {
  for (let k = 0; k < rooms.length; k++) {
    const a = cameraAt(k, vw, vh),
      b = cameraAt(k + 1, vw, vh);
    let p = a;
    for (let f = 0.1; f <= 1.0001; f += 0.1) {
      const c = cameraAt(k + f, vw, vh);
      for (const key of ["x", "y", "s"] as const) {
        expect((c[key] - p[key]) * (b[key] - a[key])).toBeGreaterThanOrEqual(-1e-9);
      }
      p = c;
    }
  }
});

test("mobile: rooms cover height, pan is clamped to the room edges", () => {
  const [mw, mh] = [375, 812];
  rooms.forEach((r, i) => {
    const c = cameraAt(i + 1, mw, mh);
    expect(c.s).toBeCloseTo(mh / r.rect.h);
    expect(r.rect.w * c.s).toBeGreaterThan(mw);
    for (const pan of [-1e5, 1e5]) {
      const p = cameraAt(i + 1, mw, mh, pan);
      expect(p.x + r.rect.x * p.s).toBeLessThanOrEqual(1e-6); // room left edge not past viewport left
      expect(p.x + (r.rect.x + r.rect.w) * p.s).toBeGreaterThanOrEqual(mw - 1e-6);
    }
  });
  const h = cameraAt(0, mw, mh, 500); // hero stays contained and ignores pan
  expect(h.x).toBeGreaterThanOrEqual(-1e-6);
  expect(h.x + HOUSE.w * h.s).toBeLessThanOrEqual(mw + 1e-6);
});

test("phone: a room covers the screen, centred on Dad unless that crosses the room's edge", () => {
  const [w, h] = [390, 844];
  rooms.forEach((r, i) => {
    const { x, s } = cameraAt(i + 1, w, h);
    const dadX = x + (r.rect.x + ((r.dad.x + r.dad.w / 2) / 100) * r.rect.w) * s;
    const left = x + r.rect.x * s;
    const right = x + (r.rect.x + r.rect.w) * s;
    expect(left).toBeLessThanOrEqual(1e-6);
    expect(right).toBeGreaterThanOrEqual(w - 1e-6);
    // Dad is on screen, centred where the room's edges allow it.
    expect(dadX).toBeGreaterThan(0);
    expect(dadX).toBeLessThan(w);
    if (left < -1e-6 && right > w + 1e-6) expect(Math.abs(dadX - w / 2)).toBeLessThan(1);
  });
});

test("phone clip: whole house at the hero, exactly one room at each stop", () => {
  expect(clipAt(0)).toEqual({ x: 0, y: 0, w: HOUSE.w, h: HOUSE.h });
  rooms.forEach((r, i) => expect(clipAt(i + 1)).toEqual(r.rect));
});

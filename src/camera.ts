import { HOUSE, rooms } from "./house.ts";

type Cam = { x: number; y: number; s: number };

const stops = [{ x: 0, y: 0, w: HOUSE.w, h: HOUSE.h }, ...rooms.map((r) => r.rect)];

export const MOBILE = 900;

/** Rooms on narrow screens cover the viewport height; `pan` (px) shifts sideways, clamped to the room's edges. */
const fit = (r: (typeof stops)[number], vw: number, vh: number, pan = 0, room = false): Cam => {
  const cover = room && vw < MOBILE;
  const s = cover ? vh / r.h : Math.min(vw / r.w, vh / r.h);
  const m = cover ? Math.max(0, (r.w * s - vw) / 2) : 0;
  const p = Math.min(m, Math.max(-m, pan));
  const x = (vw - r.w * s) / 2 - r.x * s + p;
  const y = (vh - r.h * s) / 2 - r.y * s;
  if (!room) return { s, x, y };
  // Keep the viewport inside the house image so no empty stage shows past its edges.
  const clamp = (v: number, view: number, size: number) =>
    size * s <= view ? v : Math.min(0, Math.max(view - size * s, v));
  return { s, x: clamp(x, vw, HOUSE.w), y: clamp(y, vh, HOUSE.h) };
};

/** t in [0, rooms.length]: 0 = whole house, k = rooms[k-1] contained; smoothstep between stops. */
export function cameraAt(t: number, vw: number, vh: number, pan = 0): Cam {
  const c = Math.min(Math.max(t, 0), stops.length - 1);
  const i = Math.min(Math.floor(c), stops.length - 2);
  const f = c - i;
  const e = f * f * (3 - 2 * f);
  const a = fit(stops[i], vw, vh, pan, i > 0);
  const b = fit(stops[i + 1], vw, vh, pan, true);
  return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, s: a.s + (b.s - a.s) * e };
}

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const stopOfHash = () => rooms.findIndex((r) => r.id === location.hash.slice(1)) + 1; // 0 = hero

/** Scroll to a room's stop; "" goes to the hero overview. */
export function goTo(id: string) {
  const i = rooms.findIndex((r) => r.id === id) + 1;
  scrollTo({ top: i * innerHeight, behavior: reduced() ? "instant" : "smooth" });
}

export function initCamera(world: HTMLElement) {
  const scroller = document.createElement("div");
  scroller.id = "scroller";
  scroller.innerHTML = stops.map(() => `<div class="section-height"></div>`).join("");
  document.body.append(scroller);

  let active = -1;
  let pan = 0;
  const apply = () => {
    const t = scrollY / innerHeight;
    const near = Math.round(t);
    const fade = Math.max(0, 1 - 2 * Math.abs(t - near)); // pan eases out as we scroll away
    const { x, y, s } = cameraAt(t, innerWidth, innerHeight, pan * fade);
    document.body.toggleAttribute("data-hero", t < 0.5);
    world.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    if (Math.abs(t - near) > 0.02) return;
    const hash = near ? `#${rooms[near - 1].id}` : "";
    if (location.hash !== hash)
      history.replaceState(null, "", hash || location.pathname + location.search);
    if (near === active) return;
    active = near;
    pan = 0;
    rooms.forEach((r, k) => {
      const el = document.getElementById(r.id)!;
      if (k + 1 === near) el.dataset.active = "";
      else delete el.dataset.active;
      el.inert = k + 1 !== near; // keep Tab inside the room on screen
    });
    if (near) dispatchEvent(new CustomEvent("roomchange", { detail: { id: rooms[near - 1].id } }));
  };

  let raf = 0;
  const queue = () => (raf ||= requestAnimationFrame(() => ((raf = 0), apply())));
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", () => {
    scrollTo({ top: Math.round(scrollY / innerHeight) * innerHeight, behavior: "instant" });
    apply();
  });
  // Mobile: horizontal drag pans within the room (vertical is native scroll via touch-action: pan-y).
  const stage = world.parentElement!;
  let drag: { id: number; x0: number; pan0: number; moved: boolean } | null = null;
  stage.addEventListener("pointerdown", (e) => {
    if (innerWidth < MOBILE) drag = { id: e.pointerId, x0: e.clientX, pan0: pan, moved: false };
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) stage.setPointerCapture(e.pointerId);
    drag.moved = true;
    const t = Math.round(scrollY / innerHeight);
    const [w, h] = [innerWidth, innerHeight];
    pan = cameraAt(t, w, h, drag.pan0 + dx).x - cameraAt(t, w, h).x; // clamped to the room
    apply();
  });
  const end = () => {
    const moved = drag?.moved;
    drag = null;
    if (moved) addEventListener("click", (e) => e.stopPropagation(), { capture: true, once: true });
  };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
  addEventListener("hashchange", () => goTo(location.hash.slice(1)));

  scrollTo({ top: stopOfHash() * innerHeight, behavior: "instant" });
  apply();
}

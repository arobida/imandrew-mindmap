import { HOUSE, rooms } from "./house.ts";

type Cam = { x: number; y: number; s: number };

// focus: world x the camera centres on when a room is wider than the screen (Dad's spot).
const stops = [
  { x: 0, y: 0, w: HOUSE.w, h: HOUSE.h, focus: HOUSE.w / 2 },
  ...rooms.map((r) => ({
    ...r.rect,
    focus: r.rect.x + ((r.dad.x + r.dad.w / 2) / 100) * r.rect.w,
  })),
];

export const MOBILE = 900;

/** Rooms on narrow screens cover the viewport height, centred on Dad; `pan` (px) shifts sideways, clamped to the room's edges. */
const fit = (r: (typeof stops)[number], vw: number, vh: number, pan = 0, room = false): Cam => {
  const cover = room && vw < MOBILE && vw < r.w * (vh / r.h);
  const s = cover ? vh / r.h : Math.min(vw / r.w, vh / r.h);
  const free = vw / 2 - (cover ? r.focus : r.x + r.w / 2) * s + (cover ? pan : 0);
  const x = cover ? Math.min(-r.x * s, Math.max(vw - (r.x + r.w) * s, free)) : free;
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

/** World rect visible on phones at scroll t: one room at a time, eased like the camera between stops. */
export function clipAt(t: number) {
  const c = Math.min(Math.max(t, 0), stops.length - 1);
  const i = Math.min(Math.floor(c), stops.length - 2);
  const f = c - i;
  const e = f * f * (3 - 2 * f);
  const [a, b] = [stops[i], stops[i + 1]];
  const mix = (k: "x" | "y" | "w" | "h") => a[k] + (b[k] - a[k]) * e;
  return { x: mix("x"), y: mix("y"), w: mix("w"), h: mix("h") };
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

  // Mobile: buttons to look along a room wider than the screen (drag does the same).
  const looks = (["left", "right"] as const).map((side) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `look look-${side}`;
    b.setAttribute("aria-label", `Look ${side}`);
    b.addEventListener("click", () => glide(side === "left" ? 1 : -1));
    document.body.append(b);
    return b;
  });

  let active = -1;
  let pan = 0;
  const panned = (p: number) => {
    const t = Math.round(scrollY / innerHeight);
    return cameraAt(t, innerWidth, innerHeight, p).x - cameraAt(t, innerWidth, innerHeight).x;
  };
  let glideRaf = 0;
  const glide = (dir: number) => {
    cancelAnimationFrame(glideRaf);
    const from = pan;
    const to = panned(pan + dir * innerWidth * 0.6);
    const t0 = performance.now();
    const ms = reduced() ? 0 : 450;
    const tick = (now: number) => {
      const f = ms ? Math.min(1, (now - t0) / ms) : 1;
      pan = from + (to - from) * (1 - (1 - f) ** 3);
      apply();
      if (f < 1) glideRaf = requestAnimationFrame(tick);
    };
    glideRaf = requestAnimationFrame(tick);
  };
  const apply = () => {
    const t = scrollY / innerHeight;
    const near = Math.round(t);
    const fade = Math.max(0, 1 - 2 * Math.abs(t - near)); // pan eases out as we scroll away
    const { x, y, s } = cameraAt(t, innerWidth, innerHeight, pan * fade);
    const settled = near > 0 && Math.abs(t - near) < 0.1;
    looks[0].hidden = !settled || Math.abs(panned(pan + 1) - pan) < 0.5;
    looks[1].hidden = !settled || Math.abs(panned(pan - 1) - pan) < 0.5;
    document.body.toggleAttribute("data-hero", t < 0.5);
    world.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    // Phones show one room at a time; neighbours outside the clip stay dark.
    if (innerWidth < MOBILE) {
      const r = clipAt(t);
      world.style.clipPath = `inset(${r.y}px ${HOUSE.w - r.x - r.w}px ${HOUSE.h - r.y - r.h}px ${r.x}px)`;
    } else world.style.clipPath = "";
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
    if (innerWidth < MOBILE) {
      cancelAnimationFrame(glideRaf);
      drag = { id: e.pointerId, x0: e.clientX, pan0: pan, moved: false };
    }
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) stage.setPointerCapture(e.pointerId);
    drag.moved = true;
    pan = panned(drag.pan0 + dx); // clamped to the room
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

import "./style.css";
import { initBoys } from "./boys.ts";
import { goTo, initCamera } from "./camera.ts";
import { initGlow } from "./glow.ts";
import { initMinimap } from "./minimap.ts";
import { DAD_IDLE_SHEET, DAD_SHEET, GAP, HOUSE, rooms, type Room } from "./house.ts";

const TINTS = ["#ffd23f", "#3ee0a8", "#ff7a2f", "#8a5cff", "#ff5fa2", "#4cc9ff", "#c9b8ff"];
const dlgId = (r: Room, hid: string) => `dlg-${r.id}-${hid}`;
const SMALL = innerWidth * devicePixelRatio < 1400;
const bgOf = (u: string) => (SMALL ? u.replace(".webp", "@half.webp") : u);
const pct = (n: number) => `${n}%`;

const roomHtml = (r: Room, i: number) => `
<section id="${r.id}" class="room" data-bg="${bgOf(r.image)}" style="left:${r.rect.x}px;top:${r.rect.y}px;width:${r.rect.w}px;height:${r.rect.h}px;--tint:${TINTS[i % TINTS.length]}">
  <h2 class="vh">${r.title}</h2>
  ${r.hotspots
    .map(
      (h) =>
        `<button class="prop" type="button" aria-label="${h.label}" data-dlg="${dlgId(r, h.id)}" style="left:${pct(h.x)};top:${pct(h.y)};width:${pct(h.w)};height:${pct(h.h)};z-index:${Math.round(h.depth * 100)}">${h.photos ? `<span class="frames" style="gap:${(GAP / (h.photos.reduce((a, p) => a + p.w / p.h, 0) + GAP * (h.photos.length - 1))) * 100}%">${h.photos.map((p) => `<span class="frame" style="aspect-ratio:${p.w}/${p.h}"><img data-src="${p.src}" alt="" /></span>`).join("")}</span>` : `<img data-src="${h.prop}" alt="" />`}</button>`,
    )
    .join("")}
  <button class="dad" type="button" aria-label="Dad, ${r.title}" data-dlg="${r.hotspots[0] ? dlgId(r, r.hotspots[0].id) : ""}" style="left:${pct(r.dad.x)};top:${pct(r.dad.y)};width:${pct(r.dad.w)};height:${pct(r.dad.h)};z-index:${Math.round(r.dad.y + r.dad.h)}">${r.id === "about" ? `<span class="sheet idle" style="--n:6"><img data-src="${DAD_IDLE_SHEET}" alt="" /></span>` : `<span class="sheet" style="--n:6;--f:${r.dad.frame}"><img data-src="${DAD_SHEET}" alt="" /></span>`}</button>
</section>`;

const dialogHtml = (r: Room) =>
  r.hotspots
    .map(
      (h) =>
        `<dialog id="${dlgId(r, h.id)}" aria-labelledby="${dlgId(r, h.id)}-t"><button class="btn small close" type="button" aria-label="Close">Close</button><h3 id="${dlgId(r, h.id)}-t">${h.label}</h3>${h.panel}</dialog>`,
    )
    .join("");

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
<a class="skip" href="#rooms-list">Skip the scene</a>
<header class="bar"><a class="logo" href="/">@theafr</a><button id="map-btn" class="btn small" type="button">Map</button></header>
<main id="stage"><div id="world" style="width:${HOUSE.w}px;height:${HOUSE.h}px">${rooms.map(roomHtml).join("")}</div></main>
<nav id="rooms-list" class="sr-focus" tabindex="-1" aria-label="All rooms">${rooms
  .map(
    (r) =>
      `<h2>${r.title}</h2><ul>${r.hotspots.map((h) => `<li><button class="btn small" type="button" data-dlg="${dlgId(r, h.id)}">${h.label}</button></li>`).join("")}</ul>`,
  )
  .join("")}</nav>
${rooms.map(dialogHtml).join("")}`;

export const world = document.querySelector<HTMLElement>("#world")!;

// Room art loads only for the active room and its neighbours in nav order.
const loadRoom = (el?: HTMLElement) => {
  if (!el || el.dataset.bg === undefined) return;
  el.style.backgroundImage = `url('${el.dataset.bg}')`;
  delete el.dataset.bg;
  el.querySelectorAll<HTMLImageElement>("img[data-src]").forEach((img) => {
    img.src = img.dataset.src!;
    delete img.dataset.src;
  });
};
addEventListener("roomchange", (e) => {
  const i = rooms.findIndex((r) => r.id === (e as CustomEvent<{ id: string }>).detail.id);
  for (const k of [i - 1, i, i + 1])
    if (rooms[k]) loadRoom(document.getElementById(rooms[k].id) as HTMLElement);
});

// One Dad: he leaves the room you left and walks into the one you entered (CSS .dad[data-here]).
let dadWalk = 0;
addEventListener("roomchange", (e) => {
  const here = document.querySelector(`#${(e as CustomEvent<{ id: string }>).detail.id} .dad`);
  document
    .querySelectorAll(".dad[data-here]")
    .forEach((d) => d !== here && d.removeAttribute("data-here"));
  clearTimeout(dadWalk);
  dadWalk = setTimeout(() => here?.setAttribute("data-here", ""), 450);
});

initCamera(world);
const idle = (fn: () => void) =>
  "requestIdleCallback" in window
    ? requestIdleCallback(fn, { timeout: 2000 })
    : setTimeout(fn, 200);
idle(() => initBoys(world));

// Parallax: pointer position over the stage (-1..1) sets --px/--py on the active room.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
  document.querySelector<HTMLElement>("#stage")!.addEventListener("pointermove", (e) => {
    const room = document.querySelector<HTMLElement>(".room[data-active]");
    room?.style.setProperty("--px", ((e.clientX / innerWidth) * 2 - 1).toFixed(3));
    room?.style.setProperty("--py", ((e.clientY / innerHeight) * 2 - 1).toFixed(3));
  });
initMinimap();
idle(() => void initGlow());

// Sprite sheets: size the window to one cell once the strip's real size is known.
// On document: element load events never reach window.
document.addEventListener(
  "load",
  (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.parentElement?.classList.contains("sheet"))
      return;
    const n = Number(getComputedStyle(img.parentElement).getPropertyValue("--n")) || 1;
    img.parentElement.style.aspectRatio = `${img.naturalWidth / n} / ${img.naturalHeight}`;
  },
  true,
);

// Hide broken images; the tinted room box and dashed hit areas remain.
addEventListener(
  "error",
  (e) => {
    if (!(e.target instanceof HTMLImageElement)) return;
    e.target.style.visibility = "hidden";
    e.target.closest(".prop,.dad")?.classList.add("noimg");
  },
  true,
);

document.addEventListener("click", (e) => {
  const t = e.target as HTMLElement;
  const open = t.closest<HTMLElement>("[data-dlg]");
  if (open?.dataset.dlg)
    document.querySelector<HTMLDialogElement>(`#${open.dataset.dlg}`)?.showModal();
  else if (t.closest(".close")) t.closest("dialog")?.close();
  else if (t instanceof HTMLDialogElement) t.close(); // backdrop click
});

document.querySelector(".skip")!.addEventListener("click", (e) => {
  e.preventDefault(); // a hash change would scroll the camera
  document.querySelector<HTMLElement>("#rooms-list")!.focus();
});

// ArrowLeft/Right step between rooms unless the user is typing or a dialog is open.
document.addEventListener("keydown", (e) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  if (
    document.querySelector("dialog[open]") ||
    (e.target as HTMLElement).closest("input,textarea,select")
  )
    return;
  const i = Math.round(scrollY / innerHeight) + (e.key === "ArrowRight" ? 1 : -1);
  if (i >= 0 && i <= rooms.length) goTo(i ? rooms[i - 1].id : "");
});

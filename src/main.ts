import "./style.css";
import { rooms } from "./house.ts";
import { content } from "./content.ts";
import { initCamera } from "./camera.ts";
import { initBoys } from "./boys.ts";
import { initMinimap } from "./minimap.ts";
import { initGlow } from "./glow.ts";

const SMALL = innerWidth * devicePixelRatio < 1400;
const bgOf = (u: string) => (SMALL ? u.replace(".webp", "@half.webp") : u);

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <header id="hud">
    <a class="brand" href="#overview">im<span>andrew</span></a>
    <nav>
      ${rooms.map((r) => `<a href="#${r.id}">${r.name}</a>`).join("")}
    </nav>
    <button id="map-open" class="btn small" aria-haspopup="dialog">Map</button>
  </header>
  <main id="world" aria-label="Andrew's house — scroll or drag to explore">
    ${rooms
      .map(
        (r) => `
      <section class="room" data-room="${r.id}" data-floor="${r.floor}"
               style="--x0:${r.span[0]};--x1:${r.span[1]}" aria-label="${r.name} room">
        <img class="bg" data-src="${bgOf(r.bg)}" alt="" />
        <div class="props">
          ${r.hotspots
            .map(
              (h) => `
            <button class="prop" data-hotspot="${h.id}" style="left:${h.x}%;top:${h.y}%"
                    aria-label="${h.label}">
              <img data-src="${bgOf(propOf(r.id, h))}" alt="" />
              <span class="tag">${h.label}</span>
            </button>`,
            )
            .join("")}
        </div>
        <div class="floor"></div>
      </section>`,
      )
      .join("")}
  </main>
  <p id="hint">Scroll to explore · click the glowing things</p>
  <dialog id="sheet"></dialog>
`;

function propOf(roomId: string, h: { id: string; photos?: boolean }) {
  return h.photos
    ? `/game/rooms/${roomId}/props/${h.id}.webp`
    : `/game/enhanced/rooms/${roomId}/props/${h.id}.webp`;
}

const world = document.querySelector<HTMLElement>("#world")!;
const sheet = document.querySelector<HTMLDialogElement>("#sheet")!;

/* Lazy-paint a room the first time it nears the viewport. */
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.querySelectorAll<HTMLImageElement>("img[data-src]").forEach((img) => {
        img.src = img.dataset.src!;
        img.removeAttribute("data-src");
      });
      io.unobserve(e.target);
    }
  },
  { root: null, rootMargin: "120%" },
);
world.querySelectorAll(".room").forEach((r) => io.observe(r));

/* Prop → dialog sheet. Focus returns to the prop on close. */
let lastFocus: HTMLElement | null = null;
world.addEventListener("click", (e) => {
  const prop = (e.target as HTMLElement).closest<HTMLElement>(".prop");
  if (!prop) return;
  const room = prop.closest<HTMLElement>(".room")!.dataset.room!;
  const r = rooms.find((x) => x.id === room)!;
  const h = r.hotspots.find((x) => x.id === prop.dataset.hotspot)!;
  const c = content[h.content];
  lastFocus = prop;
  sheet.innerHTML = `
    <button class="btn small close" aria-label="Close">✕</button>
    <h2>${c.title}</h2>
    ${c.body}
    ${c.links?.map((l) => `<a class="btn" href="${l.href}" target="_blank" rel="noreferrer">${l.label}</a>`).join("") ?? ""}
  `;
  sheet.dataset.room = room;
  sheet.showModal();
  room && prop.closest(".room")?.dispatchEvent(new CustomEvent("goto", { detail: h.node }));
});
sheet.addEventListener("click", (e) => {
  if ((e.target as HTMLElement).closest(".close") || e.target === sheet) sheet.close();
});
sheet.addEventListener("close", () => lastFocus?.focus());

/* Boot modules. */
initCamera(world);
initBoys(world, () => {});
initMinimap(world);
initGlow(world);

/* Keep hash nav accessible: rooms are also headings for screen readers. */
addEventListener("roomchange", (e) => {
  const id = (e as CustomEvent<{ id: string }>).detail.id;
  history.replaceState(null, "", id === "overview" ? " " : `#${id}`);
});

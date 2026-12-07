import { goTo } from "./camera.ts";
import { HOUSE, rooms } from "./house.ts";
import { positions } from "./boys.ts";

type Dot = { id: string; x: number; y: number };
const pct = (n: number, d: number) => `${((n / d) * 100).toFixed(3)}%`;

export function initMinimap() {
  const btn = document.querySelector<HTMLButtonElement>("#map-btn");
  if (!btn) return;
  const dlg = document.createElement("dialog");
  dlg.className = "minimap";
  dlg.setAttribute("aria-labelledby", "mm-title");
  dlg.innerHTML = `<div class="mm-bar"><strong id="mm-title">Map</strong><button type="button" class="btn small mm-close">Close</button></div>
<div class="mm-house" style="aspect-ratio:${HOUSE.w}/${HOUSE.h}"><img src="/game/house/minimap@half.webp" alt="" loading="lazy" />${rooms
    .map(
      (r) =>
        `<button type="button" class="mm-room" data-id="${r.id}" style="left:${pct(r.rect.x, HOUSE.w)};top:${pct(r.rect.y, HOUSE.h)};width:${pct(r.rect.w, HOUSE.w)};height:${pct(r.rect.h, HOUSE.h)}">${r.sign || r.title}</button>`,
    )
    .join("")}<div class="mm-dots"></div></div>`;
  document.body.append(dlg);

  const house = dlg.querySelector<HTMLElement>(".mm-house")!;
  house.querySelector("img")!.addEventListener("error", (e) => (e.target as HTMLElement).remove());
  const dots = dlg.querySelector<HTMLElement>(".mm-dots")!;
  let current = "";

  const mark = () =>
    dlg.querySelectorAll<HTMLElement>(".mm-room").forEach((b) => {
      if (b.dataset.id === current) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
  const draw = async () => {
    const list: Dot[] = [];
    const r = rooms.find((x) => x.id === current);
    if (r)
      list.push({
        id: "dad",
        x: r.rect.x + ((r.dad.x + r.dad.w / 2) / 100) * r.rect.w,
        y: r.rect.y + ((r.dad.y + r.dad.h) / 100) * r.rect.h,
      });
    list.push(...positions().map((b) => ({ id: b.name, x: b.x, y: b.y })));
    dots.innerHTML = list
      .map(
        (d) =>
          `<i class="mm-dot" data-who="${d.id}" title="${d.id}" style="left:${pct(d.x, HOUSE.w)};top:${pct(d.y, HOUSE.h)}"></i>`,
      )
      .join("");
  };

  addEventListener("roomchange", (e) => {
    current = (e as CustomEvent<{ id: string }>).detail.id;
    mark();
  });
  btn.addEventListener("click", () => {
    mark();
    void draw();
    dlg.showModal();
    (
      dlg.querySelector<HTMLElement>("[aria-current]") ?? dlg.querySelector<HTMLElement>(".mm-room")
    )?.focus();
  });
  dlg.querySelector(".mm-close")!.addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close(); // backdrop
    const b = (e.target as HTMLElement).closest<HTMLElement>(".mm-room");
    if (!b) return;
    dlg.close();
    goTo(b.dataset.id!);
  });
}

import "./game-ui.css";
import { rooms } from "./house.ts";

const ui = (name: string) => `/game/ui/${name}.svg`;

export function initGameUI() {
  const logo = document.querySelector<HTMLElement>(".logo");
  if (logo)
    logo.innerHTML = `<img class="game-icon logo-star" src="${ui("star")}" alt="" width="30" height="30" /><span>@theafr</span>`;

  const mapButton = document.querySelector<HTMLButtonElement>("#map-btn");
  if (mapButton) {
    mapButton.innerHTML = `<img class="game-icon" src="${ui("map-compass")}" alt="" width="36" height="36" /><span>World map</span>`;
    mapButton.setAttribute("aria-label", "Open world map");
  }

  const stage = document.querySelector<HTMLElement>("#stage");
  stage?.insertAdjacentHTML(
    "beforeend",
    `<aside class="room-status" aria-live="polite" aria-atomic="true">
      <img id="room-emblem" src="${ui("map-compass")}" alt="" width="48" height="48" />
      <span class="room-status-copy"><small>Now exploring</small><strong id="room-status-name">Andrew's world</strong></span>
    </aside>
    <aside class="quest-hint" aria-label="How to explore">
      <img class="quest-star" src="${ui("star")}" alt="" width="44" height="44" />
      <span class="quest-copy"><strong>Discover Andrew's story</strong><small>Select a sparkling object</small></span>
      <img class="quest-keys" src="${ui("keys")}" alt="Use the left and right arrow keys to change rooms" width="96" height="42" />
    </aside>`,
  );

  document.querySelectorAll<HTMLElement>(".prop").forEach((prop) => {
    prop.insertAdjacentHTML(
      "beforeend",
      `<img class="prop-sparkle" src="${ui("star")}" alt="" width="32" height="32" />`,
    );
  });

  document.querySelectorAll<HTMLDialogElement>("dialog[id^='dlg-']").forEach((dialog) => {
    const room = rooms.find((r) => dialog.id.startsWith(`dlg-${r.id}-`));
    if (room) dialog.dataset.room = room.id;
  });

  const map = document.querySelector<HTMLDialogElement>(".minimap");
  if (map) {
    const title = map.querySelector<HTMLElement>("#mm-title");
    if (title)
      title.innerHTML = `<img class="game-icon" src="${ui("map-compass")}" alt="" width="44" height="44" /><span>World map</span>`;
    map.querySelector(".mm-bar")?.insertAdjacentHTML(
      "afterend",
      `<p class="map-instruction">Choose a room to fast travel. Your crew is marked on the map.</p>`,
    );
    map.querySelectorAll<HTMLElement>(".mm-room").forEach((button) => {
      const room = rooms.find((r) => r.id === button.dataset.id);
      if (room)
        button.insertAdjacentHTML(
          "afterbegin",
          `<img src="${ui(`room-${room.id}`)}" alt="" width="30" height="30" />`,
        );
    });
  }

  const emblem = document.querySelector<HTMLImageElement>("#room-emblem");
  const name = document.querySelector<HTMLElement>("#room-status-name");
  const status = document.querySelector<HTMLElement>(".room-status");
  let activeId = "";
  let frame = 0;
  const update = () => {
    frame = 0;
    const index = Math.round(scrollY / innerHeight) - 1;
    const settled = Math.abs(scrollY / innerHeight - Math.round(scrollY / innerHeight)) < 0.08;
    const room = settled ? rooms[index] : undefined;
    const nextId = room?.id ?? "world";
    if (nextId === activeId) return;
    activeId = nextId;
    if (name) name.textContent = room?.title ?? "Andrew's world";
    if (emblem) emblem.src = ui(room ? `room-${room.id}` : "map-compass");
    status?.toggleAttribute("data-room-active", Boolean(room));
  };
  const queueUpdate = () => (frame ||= requestAnimationFrame(update));
  addEventListener("scroll", queueUpdate, { passive: true });
  addEventListener("resize", queueUpdate);
  update();
}

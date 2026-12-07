// 2.5D rooms: each room painting is drawn through its depth map with parallax occlusion (WebGPU).
// Without WebGPU, or under reduced motion, rooms keep their plain CSS background.
import { effect, frame as gpuFrame, init, sampler, surface, texture } from "vgpu";
import depthShader from "./shaders/depth.wgsl";
import { MOBILE } from "./camera.ts";
import { rooms } from "./house.ts";

const AMOUNT = 0.035; // max UV shift of the nearest pixels; the far wall moves opposite by as much

const bitmap = async (url: string) =>
  createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: "none" });

type Gpu = Awaited<ReturnType<typeof init>>;
// Phones and small screens get the @half art: a quarter of the GPU memory and download.
const SMALL = innerWidth < MOBILE || innerWidth * devicePixelRatio < 1400;
const half = (u: string) => (SMALL ? u.replace(".webp", "@half.webp") : u);

export async function initDepth() {
  if (!navigator.gpu || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let gpu: Gpu;
  try {
    gpu = await init();
  } catch {
    return; // no adapter/device: keep the CSS backgrounds
  }
  // Keep the current room and its neighbours on the GPU (~20 MB each); release the rest.
  const live = new Map<string, Promise<(() => void) | undefined>>();
  const sync = (id: string) => {
    const i = rooms.findIndex((r) => r.id === id);
    const keep = new Set([i - 1, i, i + 1].filter((k) => rooms[k]).map((k) => rooms[k].id));
    for (const [rid, m] of live)
      if (!keep.has(rid)) {
        live.delete(rid);
        void m.then((dispose) => dispose?.());
      }
    for (const rid of keep) if (!live.has(rid)) live.set(rid, mount(gpu, rid));
  };
  addEventListener("roomchange", (e) => sync((e as CustomEvent<{ id: string }>).detail.id));
  const active = document.querySelector<HTMLElement>(".room[data-active]");
  if (active) sync(active.id);
}

async function mount(gpu: Gpu, id: string) {
  const room = document.getElementById(id);
  const def = rooms.find((r) => r.id === id);
  if (!room || !def) return;
  let img: ImageBitmap, dep: ImageBitmap;
  try {
    [img, dep] = await Promise.all([
      bitmap(half(def.image)),
      bitmap(half(`/game/rooms/${id}-depth.webp`)),
    ]);
  } catch {
    return; // missing art: keep the CSS background
  }

  const tex = (b: ImageBitmap) => {
    const t = texture(gpu, {
      kind: "2d",
      size: [b.width, b.height],
      format: "rgba8unorm",
      usage: ["texture_binding", "copy_dst", "render_attachment"],
    });
    gpu.gpu.queue.copyExternalImageToTexture({ source: b }, { texture: t.gpu }, [
      b.width,
      b.height,
    ]);
    return t;
  };

  const colorTex = tex(img);
  const depthTex = tex(dep);
  const canvas = document.createElement("canvas");
  canvas.className = "depth";
  const target = surface(gpu, canvas, { size: [img.width, img.height], alphaMode: "opaque" });
  const fx = effect(gpu, depthShader, {
    set: {
      color: colorTex,
      depth: depthTex,
      samp: sampler(gpu, { magFilter: "linear", minFilter: "linear" }),
    },
  });

  room.prepend(canvas);
  room.dataset.depth = "";
  const textures = [colorTex, depthTex];

  // DOM props and characters ride the same parallax: each gets the depth under its feet (--z).
  const probe = new OffscreenCanvas(dep.width, dep.height).getContext("2d", {
    willReadFrequently: true,
  })!;
  probe.drawImage(dep, 0, 0);
  const depthAt = (fx: number, fy: number) =>
    probe.getImageData(
      Math.min(dep.width - 1, Math.max(0, Math.round(fx * dep.width))),
      Math.min(dep.height - 1, Math.max(0, Math.round(fy * dep.height))),
      1,
      1,
    ).data[0] / 255;
  room.querySelectorAll<HTMLElement>(".prop, .dad").forEach((el) => {
    const fx = (el.offsetLeft + el.offsetWidth / 2) / room.offsetWidth;
    const fy = (el.offsetTop + el.offsetHeight * 0.97) / room.offsetHeight;
    el.style.setProperty("--z", (depthAt(fx, fy) - 0.5).toFixed(3));
  });

  // The view offset comes from where the room sits on screen (scroll, mobile pan) plus the pointer.
  const cur = [0, 0];
  const light = [0.5, 0.35];
  let raf = 0;
  const frame = () => {
    raf = 0;
    const r = room.getBoundingClientRect();
    const px = Number(room.style.getPropertyValue("--px")) || 0;
    const py = Number(room.style.getPropertyValue("--py")) || 0;
    const sx = (r.left + r.width / 2 - innerWidth / 2) / innerWidth;
    const sy = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    const tx = Math.max(-1, Math.min(1, px - sx * 2)) * AMOUNT;
    const ty = Math.max(-1, Math.min(1, py - sy * 2)) * AMOUNT * 0.6;
    cur[0] += (tx - cur[0]) * 0.12; // ease toward the target so motion stays soft
    cur[1] += (ty - cur[1]) * 0.12;
    // Light trails the pointer (or sits up-centre on touch screens), eased like the offset.
    light[0] += (0.5 + px * 0.45 - light[0]) * 0.1;
    light[1] += (0.35 + py * 0.4 - light[1]) * 0.1;
    fx.set({ params: { off: [cur[0], cur[1]], light: [light[0], light[1]] } });
    // Same shift as the shader, in room pixels: a surface at depth z moves by off * (z - 0.5).
    room.style.setProperty("--ox", `${(cur[0] * room.offsetWidth).toFixed(2)}px`);
    room.style.setProperty("--oy", `${(cur[1] * room.offsetHeight).toFixed(2)}px`);
    gpuFrame(gpu, (f) => f.pass(target, fx));
    const settling = Math.abs(tx - cur[0]) + Math.abs(ty - cur[1]) > 1e-4;
    if (settling || room.hasAttribute("data-active")) raf = requestAnimationFrame(frame);
  };
  const wake = () => (raf ||= requestAnimationFrame(frame));
  // Only render while the room is on screen.
  const io = new IntersectionObserver(([e]) =>
    e.isIntersecting ? wake() : (cancelAnimationFrame(raf), (raf = 0)),
  );
  io.observe(room);
  addEventListener("scroll", wake, { passive: true });
  addEventListener("pointermove", wake, { passive: true });
  wake();
  return () => {
    io.disconnect();
    cancelAnimationFrame(raf);
    removeEventListener("scroll", wake);
    removeEventListener("pointermove", wake);
    fx.dispose();
    textures.forEach((t) => t.destroy());
    canvas.remove();
    delete room.dataset.depth;
  };
}

// 2.5D prototype: the About room painting drawn through a depth map with parallax occlusion (WebGPU).
// Opt-in with ?depth. Without WebGPU, or under reduced motion, the room keeps its plain CSS background.
import tgpu, { common, d, std } from "typegpu";
import { rooms } from "./house.ts";

const ROOM = "about";
const DEPTH = `/game/rooms/${ROOM}-depth.webp`;
const AMOUNT = 0.035; // max UV shift of the nearest pixels; the far wall moves opposite by as much

// The painting's uniform: how far the nearest surface shifts, in UV.
const Off = d.struct({ off: d.vec2f });

const bitmap = async (url: string) =>
  createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: "none" });

export async function initDepth() {
  if (!new URLSearchParams(location.search).has("depth")) return;
  if (!navigator.gpu || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const room = document.getElementById(ROOM);
  const def = rooms.find((r) => r.id === ROOM);
  if (!room || !def) return;

  let root: Awaited<ReturnType<typeof tgpu.init>>;
  try {
    root = await tgpu.init();
  } catch {
    return; // no adapter/device: keep the CSS background
  }
  let img: ImageBitmap, dep: ImageBitmap;
  try {
    [img, dep] = await Promise.all([bitmap(def.image), bitmap(DEPTH)]);
  } catch {
    return; // missing art: keep the CSS background
  }

  const tex = (b: ImageBitmap) => {
    const t = root
      .createTexture({ size: [b.width, b.height], format: "rgba8unorm" })
      .$usage("sampled", "render");
    t.write(b);
    return t.createView(d.texture2d(d.f32));
  };
  const color = tex(img);
  const depth = tex(dep);
  const samp = root.createSampler({ magFilter: "linear", minFilter: "linear" });
  const u = root.createUniform(Off);

  // Steep parallax: walk from the nearest layer back and stop at the first surface the ray meets,
  // so near furniture slides over (and hides) the wall behind it. Depth: 1 = near, 0 = far.
  const parallax = tgpu.fragmentFn({ in: { uv: d.vec2f }, out: d.vec4f })(({ uv: base }) => {
    "use gpu";
    const n = d.f32(24);
    let uv = d.vec2f(base);
    for (let i = d.f32(0); i < n; i += 1) {
      const h = 1 - std.div(i, n);
      uv = std.sub(base, std.mul(u.$.off, h - 0.5));
      if (std.textureSampleLevel(depth.$, samp.$, uv, 0).x >= h) {
        break;
      }
    }
    return std.textureSampleLevel(color.$, samp.$, std.clamp(uv, d.vec2f(0), d.vec2f(1)), 0);
  });

  const canvas = document.createElement("canvas");
  canvas.className = "depth";
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = root.configureContext({ canvas, alphaMode: "opaque" });
  const pipeline = root.createRenderPipeline({
    vertex: common.fullScreenTriangle,
    fragment: parallax,
    targets: { format: navigator.gpu.getPreferredCanvasFormat() },
  });

  room.prepend(canvas);
  room.dataset.depth = "";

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
    u.write({ off: d.vec2f(cur[0], cur[1]) });
    // Same shift as the shader, in room pixels: a surface at depth z moves by off * (z - 0.5).
    room.style.setProperty("--ox", `${(cur[0] * room.offsetWidth).toFixed(2)}px`);
    room.style.setProperty("--oy", `${(cur[1] * room.offsetHeight).toFixed(2)}px`);
    pipeline.withColorAttachment({ view: ctx, loadOp: "clear", storeOp: "store" }).draw(3);
    const settling = Math.abs(tx - cur[0]) + Math.abs(ty - cur[1]) > 1e-4;
    if (settling || room.hasAttribute("data-active")) raf = requestAnimationFrame(frame);
  };
  const wake = () => (raf ||= requestAnimationFrame(frame));
  // Only render while the room is on screen.
  new IntersectionObserver(([e]) =>
    e.isIntersecting ? wake() : (cancelAnimationFrame(raf), (raf = 0)),
  ).observe(room);
  addEventListener("scroll", wake, { passive: true });
  addEventListener("pointermove", wake, { passive: true });
  wake();
}

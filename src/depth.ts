// 2.5D prototype: the About room painting drawn through a depth map with parallax occlusion (WebGPU).
// Opt-in with ?depth. Without WebGPU, or under reduced motion, the room keeps its plain CSS background.
import { rooms } from "./house.ts";

const ROOM = "about";
const DEPTH = `/game/rooms/${ROOM}-depth.webp`;
const AMOUNT = 0.035; // max UV shift of the nearest pixels; the far wall moves opposite by as much

const WGSL = /* wgsl */ `
struct U { off: vec2f, _pad: vec2f };
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var color: texture_2d<f32>;
@group(0) @binding(3) var depth: texture_2d<f32>;

struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f };

@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); // fullscreen triangle
  var o: V;
  o.pos = vec4f(p * 2.0 - 1.0, 0.0, 1.0);
  o.uv = vec2f(p.x, 1.0 - p.y);
  return o;
}

// Steep parallax: walk from the nearest layer back and stop at the first surface the ray meets,
// so near furniture slides over (and hides) the wall behind it. Depth: 1 = near, 0 = far.
@fragment fn fs(v: V) -> @location(0) vec4f {
  let n = 24.0;
  var uv = v.uv;
  var h = 1.0;
  for (var i = 0.0; i < n; i += 1.0) {
    h = 1.0 - i / n;
    uv = v.uv - u.off * (h - 0.5);
    if (textureSampleLevel(depth, samp, uv, 0.0).r >= h) { break; }
  }
  return textureSampleLevel(color, samp, clamp(uv, vec2f(0.0), vec2f(1.0)), 0.0);
}`;

const bitmap = async (url: string) =>
  createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: "none" });

export async function initDepth() {
  if (!new URLSearchParams(location.search).has("depth")) return;
  if (!navigator.gpu || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const room = document.getElementById(ROOM);
  const def = rooms.find((r) => r.id === ROOM);
  if (!room || !def) return;

  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) return;
  const device = await adapter.requestDevice();
  let img: ImageBitmap, dep: ImageBitmap;
  try {
    [img, dep] = await Promise.all([bitmap(def.image), bitmap(DEPTH)]);
  } catch {
    return; // missing art: keep the CSS background
  }

  const tex = (b: ImageBitmap) => {
    const t = device.createTexture({
      size: [b.width, b.height],
      format: "rgba8unorm",
      usage:
        GPUTextureUsage.TEXTURE_BINDING |
        GPUTextureUsage.COPY_DST |
        GPUTextureUsage.RENDER_ATTACHMENT,
    });
    device.queue.copyExternalImageToTexture({ source: b }, { texture: t }, [b.width, b.height]);
    return t;
  };

  const canvas = document.createElement("canvas");
  canvas.className = "depth";
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("webgpu");
  if (!ctx) return;
  const format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: "opaque" });

  const module = device.createShaderModule({ code: WGSL });
  const pipeline = device.createRenderPipeline({
    layout: "auto",
    vertex: { module, entryPoint: "vs" },
    fragment: { module, entryPoint: "fs", targets: [{ format }] },
  });
  const ubuf = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const bind = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: ubuf } },
      { binding: 1, resource: device.createSampler({ magFilter: "linear", minFilter: "linear" }) },
      { binding: 2, resource: tex(img).createView() },
      { binding: 3, resource: tex(dep).createView() },
    ],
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
  const cur = new Float32Array(4);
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
    device.queue.writeBuffer(ubuf, 0, cur);
    // Same shift as the shader, in room pixels: a surface at depth z moves by off * (z - 0.5).
    room.style.setProperty("--ox", `${(cur[0] * room.offsetWidth).toFixed(2)}px`);
    room.style.setProperty("--oy", `${(cur[1] * room.offsetHeight).toFixed(2)}px`);
    const enc = device.createCommandEncoder();
    const pass = enc.beginRenderPass({
      colorAttachments: [
        {
          view: ctx.getCurrentTexture().createView(),
          loadOp: "clear",
          storeOp: "store",
          clearValue: [0, 0, 0, 1],
        },
      ],
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bind);
    pass.draw(3);
    pass.end();
    device.queue.submit([enc.finish()]);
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

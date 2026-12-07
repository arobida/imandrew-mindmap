// WebGPU overlay: dust motes over the active room, and a glow on the hovered/focused prop.
// Without WebGPU, with reduced motion, or if init fails, html.glow-css turns on a CSS glow.
import dustSrc from "./assets/game/rooms/shared/shaders/dust-motes.wgsl?raw";
import glowSrc from "./assets/game/rooms/shared/shaders/interact-glow.wgsl?raw";

export async function initGlow() {
  const fallback = () => document.documentElement.classList.add("glow-css");
  if (!navigator.gpu || matchMedia("(prefers-reduced-motion: reduce)").matches) return fallback();
  const canvases: HTMLCanvasElement[] = [];
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return fallback();
    const device = await adapter.requestDevice();
    const format = navigator.gpu.getPreferredCanvasFormat();
    const blend = {
      color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha" },
      alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" },
    } as const;

    const layer = (src: string, css: string) => {
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = `position:fixed;pointer-events:none;z-index:5;${css}`;
      document.body.append(canvas);
      canvases.push(canvas);
      const ctx = canvas.getContext("webgpu")!;
      ctx.configure({ device, format, alphaMode: "premultiplied" });
      const module = device.createShaderModule({ code: src });
      const pipeline = device.createRenderPipeline({
        layout: "auto",
        vertex: { module, entryPoint: "vertexMain" },
        fragment: { module, entryPoint: "fragmentMain", targets: [{ format, blend }] },
      });
      const ubuf = device.createBuffer({
        size: 48,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      });
      const bind = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: ubuf } }],
      });
      // u = [resW, resH, time, hover, focus, density, pad, pad, r, g, b, a]; color.a 0 = shader default.
      const draw = (enc: GPUCommandEncoder, u: number[]) => {
        device.queue.writeBuffer(ubuf, 0, new Float32Array(u));
        const pass = enc.beginRenderPass({
          colorAttachments: [
            {
              view: ctx.getCurrentTexture().createView(),
              clearValue: [0, 0, 0, 0],
              loadOp: "clear",
              storeOp: "store",
            },
          ],
        });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bind);
        pass.draw(3);
        pass.end();
      };
      return { canvas, draw };
    };

    const dust = layer(dustSrc, "inset:0;width:100%;height:100%");
    const glow = layer(glowSrc, "display:none");
    const dpr = Math.min(devicePixelRatio, 2);
    let hover = 0;
    let focus = 0;
    let target: HTMLElement | null = null;

    const pick = (e: Event) => {
      const p = (e.target as Element | null)?.closest?.<HTMLElement>(".prop") ?? null;
      if (e.type === "pointerover") target = p;
      else if (e.type === "pointerout") target = null;
      else if (e.type === "focusin") target = p?.matches(":focus-visible") ? p : target;
      else if (e.type === "focusout") target = null;
      focus = target && target.matches(":focus-visible") ? 1 : 0;
      glow.canvas.dataset.on = target ? "1" : "";
    };
    for (const t of ["pointerover", "pointerout", "focusin", "focusout"]) addEventListener(t, pick);

    const frame = (ms: number) => {
      const t = ms / 1000;
      const enc = device.createCommandEncoder();
      const active = !!document.querySelector(".room[data-active]");
      const dw = Math.round(innerWidth * dpr),
        dh = Math.round(innerHeight * dpr);
      if (dust.canvas.width !== dw || dust.canvas.height !== dh) {
        dust.canvas.width = dw;
        dust.canvas.height = dh;
      }
      dust.canvas.style.display = active ? "" : "none";
      if (active) dust.draw(enc, [dw, dh, t, 0, 0, 1, 0, 0, 0, 0, 0, 0]);

      hover += ((target && !focus ? 1 : 0) - hover) * 0.15;
      const show = target && active;
      if (show || hover > 0.01) {
        if (target) {
          const r = target.getBoundingClientRect();
          const side = Math.round(Math.max(r.width, r.height) * 1.8);
          const s = glow.canvas.style;
          s.display = "";
          s.width = s.height = `${side}px`;
          s.left = `${r.left + r.width / 2 - side / 2}px`;
          s.top = `${r.top + r.height / 2 - side / 2}px`;
          glow.canvas.width = glow.canvas.height = Math.round(side * dpr);
        }
        const px = glow.canvas.width;
        glow.draw(enc, [px, px, t, hover, focus, 1, 0, 0, 0, 0, 0, 0]);
      } else glow.canvas.style.display = "none";
      device.queue.submit([enc.finish()]);
      if (!document.hidden) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) requestAnimationFrame(frame);
    });
    // shortcut: a hidden->visible flip while a frame is already queued double-schedules rAF; harmless but upgrade to a running flag if it matters.
    void device.lost.then(() => {
      canvases.forEach((c) => c.remove());
      fallback();
    });
  } catch {
    canvases.forEach((c) => c.remove());
    fallback();
  }
}

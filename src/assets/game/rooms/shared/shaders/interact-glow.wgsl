// Uniforms (std140-compatible, 48 bytes): Params.resolution vec2f @ offset 0;
// time f32 @ 8; hover f32 @ 12; focus f32 @ 16; density f32 @ 20; pad vec2f @ 24;
// color vec4f @ 32 (16-byte alignment). bind: @group(0) @binding(0), var<uniform>.
// Soft emission, pulsing halo and noise-warped edge adapted from
// glsl-studies/vfx_palette/lib/01_arcane_slash_arc.glsl and volumes/lib/24_pulsating_dust_cavity.glsl.
struct Params {
  resolution: vec2f,
  time: f32,
  hover: f32,
  focus: f32,
  density: f32,
  pad: vec2f,
  color: vec4f,
};
@group(0) @binding(0) var<uniform> params: Params;

struct VertexOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};
@vertex fn vertexMain(@builtin(vertex_index) index: u32) -> VertexOut {
  var points = array<vec2f, 3>(vec2f(-1., -1.), vec2f(3., -1.), vec2f(-1., 3.));
  var out: VertexOut;
  out.position = vec4f(points[index], 0., 1.);
  out.uv = points[index] * .5 + .5;
  return out;
}
fn hash(p: vec2f) -> f32 {
  var p3 = fract(vec3f(p.x, p.y, p.x) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  var f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2f(1., 0.)), f.x),
             mix(hash(i + vec2f(0., 1.)), hash(i + vec2f(1., 1.)), f.x), f.y);
}
@fragment fn fragmentMain(in: VertexOut) -> @location(0) vec4f {
  let uv = (2. * in.position.xy - params.resolution) / min(params.resolution.x, params.resolution.y);
  let intensity = max(params.hover, params.focus);
  let pulse = .88 + .12 * cos(6.2831853 * fract(params.time / 3.));
  let warp = noise(uv * 5. + vec2f(params.time * .08, 0.)) - .5;
  let d = length(uv) + .035 * warp;
  let halo = exp(-9. * d * d) * pulse;
  let rim = exp(-90. * abs(d - .62));
  var color = params.color.rgb;
  if (params.color.a == 0.) { color = vec3f(1., .72, .28); }
  let alpha = intensity * clamp(halo * .62 + rim * .22, 0., 1.);
  return vec4f(color * (1. + halo * .35), alpha);
}

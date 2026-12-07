// Uniforms (std140-compatible, 48 bytes): Params.resolution vec2f @ offset 0;
// time f32 @ 8; hover f32 @ 12; focus f32 @ 16; density f32 @ 20; pad vec2f @ 24;
// color vec4f @ 32 (16-byte alignment). bind: @group(0) @binding(0), var<uniform>.
// Drifting depth motes, soft Gaussian profiles and warm transmission adapted from
// glsl-studies/volumes/lib/21_dust_sheet_echo.glsl and volumes/lib/00_common.glsl.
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
fn hash(p: vec2f) -> u32 {
  let cell = vec2u(vec2i(floor(p)));
  var h = ((cell.x + 731u) * 15485863u) ^ ((cell.y + 1871u) * 32452843u);
  h = (h ^ (h >> 13u)) * 49979687u;
  return (h ^ (h >> 16u)) >> 8u;
}
fn random(p: vec2f) -> f32 { return f32(hash(p)) / 16777216.; }

@fragment fn fragmentMain(in: VertexOut) -> @location(0) vec4f {
  let uv = in.position.xy / params.resolution;
  var density = params.density;
  if (density == 0.) { density = 1.; }
  var color = params.color.rgb;
  if (params.color.a == 0.) { color = vec3f(1., .76, .43); }
  var motes = vec3f(0.);
  var alpha = 0.;
  for (var i = 0; i < 12; i++) {
    let fi = f32(i);
    let depth = random(vec2f(fi, 7.));
    let speed = mix(.012, .035, depth);
    var center = vec2f(random(vec2f(fi, 2.)), fract(random(vec2f(fi, 4.)) + params.time * speed));
    center.x += .025 * sin(params.time * .45 + fi * 2.1);
    let d = (uv - center) * params.resolution / min(params.resolution.x, params.resolution.y);
    let radius = mix(.003, .009, depth);
    let mote = exp(-dot(d, d) / (radius * radius));
    let twinkle = .65 + .35 * sin(params.time * 1.3 + fi * 3.7);
    let weight = mote * twinkle * mix(.25, .8, depth) * density;
    motes += color * weight;
    alpha += weight;
  }
  return vec4f(motes, clamp(alpha, 0., .65));
}

// Uniforms (std140-compatible, 48 bytes): Params.resolution vec2f @ offset 0;
// time f32 @ 8; hover f32 @ 12; focus f32 @ 16; density f32 @ 20; pad vec2f @ 24;
// color vec4f @ 32 (16-byte alignment). bind: @group(0) @binding(0), var<uniform>.
// Techniques adapted from glsl-studies/textiles/lib/19_needle_felt_barbed_entanglement.glsl
// and wear/lib/02_contact_wear_on_handled_high_spots.glsl: fbm, rotated octaves, warm studio light.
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
fn fbm(p0: vec2f) -> f32 {
  var p = p0;
  var sum = 0.;
  var amplitude = .52;
  let turn = mat2x2f(.8, .6, -.6, .8);
  for (var i = 0; i < 4; i++) {
    sum += amplitude * noise(p);
    p = turn * p * 2.03 + vec2f(11.7, 6.1);
    amplitude *= .48;
  }
  return sum;
}

@fragment fn fragmentMain(in: VertexOut) -> @location(0) vec4f {
  let uv = (2. * in.position.xy - params.resolution) / min(params.resolution.x, params.resolution.y);
  let warp = vec2f(fbm(uv * 3.2), fbm(uv * 3.2 + 9.4));
  let p = uv + .16 * (warp - .5);
  let loft = fbm(p * 7.);
  let fibers = noise(vec2f(p.x * 190., p.y * 34. + loft * 18.));
  let crossFibers = noise(vec2f(p.x * 38., p.y * 175.));
  let height = .68 * loft + .2 * fibers + .12 * crossFibers;
  let normal = normalize(vec3f(-dpdx(height) * 34., -dpdy(height) * 34., 1.));
  let light = normalize(vec3f(-.65, .72, 1.));
  let diffuse = .58 + .42 * max(dot(normal, light), 0.);
  let sheen = pow(max(dot(reflect(-light, normal), vec3f(0., 0., 1.)), 0.), 18.);
  var base = params.color.rgb;
  if (params.color.a == 0.) { base = vec3f(.52, .29, .16); }
  var color = base * diffuse * (.82 + .3 * height);
  color += vec3f(.32, .20, .10) * sheen + .025 * (fibers - .5);
  return vec4f(color, 1.);
}

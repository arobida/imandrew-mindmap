// Steep parallax: walk from the nearest layer back and stop at the first surface the ray meets,
// so near furniture slides over (and hides) the wall behind it. Depth: 1 = near, 0 = far.
// Then light it from the same depth map: normals from its slope, a soft warm light at `light`
// (room UV, follows the pointer) and contact shadow where a surface sits below its surroundings.
struct Params {
  off: vec2f,   // how far the nearest surface shifts, in UV
  light: vec2f, // light position in room UV
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var color: texture_2d<f32>;
@group(0) @binding(3) var depth: texture_2d<f32>;

fn d(uv: vec2f) -> f32 {
  return textureSampleLevel(depth, samp, uv, 0.0).x;
}

@fragment fn fs_main(@location(0) base: vec2f) -> @location(0) vec4f {
  let n = 24.0;
  var uv = base;
  for (var i = 0.0; i < n; i += 1.0) {
    let h = 1.0 - i / n;
    uv = base - params.off * (h - 0.5);
    if (d(uv) >= h) { break; }
  }
  uv = clamp(uv, vec2f(0.0), vec2f(1.0));
  let albedo = textureSampleLevel(color, samp, uv, 0.0).rgb;

  // Normal from the depth slope, measured 2 texels apart (depth is in 0..1 across the room).
  let px = 2.0 / vec2f(textureDimensions(depth));
  let z = d(uv);
  let dx = d(uv - vec2f(px.x, 0.0)) - d(uv + vec2f(px.x, 0.0));
  let dy = d(uv - vec2f(0.0, px.y)) - d(uv + vec2f(0.0, px.y));
  let normal = normalize(vec3f(dx * 60.0, dy * 60.0, 1.0));

  // A light hanging in front of the room; nearer surfaces are closer to it.
  let toLight = vec3f(params.light - uv, 0.45 - 0.3 * z);
  let dist = length(toLight.xy);
  let diffuse = max(dot(normal, normalize(toLight)), 0.0) / (1.0 + 3.0 * dist * dist);

  // Contact shadow: darker where this point is deeper than the ring around it.
  let r = 10.0 * px;
  let ring = (d(uv + vec2f(r.x, 0.0)) + d(uv - vec2f(r.x, 0.0)) + d(uv + vec2f(0.0, r.y)) + d(uv - vec2f(0.0, r.y))) * 0.25;
  let ao = clamp(1.0 - (ring - z) * 3.0, 0.7, 1.0);

  // Keep the painting's own light: modulate gently around 1.0, warm-tinted.
  let lit = albedo * ao * (0.86 + 0.42 * diffuse * vec3f(1.0, 0.9, 0.75));
  return vec4f(lit, 1.0);
}

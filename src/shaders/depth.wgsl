// Steep parallax: walk from the nearest layer back and stop at the first surface the ray meets,
// so near furniture slides over (and hides) the wall behind it. Depth: 1 = near, 0 = far.
struct Params { off: vec2f } // how far the nearest surface shifts, in UV

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var color: texture_2d<f32>;
@group(0) @binding(3) var depth: texture_2d<f32>;

@fragment fn fs_main(@location(0) base: vec2f) -> @location(0) vec4f {
  let n = 24.0;
  var uv = base;
  for (var i = 0.0; i < n; i += 1.0) {
    let h = 1.0 - i / n;
    uv = base - params.off * (h - 0.5);
    if (textureSampleLevel(depth, samp, uv, 0.0).x >= h) { break; }
  }
  return textureSampleLevel(color, samp, clamp(uv, vec2f(0.0), vec2f(1.0)), 0.0);
}

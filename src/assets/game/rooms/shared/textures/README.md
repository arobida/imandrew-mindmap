# Miniature room raster materials

Handcrafted stop-motion material assets, generated with the built-in image tool on 2026-12-07. Art direction follows `src/assets/style-examples/`: tactile felt, paper, carved timber, hand-smoothed clay, and soft warm practical light.

## Inventory

Paths below are relative to this directory. All files are PNGs.

| File                        | Pixels      | Intended shader / prop use                                                                                                                                                                 |
| --------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `felt-basecolor.png`        | 1024 × 1024 | Optional raster surface for `felt-texture.wgsl`; cloth/felt areas, book covers, miniature fabric props. Warm taupe, tint as needed.                                                        |
| `felt-height.png`           | 1024 × 1024 | Grayscale felt relief for bump / normal derivation.                                                                                                                                        |
| `kraft-paper-basecolor.png` | 1024 × 1024 | `about/objects/envelope.svg`, `storybook.svg`, both résumé scrolls, recruiter paperwork, popcorn carton.                                                                                   |
| `kraft-paper-height.png`    | 1024 × 1024 | Grayscale paper fiber relief for those paper surfaces.                                                                                                                                     |
| `carved-wood-basecolor.png` | 1024 × 1024 | Shared `sign.svg`, about desk/nameplate, career desks, project workbench/crates, family bench/photo frames, hobbies travel frame. Grain runs vertically; rotate UVs for horizontal boards. |
| `carved-wood-height.png`    | 1024 × 1024 | Grayscale carved grain relief for timber props.                                                                                                                                            |
| `clay-basecolor.png`        | 1024 × 1024 | Family keepsake figures, sculpted decorative props, tools Apple/Swift sculpture, popcorn kernels; tint to suit each surface.                                                               |
| `clay-height.png`           | 1024 × 1024 | Grayscale hand-smoothed clay / tooling relief.                                                                                                                                             |
| `soft-noise.png`            | 512 × 512   | Optional sampled perturbation for `interact-glow.wgsl`, felt variation, or dust distribution in `dust-motes.wgsl`.                                                                         |
| `dust-bokeh.png`            | 128 × 128   | Optional particle sprite for `dust-motes.wgsl`: white RGB, soft alpha falloff, transparent perimeter; tint warm in the renderer.                                                           |
| `warm-vignette.png`         | 1920 × 1080 | Whole-stage warm lighting for the canvas in `../stage.json`; opaque RGB, use a low-opacity soft-light or multiply composite. Not tileable.                                                 |
| `../../../dad-cutout.png`   | 1024 × 1536 | Andrew character on the room stage.                                                                                                                                                        |
| `../../../david-cutout.png` | 1024 × 1536 | David character / optional family composition.                                                                                                                                             |
| `../../../ethan-cutout.png` | 1024 × 1536 | Ethan character / optional family composition.                                                                                                                                             |

## Integration status

Inspected all six room manifests, their object SVGs, shared SVGs, `stage.json`, and the three WGSL shaders. Room manifests reference existing SVG props and the shared stage; no missing raster references were found. SVG materials currently use embedded gradients and procedural SVG filters, with no external image inputs. Each WGSL shader currently binds only its `Params` uniform at group 0 / binding 0: there are **no texture or sampler bindings**. These raster assets are optional inputs for a later integration, not already-wired shader dependencies. No SVG, WGSL, or JSON files were edited for this handoff.

Use repeat addressing for the nine tileable material/noise images and clamp-to-edge for the particle/vignette. Read base colors as sRGB; read grayscale height/noise as linear data (`r8unorm` or equivalent). Height maps are stylized relief guides, not calibrated displacement or RGB tangent-space normal maps; white means raised, black recessed. Derive normals using wrapped neighboring samples and a modest strength. Keep material UV scales consistent between each base/height pair.

The original `dad.png`, `david.png`, and `ethan.png` already contain real transparency rather than a baked white background. Their `*-cutout.png` versions are byte-identical copies preserving the existing silhouette, hair, antialiasing, canvas, and character scale. Originals are retained.

## Generation and finishing

Prompt set: separate full-frame, orthographic, evenly lit, seamless material scans of (1) warm taupe needle-felt wool with matted fibers, (2) honey-brown recycled kraft paper with fine fibers and flecks, (3) honey-walnut timber with vertical hand-carved grain, and (4) muted terracotta clay with shallow pores, fingerprints, and tooling. No objects, text, borders, perspective, vignette, or cast shadows. The felt generation used `IMG_0108.JPG` as a style reference; all three local style examples were visually inspected.

Each grayscale companion was generated by editing its corresponding base texture, requesting the same surface layout with raised features lighter and recesses darker. Additional prompts requested soft neutral multiscale noise, one white Gaussian dust/bokeh mote on genuine transparency, and a smooth landscape amber-to-warm-brown lighting vignette. All artwork originated with the built-in image tool, not procedural substitute artwork.

With explicit user approval, local export processing resized to the specified dimensions, neutralized height/noise channels, retained the particle's generated alpha while making its RGB white, and blended opposite tile borders across a smooth band (1/16 of tile width). Interiors retain generated detail; the outermost opposite rows/columns are exactly equal after quantization. Grayscale companions are approximate stylized maps; no physical height calibration or pixel-perfect material reconstruction is claimed.

## Verification

- Exact dimensions checked for all 14 delivered PNGs.
- All nine tileable images: maximum opposite-edge pixel difference **0** horizontally and vertically, including corners.
- All four height maps and soft noise: neutral grayscale, equal R/G/B when decoded to RGB.
- Particle: white RGB, transparent perimeter, nonzero soft alpha ramp.
- All three cutouts: both fully transparent and fully opaque pixels, plus partial alpha at edges; `sips -g hasAlpha` reports **yes**. Original/cutout byte equality checked.
- Protected SVG/WGSL/JSON files and original character PNG hashes checked against the pre-generation snapshot.
- Texture contact sheet and 2 × 2 material repeats visually inspected. Runtime shader integration was not tested; assets are not wired in this task.

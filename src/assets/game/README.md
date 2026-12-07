# Handcrafted game assets

Generated with the built-in image generation tool. Original modern character designs with sculpted clay faces and hair, stitched felt clothing, paper details, and warm miniature-set lighting; no Kubo characters or costumes were copied.

## Files and references

| File                   | Contents                                                                           | Likeness sources (relative to `src/assets/`)                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `dad.png`              | Andrew; full body, right-facing three-quarter game pose, charcoal overshirt        | `photos/August 22, 2024/IMG_3169.heic` (left); `photos/Mount Lebanon, June 14, 2024/IMG_2636.heic` (right)         |
| `david.png`            | David; longer curls, teal shirt, full body, right-facing three-quarter game pose   | `photos/Mount Lebanon, June 14, 2024/IMG_2636.heic` (left); `photos/August 22, 2024/IMG_3169.heic` (center)        |
| `ethan.png`            | Ethan; shorter curls, ochre shirt, full body, right-facing three-quarter game pose | `photos/Mount Lebanon, June 14, 2024/IMG_2640.heic` (right); `photos/August 22, 2024/IMG_3169.heic` (right)        |
| `level-background.png` | Connected About → Projects → Career → Tools → Family → Hobbies house set           | No likeness photos; room contents follow `src/assets/site-script.md`, section 4, and the requested six-room layout |

All three sprites use 1024 × 1536 RGBA canvases with transparent backgrounds, matching material treatment and camera direction, and natural adult/child height differences. Preserve their canvas padding when placing them together. They are single poses, not animation sheets.

The background is 2172 × 512 pixels (approximately 4.24:1). A wider image-tool refinement preserved the room contents; `sips` trimmed its generated top/bottom letterboxing without resizing the artwork.

## Style references

- `style-examples/IMG_0108.JPG`: sculpted hair/face and coarse woven clothing; primary David style reference.
- `style-examples/IMG_0109.JPG`: sculpted curls, face, and stitched clothing; primary Ethan style reference.
- `style-examples/IMG_0121.JPG`: adult clay face, beard, and textile treatment; primary Andrew style reference.
- All three style images informed the house background. The Andrew sprite also served as the consistency reference for both boys.

The HEIC photographs were converted with `sips -s format jpeg` into `/tmp/mindmap-refs/` for inspection and generation inputs; source photographs were left intact. David/longer hair and Ethan/shorter curls were confirmed by Andrew.

## Generation prompt set

- **Andrew:** one original modern stop-motion father sprite; preserve Andrew's short dark curls, olive skin, brown eyes and trimmed beard; clay face, felt charcoal overshirt, navy tee, earth trousers; full body facing right with a slight three-quarter face; warm amber lighting; transparent background.
- **David:** preserve the longer-haired son's loose brown curls, brown eyes and youthful oval face; teal stitched shirt, navy trousers, cloth sneakers; match Andrew's miniature materials, camera and lighting; full body facing right; transparent background and smaller child scale.
- **Ethan:** preserve the shorter-haired son's tight dark curls, brown eyes and playful smile; ochre stitched shirt, slate trousers, cloth sneakers; match Andrew's materials, camera and lighting; full body facing right; transparent background and smaller child scale.
- **House:** approximately 4:1, straight-on handcrafted miniature house cross-section with six connected rooms and a continuous floor. Exact room signs: About, Projects, Career, Tools, Family, Hobbies. About includes @theafr's developer/Marine/dad desk, story page and résumé/envelope; Projects has smcli, swift-pass, dibs and llmate terminal workbench props; Career has a Marine → Recruiter → Developer timeline, “12 years · 2 tours,” dog tags, folded flag, boots, recruiter desk, developer workstation and résumé scroll; Tools has a terminal card and Cloudflare/AWS, Swift, web and shell props; Family has a cozy room, park bench and father-and-baby keepsake; Hobbies has fitness, waterfront travel, movies, games and popcorn. Warm amber lighting, clay/felt/paper/wood textures; no standing characters.

## Verification scope

Assets are visually inspected and PNG dimensions/transparency checked. Game integration, animation, and runtime rendering are outside this asset-only delivery.

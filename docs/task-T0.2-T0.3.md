# T0.2 + T0.3 — rooms, props, characters (plan: docs/plan-2.5d-rooms.md)

Master is approved: src/assets/game/house/master.png, rects in rects.json.

## T0.2 rooms

For each of about, projects, career, tools, family, hobbies: crop master.png to its rect (magick), use the crop as the reference image and generate a repaint at 2x the crop size with IDENTICAL composition (same walls, doorways, floor line, window, furniture positions) — just more detail. Save `src/assets/game/rooms/<id>.png` (overwrite old). Then resize the result back over the crop and make sure edges match (composite check image to src/assets/game/house/check-rooms.png: master with each room pasted back in at its rect).

## T0.3 cutouts (transparent PNG, real alpha; same painted style & lighting)

Props `src/assets/game/rooms/<room>/props/<prop>.png`:

- about: storybook, envelope, resume, nameplate
- projects: smcli, swift-pass, dibs, llmate (labelled wooden tool crates)
- career: trunk (Marine footlocker), recruiter (box), developer (box), resume
- tools: terminal (laptop in vise), cloud, apple, web, shell (pegboard sections)
- family: photo-wall, projector (screen), father-baby (frame), boys-bench (frame)
- hobbies: theater (popcorn+controller), gym (kettlebell), beach-chair
  Characters `src/assets/game/characters/` — refs: src/assets/game/{dad,david,ethan}-cutout.png for likeness:
- dad-<room>.png for each room: about reading storybook at desk; projects hammering stud, pencil behind ear; career kneeling at trunk holding dog tags; tools at workbench with laptop; family on couch running projector; hobbies lifting.
- {david,ethan}-{run1,run2,jump,crouch}.png, same scale as dad.
  Also write `src/assets/game/house/placements.json`: for each room, suggested {x,y,w,h} in % of the room for each prop and for dad (feet at y+h), placed sensibly on the floor/walls of that room as seen in master.
  Verify alpha with `sips -g hasAlpha`. Print DONE.

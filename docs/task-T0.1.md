# T0.1 — master house + minimap (read docs/plan-2.5d-rooms.md first, sections "The house" and "Assets")

Generate with your image tool:

1. `src/assets/game/house/master.png` ~4096x2600: ONE cutaway dollhouse, front wall removed, straight-on elevation with mild perspective (a bit of each floor visible). Match the painted style of `src/assets/game/rooms/*.png` (use them as style refs).
   Layout (exactly): ground floor left→right: Tools garage workshop | Family living room | Hobbies wide rec room (theater, gym, glass doors → deck → beach outside right). Second floor: Projects unfinished addition (exposed studs) over garage | About bedroom | stair landing with stairs down. Attic under roof: Career, pull-down ladder from landing. Equal floor heights, equal wall thickness, doorways between About↔Projects, About↔landing, Family↔Tools, Family↔Hobbies, Family↔stairs.
   Rooms EMPTY of people and of these props: storybook, envelope, resume, nameplate, crates, trunk, boxes, terminal/laptop, pegboard tools, photo frames, projector screen, beach chair.
2. `src/assets/game/house/minimap.png`: flat-color simplified version, same framing/size ratio.
3. `src/assets/game/house/rects.json`: pixel rectangle {x,y,w,h} in master.png for each of: about, projects, career, tools, family, hobbies, stairs. Measure from the image.
   Write nothing else. Print DONE when finished.

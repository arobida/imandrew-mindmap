# T0.5 — validate WGSL

Install naga-cli if needed (`cargo install naga-cli` or brew). Validate `src/assets/game/rooms/shared/shaders/dust-motes.wgsl` and `interact-glow.wgsl` with `naga <file>`. Fix any errors minimally, keep the entry points and uniforms. Read src/fluid.ts to see how shaders are bound in this project. Print DONE + summary when both compile.

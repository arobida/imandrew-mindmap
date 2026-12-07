import { expect, test } from "vite-plus/test";
import { edges } from "./house.ts";
import { makeBoy, step } from "./boys.ts";

test("every move follows an edge", () => {
  const ok = new Set(edges.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const d = makeBoy("about-mid");
  const e = makeBoy("family-mid");
  const seen = new Set<string>();
  for (let i = 0; i < 20000; i++) {
    step(d, 0.1, rand);
    step(e, 0.1, rand, d.to);
    for (const s of [d, e]) {
      if (s.from !== s.to) expect(ok.has(`${s.from}|${s.to}`)).toBe(true);
      seen.add(s.to);
    }
  }
  expect(seen.size).toBeGreaterThan(10);
});

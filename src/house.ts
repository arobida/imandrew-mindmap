import placements from "./assets/game/house/placements.json" with { type: "json" };
import rects from "./assets/game/house/rects.json" with { type: "json" };
import { EMAIL, RESUME, img, jobs, meter, tools } from "./content.ts";

export const RECTS = rects;

export const HOUSE = { w: 4096, h: 2600 };
export const DAD_SHEET = "/game/characters/dad-sheet.webp";
// Frame order of DAD_SHEET, built by scripts/optimize-game-assets.sh.
export const DAD_IDLE_SHEET = "/game/characters/dad-idle-sheet.webp"; // 6-frame loop of the "about" pose
const DAD_FRAMES = ["about", "projects", "career", "tools", "family", "hobbies"];

type Box = { x: number; y: number; w: number; h: number };

export type Hotspot = {
  id: string;
  label: string;
  x: number; // % of room
  y: number;
  w: number;
  h: number;
  depth: number; // 0 (back floor line) .. 1 (front)
  prop: string; // image url
  panel: string; // HTML
  photos?: Photo[]; // real photos shown in frames instead of the painted prop
};

export type Photo = { src: string; w: number; h: number; alt: string };

// Real family photos (EXIF stripped, in public/photos). Each hotspot's box is resized to fit them.
const PHOTOS: Record<string, Photo[]> = {
  "boys-bench": [
    { src: "/photos/dad-and-boys.webp", w: 480, h: 640, alt: "Andrew with David and Ethan" },
  ],
  "father-baby": [
    { src: "/photos/father-baby.webp", w: 640, h: 480, alt: "Andrew in uniform holding his baby" },
  ],
  "photo-wall": [
    { src: "/photos/by-the-sea.webp", w: 480, h: 640, alt: "Andrew and his son by the sea" },
    { src: "/photos/little-ones.webp", w: 640, h: 360, alt: "Andrew with his two youngest" },
    { src: "/photos/yagur.webp", w: 480, h: 640, alt: "Andrew and his son at Yagur" },
  ],
};
export const GAP = 0.15; // gap between frames, as a fraction of frame height
const photoHtml = (ps: Photo[]) =>
  `<div class="photo-strip">${ps.map((p) => `<img src="${p.src}" alt="${p.alt}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async" />`).join("")}</div>`;

export type Room = {
  id: string;
  sign: string;
  title: string;
  sub: string;
  rect: { x: number; y: number; w: number; h: number };
  image: string;
  floor: { y0: number; y1: number }; // % of room height: back and front floor line
  dad: Box & { frame: number }; // % of room; box top-left, feet at y+h; frame in DAD_SHEET
  hotspots: Hotspot[];
};

// Back and front floor line per room, % of room height (measured from master.png).
const FLOORS: Record<keyof typeof RECTS, { y0: number; y1: number }> = {
  about: { y0: 86, y1: 97 },
  projects: { y0: 86, y1: 97 },
  career: { y0: 86, y1: 99 },
  stairs: { y0: 86, y1: 97 },
  tools: { y0: 80, y1: 98 },
  family: { y0: 82, y1: 98 },
  hobbies: { y0: 72, y1: 98 },
};

const room = (
  id: keyof typeof RECTS,
  sign: string,
  title: string,
  sub: string,
  hs: [string, string, string][], // id, label, panel
): Room => {
  const P = (placements as Record<string, Record<string, Box>>)[id];
  return {
    id,
    sign,
    title,
    sub,
    rect: RECTS[id],
    image: `/game/rooms/${id}.webp`,
    floor: FLOORS[id],
    dad: { frame: DAD_FRAMES.indexOf(id), ...P.dad },
    hotspots: hs.map(([hid, label, panel]) => {
      const photos = PHOTOS[hid];
      let { x, y, w, h } = P[hid];
      if (photos) {
        // Keep height and centre; width follows the photos' aspect ratios (room % units differ per axis).
        const r = RECTS[id];
        const ratio = photos.reduce((a, p) => a + p.w / p.h, 0) + GAP * (photos.length - 1);
        const nw = (h * r.h * ratio) / r.w;
        x += (w - nw) / 2;
        w = nw;
        panel = photoHtml(photos) + panel;
      }
      // Depth from feet (y+h): lower on screen = in front.
      return {
        id: hid,
        label,
        x,
        y,
        w,
        h,
        depth: (y + h) / 100,
        prop: `/game/rooms/${id}/props/${hid}.webp`,
        panel,
        photos,
      };
    }),
  };
};

const toolCard = ([n, s, c, d]: string[]) =>
  `<article class="card"><h3>${n} <small>${s}</small></h3><code>$ ${c}</code><p>${d}</p><a href="https://github.com/arobida/${n}" target="_blank" rel="noopener">View ${n} on GitHub →</a></article>`;

const job = ([p, r, d, h]: string[]) =>
  `<div class="job"><time>${p}</time><h3>${r}</h3><p>${d}</p>${h === "meter" ? meter : h ? `<span class="badge">${h}</span>` : ""}</div>`;

export const rooms: Room[] = [
  room(
    "about",
    "@theafr",
    "Solo developer in Israel",
    "I build web apps, cloud services and native Apple software.",
    [
      [
        "storybook",
        "From Glitch to Glory",
        `${img("From Glitch to Glory", "/art/glitch-to-glory.png")}<p>I like small systems, fast interfaces and software that earns its place in your day. I handle the work from first sketch to deployment.</p>`,
      ],
      [
        "envelope",
        "Email me",
        `<p class="big">Want to talk?</p><div class="actions"><a class="btn" href="mailto:${EMAIL}">Email me</a><a class="btn ghost" href="${RESUME}" target="_blank" rel="noopener">Read my résumé</a></div>`,
      ],
      [
        "resume",
        "Résumé",
        `<div class="actions"><a class="btn ghost" href="${RESUME}" target="_blank" rel="noopener">Read my résumé</a></div>`,
      ],
      [
        "nameplate",
        "@theafr",
        `${img("Stylized portrait of Andrew Robida", "/art/developer-avatar.png")}<p class="profile">Andrew Robida, <b>@theafr</b></p><p>I'm Andrew, a solo developer, Marine veteran and dad. I turn tangled problems into tools people can actually use.</p>`,
      ],
    ],
  ),
  room(
    "projects",
    "GitHub",
    "Four command-line tools",
    "All open source on GitHub.",
    tools.map((t): [string, string, string] => [t[0], t[0], toolCard(t)]),
  ),
  room(
    "career",
    "Career",
    "Marine, recruiter, developer",
    "Twelve years in the Marine Corps, then recruiting, then software.",
    [
      ["trunk", "U.S. Marine Corps", job(jobs[4])],
      ["recruiter", "Technical recruiter", job(jobs[3])],
      ["developer", "Developer", [jobs[0], jobs[1], jobs[2]].map(job).join("")],
      [
        "resume",
        "Résumé",
        `<p class="big">The whole climb, on paper.</p><div class="actions"><a class="btn" href="${RESUME}" target="_blank" rel="noopener">Download résumé (PDF)</a></div>`,
      ],
    ],
  ),
  room(
    "tools",
    "Terminal",
    "What I build with",
    "Mostly TypeScript and Swift, on Cloudflare, AWS and Apple platforms.",
    [
      [
        "terminal",
        "stack --summary",
        `<div class="termcard"><header>andrew@palace</header><pre>› stack --summary
edge    Cloudflare Workers, Hono, AWS Lambda, SST, Redis
apple   Swift, SwiftUI, Core ML
web     React, Next.js, Astro, TypeScript
shell   Bun, Deno, Bash, custom CLIs</pre></div>`,
      ],
      [
        "cloud",
        "Cloud services",
        `<h3>Cloud services</h3><p>Event-driven services, caching, and automation that removes repetitive work.</p>`,
      ],
      [
        "apple",
        "Apple platforms",
        `<h3>Apple platforms</h3><p>Native iOS and macOS apps. On-device intelligence is the part that interests me most.</p>`,
      ],
      [
        "web",
        "Web front ends",
        `<h3>Web front ends</h3><p>I treat page speed as a design decision as much as an engineering one.</p>`,
      ],
      [
        "shell",
        "Command line",
        `<h3>Command line</h3><p>If something interrupts me often enough, I build a small tool for it.</p>`,
      ],
    ],
  ),
  room("family", "Dad", "Dad to David, Ethan and Zoe", "Husband to Yafit.", [
    ["photo-wall", "Family", `<h3>Dad to David, Ethan and Zoe</h3><p>Husband to Yafit.</p>`],
    ["projector", "Home movies", img("Home movie night")],
    [
      "father-baby",
      "Father and baby",
      `<p class="big">Family is the center everything else circles around.</p>`,
    ],
    ["boys-bench", "Two boys on a bench", ""],
  ]),
  room("hobbies", "Stay sharp", "Outside the editor", "Fitness, travel, movies and games.", [
    [
      "theater",
      "Movies and games",
      `${img("Popcorn at the movies", "/art/movie-night.png")}<h3>Movies and games</h3><p>Movies, games, good food and an idea to tinker with. Not every interest needs a deliverable.</p>`,
    ],
    [
      "gym",
      "Fitness",
      `${img("Andrew at his desk", "/art/developer-at-desk.png")}<h3>Fitness</h3><p>Training resets my head and builds discipline that carries into everything else.</p>`,
    ],
    [
      "beach-chair",
      "Travel",
      `<h3>Travel</h3><p>Time around the water and family trips are always welcome. New places change how I see things.</p>`,
    ],
  ]),
];

// Floor points for the boys, in world px. `room` may be "stairs" (not a Room).
export type Node = { id: string; room: keyof typeof RECTS; x: number; y: number };

// Floor y (feet) per storey, measured on master.png.
const FLOOR1 = 2370;
const FLOOR2 = 1545;
const FLOOR3 = 820;

export const nodes: Node[] = [
  { id: "projects-w", room: "projects", x: 450, y: FLOOR2 },
  { id: "projects-door", room: "projects", x: 880, y: FLOOR2 },
  { id: "about-door-w", room: "about", x: 1040, y: FLOOR2 },
  { id: "about-mid", room: "about", x: 1480, y: FLOOR2 },
  { id: "about-door-e", room: "about", x: 1900, y: FLOOR2 },
  { id: "landing", room: "stairs", x: 2070, y: FLOOR2 },
  { id: "ladder-foot", room: "stairs", x: 2140, y: FLOOR2 },
  { id: "stairs-top", room: "stairs", x: 2240, y: FLOOR2 },
  { id: "ladder-top", room: "career", x: 2140, y: FLOOR3 },
  { id: "career-mid", room: "career", x: 1400, y: FLOOR3 },
  { id: "career-w", room: "career", x: 500, y: FLOOR3 },
  { id: "stairs-bottom", room: "family", x: 1780, y: 2300 },
  { id: "family-w", room: "family", x: 1060, y: FLOOR1 },
  { id: "family-mid", room: "family", x: 1450, y: FLOOR1 },
  { id: "family-e", room: "family", x: 1960, y: FLOOR1 },
  { id: "hobbies-w", room: "hobbies", x: 2200, y: FLOOR1 },
  { id: "hobbies-mid", room: "hobbies", x: 3000, y: FLOOR1 },
  { id: "hobbies-e", room: "hobbies", x: 3500, y: FLOOR1 },
  { id: "tools-door", room: "tools", x: 860, y: FLOOR1 },
  { id: "tools-w", room: "tools", x: 450, y: FLOOR1 },
];

export const edges: [string, string][] = [
  ["projects-w", "projects-door"],
  ["projects-door", "about-door-w"],
  ["about-door-w", "about-mid"],
  ["about-mid", "about-door-e"],
  ["about-door-e", "landing"],
  ["landing", "ladder-foot"],
  ["ladder-foot", "stairs-top"],
  ["stairs-top", "stairs-bottom"],
  ["ladder-foot", "ladder-top"],
  ["ladder-top", "career-mid"],
  ["career-mid", "career-w"],
  ["tools-w", "tools-door"],
  ["tools-door", "family-w"],
  ["family-w", "family-mid"],
  ["family-mid", "stairs-bottom"],
  ["stairs-bottom", "family-e"],
  ["family-e", "hobbies-w"],
  ["hobbies-w", "hobbies-mid"],
  ["hobbies-mid", "hobbies-e"],
];

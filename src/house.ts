import type { Room } from "./types.ts";

/**
 * The house. `hotspots` are placed by hand-tuned % coords over each painted
 * room; `dad.node`/`nodes`/`edges` are the walk graph on the floor plane.
 * Coordinates are room-local percentages so rooms scale independently.
 */

export type Hotspot = {
  id: string;
  label: string;
  /** room-local % position of the marker */
  x: number;
  y: number;
  /** floor node dad walks to when clicked */
  node: string;
  /** key into content */
  content: string;
};

export const rooms: Room[] = [
  {
    id: "about",
    name: "About",
    floor: 2,
    span: [0, 33],
    bg: "/game/rooms/about/bg.webp",
    dad: { node: "about-center", pose: "/game/characters/dad-wave.webp" },
    nodes: {
      "about-door": { x: 18, y: 79 },
      "about-center": { x: 50, y: 78 },
      "about-desk": { x: 79, y: 77 },
    },
    hotspots: [
      { id: "hello", label: "Hello", x: 24, y: 40, node: "about-door", content: "hello" },
      { id: "name", label: "Name", x: 52, y: 34, node: "about-center", content: "name" },
      { id: "role", label: "Role", x: 78, y: 40, node: "about-desk", content: "role" },
      { id: "story", label: "Story", x: 55, y: 61, node: "about-center", content: "story" },
    ],
  },
  {
    id: "projects",
    name: "Projects",
    floor: 2,
    span: [33, 66],
    bg: "/game/rooms/projects/bg.webp",
    dad: { node: "proj-center", pose: "/game/characters/dad-point.webp" },
    nodes: {
      "proj-left": { x: 18, y: 79 },
      "proj-center": { x: 50, y: 78 },
      "proj-right": { x: 82, y: 79 },
    },
    hotspots: [
      { id: "smcli", label: "smcli", x: 18, y: 40, node: "proj-left", content: "proj.smcli" },
      { id: "swift-pass", label: "Swift Pass", x: 41, y: 58, node: "proj-center", content: "proj.swift-pass" },
      { id: "dibs", label: "Dibs", x: 63, y: 40, node: "proj-right", content: "proj.dibs" },
      { id: "llmate", label: "LLMate", x: 82, y: 59, node: "proj-right", content: "proj.llmate" },
    ],
  },
  {
    id: "career",
    name: "Career",
    floor: 2,
    span: [66, 100],
    bg: "/game/rooms/career/bg.webp",
    dad: { node: "career-center", pose: "/game/characters/dad-stand.webp" },
    nodes: {
      "career-left": { x: 20, y: 79 },
      "career-center": { x: 50, y: 78 },
      "career-right": { x: 80, y: 79 },
    },
    hotspots: [
      { id: "resume", label: "Résumé", x: 22, y: 40, node: "career-left", content: "career.resume" },
      { id: "recruiter", label: "Recruiter", x: 50, y: 34, node: "career-center", content: "career.recruiter" },
      { id: "developer", label: "Developer", x: 79, y: 40, node: "career-right", content: "career.developer" },
      { id: "trunk", label: "Trunk", x: 50, y: 64, node: "career-center", content: "career.trunk" },
    ],
  },
  {
    id: "tools",
    name: "Tools",
    floor: 1,
    span: [0, 33],
    bg: "/game/rooms/tools/bg.webp",
    dad: { node: "tools-center", pose: "/game/characters/dad-type.webp" },
    nodes: {
      "tools-left": { x: 18, y: 79 },
      "tools-center": { x: 50, y: 78 },
      "tools-right": { x: 82, y: 79 },
    },
    hotspots: [
      { id: "terminal", label: "Terminal", x: 18, y: 42, node: "tools-left", content: "tools.terminal" },
      { id: "editor", label: "Editor", x: 38, y: 58, node: "tools-center", content: "tools.editor" },
      { id: "cloud", label: "Cloud", x: 58, y: 36, node: "tools-center", content: "tools.cloud" },
      { id: "apple", label: "Apple", x: 78, y: 42, node: "tools-right", content: "tools.apple" },
      { id: "web", label: "Web", x: 88, y: 62, node: "tools-right", content: "tools.web" },
      { id: "shell", label: "Shell", x: 46, y: 74, node: "tools-center", content: "tools.shell" },
    ],
  },
  {
    id: "family",
    name: "Family",
    floor: 1,
    span: [33, 66],
    bg: "/game/rooms/family/bg.webp",
    dad: { node: "family-center", pose: "/game/characters/dad-kids.webp" },
    nodes: {
      "family-left": { x: 20, y: 79 },
      "family-center": { x: 50, y: 78 },
      "family-right": { x: 80, y: 79 },
    },
    hotspots: [
      { id: "photo-wall", label: "Photos", x: 21, y: 37, node: "family-left", content: "family.photos", photos: true },
      { id: "father-baby", label: "Father & baby", x: 48, y: 42, node: "family-center", content: "family.father-baby", photos: true },
      { id: "projector", label: "Movie night", x: 75, y: 40, node: "family-right", content: "family.projector" },
      { id: "boys-bench", label: "The boys", x: 50, y: 68, node: "family-center", content: "family.boys-bench", photos: true },
    ],
  },
  {
    id: "hobbies",
    name: "Hobbies",
    floor: 1,
    span: [66, 100],
    bg: "/game/rooms/hobbies/bg.webp",
    dad: { node: "hobby-center", pose: "/game/characters/dad-stand.webp" },
    nodes: {
      "hobby-left": { x: 20, y: 79 },
      "hobby-center": { x: 50, y: 78 },
      "hobby-right": { x: 80, y: 79 },
    },
    hotspots: [
      { id: "theater", label: "Theater", x: 21, y: 42, node: "hobby-left", content: "hobby.theater" },
      { id: "gym", label: "Gym", x: 50, y: 40, node: "hobby-center", content: "hobby.gym" },
      { id: "beach-chair", label: "Beach", x: 79, y: 58, node: "hobby-right", content: "hobby.beach" },
    ],
  },
];

export type Edge = [string, string];

/** Walk graph edges (per-room, node ids are unique across rooms). */
export const edges: Edge[] = [
  ["about-door", "about-center"],
  ["about-center", "about-desk"],
  ["proj-left", "proj-center"],
  ["proj-center", "proj-right"],
  ["career-left", "career-center"],
  ["career-center", "career-right"],
  ["tools-left", "tools-center"],
  ["tools-center", "tools-right"],
  ["family-left", "family-center"],
  ["family-center", "family-right"],
  ["hobby-left", "hobby-center"],
  ["hobby-center", "hobby-right"],
];

export const nodes = rooms.flatMap((r) =>
  Object.entries(r.nodes).map(([id, p]) => ({ id, room: r.id, ...p })),
);

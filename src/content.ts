// All visible copy, from src/assets/site-copy.md. Image slots are placeholders until real media arrives.
export const EMAIL = "afrobida@gmail.com";
export const RESUME = "/andrew-robida-resume.pdf";

// Pass src once real art exists; without it the slot stays a labelled placeholder.
export const img = (label: string, src?: string) =>
  src
    ? `<figure class="media art"><img src="${src}" alt="${label}" loading="lazy" decoding="async" /></figure>`
    : `<figure class="media" data-slot="${label}"><span>${label}</span></figure>`;

export const tools = [
  [
    "smcli",
    "Rust, SQLite, on-device AI",
    'smcli search "cloudflare deploy" --semantic',
    "Searches your shell history with the context native history misses: directory, duration, exit code and session. Keyword and semantic ranking both run on your Mac.",
  ],
  [
    "swift-pass",
    "Swift, Apple Keychain",
    "swift-pass list --scope prod",
    "Stores and retrieves secrets from the Apple Keychain, sorted into scopes. Includes an interactive interface and a doctor command for diagnostics.",
  ],
  [
    "dibs",
    "TypeScript, CLI and MCP",
    "dibs claim task-14 --agent worker",
    "A shared task store for coding agents. Agents claim work and track blockers through a store that lives in the project.",
  ],
  [
    "llmate",
    "Deno, published on JSR",
    "llmate . --copy",
    "Turns a codebase into context you can paste into an LLM.",
  ],
];

export const jobs = [
  [
    "2023–2024",
    "Product engineer, ADZZ",
    "Built event-driven systems across Cloudflare and AWS, joining subscriber capture, validation, geolocation, and real-time updates.",
    "30+ domains, 200,000+ subscribers",
  ],
  [
    "2019–present",
    "Freelance web developer",
    "Performance, automation and front-end work. I repaired more than 2,000 broken URLs on one site and raised another's Lighthouse performance score from 55 to 84.",
    "meter",
  ],
  [
    "2017–2018",
    "Front-end developer, Lendit",
    "Built the responsive front end for a peer-to-peer rental platform and worked with senior engineers to connect it to the API.",
    "",
  ],
  [
    "2016–2019",
    "Technical recruiter, KES Recruiting",
    "Recruited for defense and engineering roles and brought in a new applicant tracking system.",
    "Yearly system cost cut from $30,000 to under $20,000",
  ],
  [
    "2004–2016",
    "U.S. Marine Corps",
    "Logistics, management and recruiting, with combat tours in Afghanistan and Iraq.",
    "12 years, 2 combat tours",
  ],
];

export const meter = `<div class="meter" role="img" aria-label="Lighthouse performance score improved from 55 to 84"><span style="--from:55%;--to:84%"></span><b>55 → 84</b></div>`;

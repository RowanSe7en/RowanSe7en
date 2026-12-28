import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import sharp from "sharp";
import * as SimpleIcons from "simple-icons";

const ROOT = process.cwd();
const CONFIG = JSON.parse(
  await fs.readFile(path.join(ROOT, "config.json"), "utf8")
);
const OUT = path.join(ROOT, "assets", "generated");
const API = "https://api.github.com";
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";

const C = {
  bg: "#0d1117",
  panel: "#161b22",
  border: "#30363d",
  text: "#e6edf3",
  muted: "#8b949e",
  green: ["#0e4429", "#006d32", "#26a641", "#39d353"],
  accent: "#39d353"
};

const esc = (value = "") => String(value).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
}[c]));

const safe = (value) => esc(value).replace(/\n/g, " ");
const svg = (width, height, body) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${width}"
 height="${height}" viewBox="0 0 ${width} ${height}">
 <defs>
  <style>
   text { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
   .title { fill:${C.text}; font-size:18px; font-weight:700; }
   .muted { fill:${C.muted}; font-size:11px; }
   .label { fill:${C.muted}; font-size:10px; }
   .value { fill:${C.text}; font-size:23px; font-weight:700; }
   .card { fill:${C.panel}; stroke:${C.border}; }
  </style>
 </defs>
 ${body}
</svg>`;

async function write(name, content) {
  await fs.writeFile(path.join(OUT, name), content.trim() + "\n");
}

async function github(endpoint) {
  const response = await fetch(`${API}${endpoint}`, {
    headers: {
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(TOKEN ? { "Authorization": `Bearer ${TOKEN}` } : {})
    }
  });
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status}: ${endpoint}`);
  }
  return response.json();
}

async function graphql(query) {
  if (!TOKEN) return null;
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${TOKEN}`
    },
    body: JSON.stringify({ query })
  });
  if (!response.ok) return null;
  const data = await response.json();
  if (data.errors) return null;
  return data.data;
}

const user = await github(`/users/${encodeURIComponent(CONFIG.username)}`);
const repos = await github(
  `/users/${encodeURIComponent(CONFIG.username)}/repos?per_page=100&sort=updated`
);
const publicEvents = await github(
  `/users/${encodeURIComponent(CONFIG.username)}/events/public?per_page=100`
).catch(() => []);

const contributionQuery = `
query {
  user(login: "${CONFIG.username}") {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            contributionCount
            date
          }
        }
      }
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
    }
  }
}`;
const graph = await graphql(contributionQuery);
const collection = graph?.user?.contributionsCollection;
const calendar = collection?.contributionCalendar;
const days = calendar?.weeks?.flatMap((week) => week.contributionDays) || [];

const totalCommits = collection?.totalCommitContributions ??
  publicEvents.filter((event) => event.type === "PushEvent")
    .reduce((sum, event) => sum + (event.payload?.commits?.length || 0), 0);
const prs = collection?.totalPullRequestContributions ?? 0;
const issues = collection?.totalIssueContributions ?? 0;
const totalStars = repos.reduce((sum, repo) => sum + repo.stargazers_count, 0);
const publicRepos = user.public_repos;
const totalContributions = calendar?.totalContributions ??
  days.reduce((sum, day) => sum + day.contributionCount, 0);

const chosenRepos = (CONFIG.featuredRepos?.length
  ? CONFIG.featuredRepos.map((name) =>
      repos.find((repo) => repo.name.toLowerCase() === name.toLowerCase())
    ).filter(Boolean)
  : [...repos].sort((a, b) =>
      b.stargazers_count - a.stargazers_count ||
      new Date(b.pushed_at) - new Date(a.pushed_at)
    )).slice(0, 4);

await fs.mkdir(OUT, { recursive: true });

// Convert the current GitHub avatar into a 40 x 40 pixel grid.
let avatarCells = "";
try {
  const avatarResponse = await fetch(user.avatar_url);
  const avatarBuffer = Buffer.from(await avatarResponse.arrayBuffer());
  const { data, info } = await sharp(avatarBuffer)
    .resize(40, 40, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const i = (y * 40 + x) * info.channels;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      avatarCells += `<rect x="${x * 5}" y="${y * 5}" width="4.3" height="4.3" rx=".5" fill="rgb(${r},${g},${b})"/>`;
    }
  }
} catch {
  avatarCells = `<rect width="196" height="196" rx="8" fill="${C.panel}"/>
    <text x="98" y="116" text-anchor="middle" fill="${C.accent}"
      font-size="52" font-weight="700">${safe(CONFIG.displayName[0] || "R")}</text>`;
}

const name = safe(CONFIG.displayName);
const tagline = safe(CONFIG.tagline);
const location = safe(CONFIG.location);
const bioLines = (CONFIG.bio.match(/.{1,58}(?:\s|$)/g) || [CONFIG.bio]).slice(0, 3);
const header = svg(1000, 250, `
 <rect width="1000" height="250" rx="14" fill="${C.bg}"/>
 <rect x="28" y="27" width="204" height="204" rx="10"
   fill="${C.panel}" stroke="${C.border}"/>
 <g transform="translate(32 31)">${avatarCells}</g>
 <text x="270" y="92" class="muted">HELLO WORLD, I'M</text>
 <text x="270" y="137" fill="${C.text}" font-size="39"
   font-weight="800">${name}</text>
 <text x="272" y="169" fill="${C.accent}" font-size="15">${tagline}</text>
 <text x="272" y="198" class="muted">⌖ ${location}  ·  github.com/${safe(CONFIG.username)}</text>
 <g fill="${C.green[2]}">
  ${Array.from({length: 12}, (_, i) =>
    `<rect x="${760 + (i % 6) * 19}" y="${45 + Math.floor(i / 6) * 19}"
      width="13" height="13" rx="2" opacity="${0.35 + (i % 4) * 0.2}"/>`
  ).join("")}
 </g>
 <text x="760" y="111" class="muted">BUILDING</text>
 <text x="760" y="129" class="muted">ONE SQUARE</text>
 <text x="760" y="147" class="muted">AT A TIME.</text>
`);
await write("header.svg", header);

const about = svg(1000, 150, `
 <rect x="1" y="1" width="998" height="148" rx="12" class="card"/>
 <text x="25" y="35" class="title">01 / ABOUT</text>
 <path d="M34 55 V124" stroke="${C.green[2]}" stroke-width="2"
   stroke-dasharray="4 5">
  <animate attributeName="stroke-dashoffset" from="70" to="0"
    dur="1.4s" fill="freeze"/>
 </path>
 ${bioLines.map((line, i) => `
  <rect x="49" y="${52 + i * 27}" width="9" height="9" rx="2"
    fill="${C.green[2]}">
   <animate attributeName="opacity" values="0;1" dur=".4s"
     begin="${0.3 + i * 0.35}s" fill="freeze"/>
  </rect>
  <text x="70" y="${61 + i * 27}" fill="${C.text}" font-size="13"
    opacity="0">${safe(line.trim())}
   <animate attributeName="opacity" from="0" to="1"
     begin="${0.3 + i * 0.35}s" dur=".4s" fill="freeze"/>
  </text>`).join("")}
`);
await write("about.svg", about);

// Stack: icon paths are sourced from the simple-icons package.
const stackItems = CONFIG.stack || [];
const stackBody = stackItems.map((label, i) => {
  const aliases = {
    "c++": "cplusplus", "html5": "html5", "css3": "css3",
    "javascript": "javascript", "photoshop": "adobephotoshop",
    "linux": "linux", "mysql": "mysql"
  };
  const slug = aliases[label.toLowerCase()] ||
    label.toLowerCase().replace(/[^a-z0-9]/g, "");
  const icon = Object.values(SimpleIcons).find((item) =>
    item?.title?.toLowerCase().replace(/[^a-z0-9]/g, "") === slug
  );
  const x = 24 + (i % 5) * 192;
  const y = 58 + Math.floor(i / 5) * 57;
  const iconMarkup = icon
    ? `<path d="${icon.path}" fill="#${icon.hex}" transform="translate(${x + 14} ${y + 13}) scale(.65)"/>`
    : `<text x="${x + 27}" y="${y + 32}" fill="${C.accent}"
        font-size="15" font-weight="700">${safe(label.slice(0, 2).toUpperCase())}</text>`;
  return `<g opacity="0">
    <rect x="${x}" y="${y}" width="174" height="43" rx="7"
      class="card"/>
    ${iconMarkup}
    <text x="${x + 53}" y="${y + 27}" fill="${C.text}"
      font-size="12">${safe(label)}</text>
    <animate attributeName="opacity" from="0" to="1"
      begin="${i * 0.12}s" dur=".35s" fill="freeze"/>
   </g>`;
}).join("");
await write("stack.svg", svg(1000, 180, `
 <rect x="1" y="1" width="998" height="178" rx="12" class="card"/>
 <text x="25" y="34" class="title">02 / TOOLBOX</text>
 ${stackBody}
`));

const metrics = [
  ["COMMITS", totalCommits],
  ["PULL REQUESTS", prs],
  ["ISSUES", issues],
  ["STARS", totalStars],
  ["PUBLIC REPOS", publicRepos]
];
const statsBody = metrics.map(([label, value], i) => {
  const x = 22 + i * 194;
  const height = Math.max(12, Math.min(88, Math.log10(Number(value) + 1) * 23));
  return `<g>
   <rect x="${x}" y="129" width="145" height="${height}" rx="4"
     fill="${C.green[1]}">
    <animate attributeName="height" from="0" to="${height}"
      begin="${i * 0.16}s" dur=".65s" fill="freeze"/>
    <animate attributeName="y" from="129" to="${129 - height}"
      begin="${i * 0.16}s" dur=".65s" fill="freeze"/>
   </rect>
   <text x="${x + 72}" y="48" text-anchor="middle" class="value">${Number(value).toLocaleString("en-US")}</text>
   <text x="${x + 72}" y="67" text-anchor="middle" class="label">${label}</text>
  </g>`;
}).join("");
await write("stats.svg", svg(1000, 155, `
 <rect x="1" y="1" width="998" height="153" rx="12" class="card"/>
 <text x="25" y="28" class="title">03 / GITHUB STATS</text>
 ${statsBody}
`));

const languageBytes = {};
for (const repo of repos) {
  const langs = await github(`/repos/${CONFIG.username}/${repo.name}/languages`)
    .catch(() => ({}));
  for (const [language, bytes] of Object.entries(langs)) {
    languageBytes[language] = (languageBytes[language] || 0) + bytes;
  }
}
const languageEntries = Object.entries(languageBytes)
  .sort((a, b) => b[1] - a[1]).slice(0, 8);
const languageTotal = languageEntries.reduce((sum, item) => sum + item[1], 0);
let cursor = 24;
const languageRects = languageEntries.map(([language, bytes], i) => {
  const width = languageTotal ? 952 * bytes / languageTotal : 0;
  const rect = `<rect x="${cursor}" y="61" width="${Math.max(1, width)}"
    height="12" fill="${C.green[i % C.green.length]}"/>`;
  cursor += width;
  return rect;
}).join("");
const languageLabels = languageEntries.map(([language, bytes], i) => {
  const x = 25 + (i % 4) * 238;
  const y = 103 + Math.floor(i / 4) * 27;
  const percent = languageTotal ? (bytes / languageTotal * 100) : 0;
  return `<circle cx="${x}" cy="${y - 4}" r="4"
      fill="${C.green[i % C.green.length]}"/>
    <text x="${x + 12}" y="${y}" fill="${C.text}" font-size="11">${safe(language)}</text>
    <text x="${x + 210}" y="${y}" text-anchor="end" class="muted">${percent.toFixed(1)}%</text>`;
}).join("");
await write("languages.svg", svg(1000, 165, `
 <rect x="1" y="1" width="998" height="163" rx="12" class="card"/>
 <text x="25" y="31" class="title">04 / LANGUAGES</text>
 <rect x="24" y="61" width="952" height="12" rx="4" fill="${C.border}"/>
 ${languageRects}
 ${languageLabels || '<text x="25" y="105" class="muted">Language data unavailable yet.</text>'}
`));

const lastYear = days.slice(-364);
const maxCount = Math.max(1, ...lastYear.map((day) => day.contributionCount));
const cells = lastYear.map((day, i) => {
  const x = 24 + Math.floor(i / 7) * 18;
  const y = 43 + (i % 7) * 18;
  const level = day.contributionCount === 0 ? 0 :
    Math.min(3, Math.ceil(day.contributionCount / maxCount * 4) - 1);
  return `<rect x="${x}" y="${y}" width="12" height="12" rx="2"
    fill="${day.contributionCount ? C.green[level + 1] : C.border}">
    <title>${day.date}: ${day.contributionCount} contributions</title>
    <animate attributeName="opacity" from=".25" to="1"
      begin="${(i % 52) * 0.008}s" dur=".3s" fill="freeze"/>
   </rect>`;
}).join("");
const streak = (() => {
  let best = 0, current = 0;
  for (const day of days) {
    if (day.contributionCount > 0) {
      current++;
      best = Math.max(best, current);
    } else current = 0;
  }
  return best;
})();
await write("streak.svg", svg(1000, 180, `
 <rect x="1" y="1" width="998" height="178" rx="12" class="card"/>
 <text x="25" y="29" class="title">05 / CONTRIBUTION MAP</text>
 <text x="975" y="29" text-anchor="end" class="muted">${totalContributions.toLocaleString("en-US")} contributions in the last year</text>
 ${cells || '<text x="25" y="75" class="muted">Add a GH_TOKEN secret to show your contribution calendar.</text>'}
 <text x="25" y="166" class="muted">Longest consecutive contribution run: ${streak} days</text>
`));

const projectCards = chosenRepos.map((repo, i) => {
  const x = 22 + (i % 2) * 490;
  const y = 48 + Math.floor(i / 2) * 83;
  const description = (repo.description || "No description provided.").slice(0, 58);
  return `<a href="${esc(repo.html_url)}">
   <rect x="${x}" y="${y}" width="465" height="70" rx="8"
     class="card"/>
   <text x="${x + 17}" y="${y + 25}" fill="${C.accent}"
     font-size="13" font-weight="700">${safe(repo.name)}</text>
   <text x="${x + 17}" y="${y + 45}" class="muted">${safe(description)}</text>
   <text x="${x + 435}" y="${y + 26}" text-anchor="end"
     fill="${C.text}" font-size="11">★ ${repo.stargazers_count}</text>
  </a>`;
}).join("");
await write("projects.svg", svg(1000, 225, `
 <rect x="1" y="1" width="998" height="223" rx="12" class="card"/>
 <text x="25" y="29" class="title">06 / SELECTED REPOSITORIES</text>
 ${projectCards || '<text x="25" y="75" class="muted">No public repositories found.</text>'}
`));


const social = CONFIG.social || {};
const socialItems = [
  social.github && ["GITHUB", social.github],
  social.linkedin && ["LINKEDIN", social.linkedin],
  social.email && ["EMAIL", `mailto:${social.email}`],
  social.school && ["1337 / 42 NETWORK", social.school]
].filter(Boolean);
const socialMarkup = socialItems.map(([label, url], i) => {
  const x = 25 + (i % 2) * 480;
  const y = 53 + Math.floor(i / 2) * 43;
  return `<a href="${esc(url)}">
    <rect x="${x}" y="${y}" width="450" height="32" rx="6"
      class="card"/>
    <text x="${x + 14}" y="${y + 21}" fill="${C.accent}"
      font-size="11" font-weight="700">${safe(label)}</text>
    <text x="${x + 430}" y="${y + 21}" text-anchor="end"
      class="muted">↗</text>
  </a>`;
}).join("");
await write("links.svg", svg(1000, 150, `
 <rect x="1" y="1" width="998" height="148" rx="12" class="card"/>
 <text x="25" y="29" class="title">07 / FIND ME</text>
 ${socialMarkup || '<text x="25" y="65" class="muted">Add social links in config.json.</text>'}
`));

const footer = svg(1000, 76, `
 <rect x="1" y="1" width="998" height="74" rx="12" class="card"/>
 ${Array.from({length: 42}, (_, i) =>
   `<rect x="${25 + i * 17}" y="19" width="11" height="11" rx="2"
     fill="${C.green[i % 4]}">
     <animate attributeName="opacity" values=".35;1;.35"
       dur="2.8s" begin="${i * .035}s" repeatCount="indefinite"/>
    </rect>`
 ).join("")}
 <text x="500" y="55" text-anchor="middle" fill="${C.accent}"
   font-size="12" font-weight="700">EVERYTHING UP-TO-DATE</text>
`);
await write("footer.svg", footer);

console.log(`Generated profile cards for @${CONFIG.username}`);
console.log(`Repositories: ${publicRepos} public · Stars: ${totalStars}`);
console.log(`Contributions: ${totalContributions}`);
if (!TOKEN) {
  console.log("Tip: set GH_TOKEN to enable the private contribution calendar.");
}

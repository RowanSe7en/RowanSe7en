import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import * as github from "./lib/github.mjs";
import { esc, safeUrl } from "./lib/svg.mjs";
import { header } from "./components/header.mjs";
import { about } from "./components/about.mjs";
import { stack } from "./components/stack.mjs";
import { city } from "./components/city.mjs";
import { projectCard, projectsTitle } from "./components/projects.mjs";
import { linkItems, linkButton, linksTitle } from "./components/links.mjs";
import { footer } from "./components/footer.mjs";

const root = process.cwd();
const config = JSON.parse(await fs.readFile(path.join(root, "config.json"), "utf8"));
const out = path.join(root, "assets", "generated");
const write = (name, content) => fs.writeFile(path.join(out, name), content);
const read = (file) => fs.readFile(file, "utf8").catch(() => null);

await fs.mkdir(out, { recursive: true });
for (const old of ["about.svg", "languages.svg", "stats.svg"]) await fs.rm(path.join(out, old), { force: true });

/**
 * Pinned repositories come from GraphQL. If that fails, the names stored in
 * config.featuredRepos are used and the section is titled "Featured", not "Pinned".
 */
async function repositories() {
  const order = (config.featuredRepos ?? []).map((name) => name.toLowerCase());
  const rank = (repo) => {
    const i = order.indexOf(repo.name.toLowerCase());
    return i < 0 ? order.length : i;
  };
  try {
    const pins = await github.pinnedRepos(config.username);
    return { pinned: true, repos: pins.sort((a, b) => rank(a) - rank(b)).slice(0, 4) };
  } catch (error) {
    console.warn(`Pinned repositories not retrieved: ${error.message}`);
  }
  try {
    const repos = await Promise.all((config.featuredRepos ?? []).slice(0, 4)
      .map((name) => github.namedRepo(config.username, name)));
    console.warn("Using the names in config.featuredRepos.");
    return { pinned: false, repos };
  } catch (error) {
    console.warn(`Featured repositories not retrieved: ${error.message}`);
    return null;
  }
}

await write("header.svg", await header({ root, config }));
await write("grid-about.svg", about({ config }));
await write("stack.svg", stack({ config }));

let days = [];
try {
  days = await github.contributionDays(config.username);
} catch (error) {
  console.warn(`Contribution calendar not retrieved: ${error.message}`);
}
const previous = await read(path.join(out, "streak.svg"));
if (!days.length && previous?.includes('data-source="github"')) {
  console.warn("Keeping the existing streak.svg (last real data).");
} else {
  await write("streak.svg", city({ config, days }));
}

const links = linkItems(config.social);
await write("links.svg", linksTitle());
for (const [i, item] of links.entries()) await write(`link-${item.id}.svg`, linkButton(item, i));
await write("footer.svg", footer());

// README blocks between <!-- name:start --> and <!-- name:end --> are rewritten.
const readmePath = path.join(root, "README.md");
let readme = await fs.readFile(readmePath, "utf8");
const block = (name, html) => {
  const pattern = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!pattern.test(readme)) throw new Error(`README.md is missing the ${name} markers`);
  readme = readme.replace(pattern, (_, start, end) => `${start}\n${html}\n  ${end}`);
};

block("links", "  " + links.map((item) =>
  `<a href="${esc(item.url)}"><img src="assets/generated/link-${item.id}.svg" width="24%" alt="${esc(item.label)}" /></a>`
).join("\n  "));

const result = await repositories();
if (result) {
  await write("projects.svg", projectsTitle(result.pinned));
  for (let i = 1; i <= 4; i++) await fs.rm(path.join(out, `project-${i}.svg`), { force: true });
  const cards = [];
  for (const [i, repo] of result.repos.entries()) {
    await write(`project-${i + 1}.svg`, projectCard(repo));
    cards.push(`  <a href="${esc(safeUrl(repo.url) ?? "#")}"><img src="assets/generated/project-${i + 1}.svg" width="100%" alt="${esc(repo.name)}" /></a>`);
  }
  block("projects", cards.join("\n"));
} else if (!(await read(path.join(out, "projects.svg")))) {
  await write("projects.svg", projectsTitle(false));
} else {
  console.warn("Keeping the existing project cards.");
}
await fs.writeFile(readmePath, readme);

console.log(`Generated profile for @${config.username}`);
if (!github.hasToken()) console.log("Tip: set GH_TOKEN to read pinned repositories and contributions.");

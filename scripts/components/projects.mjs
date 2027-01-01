import { THEME as T } from "../lib/theme.mjs";
import { svg, rect, round, text, wrap, heading } from "../lib/svg.mjs";
import { pixelArt } from "../lib/art.mjs";

const CSS = `
@keyframes twinkle{0%,80%,100%{opacity:0}90%{opacity:.6}}
@keyframes run{from{stroke-dashoffset:0}to{stroke-dashoffset:-2368}}
.twinkle{animation:twinkle 4s ease-in-out infinite}
.run{stroke-dasharray:90 2278;animation:run 8s linear infinite}`;

export const projectsTitle = (pinned) => svg({
  width: 1000, height: 70, label: pinned ? "Pinned repositories" : "Featured repositories",
  body: heading(pinned ? "Pinned" : "Featured", "ls ~/repos")
});

export function projectCard(repo) {
  const title = repo.name.length > 48 ? `${repo.name.slice(0, 47)}…` : repo.name;
  const lines = wrap(repo.description || "No description provided.", 74, 4);
  const meta = [repo.language, repo.stars > 0 && `★ ${repo.stars}`].filter(Boolean);
  const body = `
${pixelArt(repo, 20, 20, 176)}
${round(20, 20, 176, 176, "none", "card", `stroke="${T.red}" stroke-width="2"`)}
${rect(1, 1, 998, 214, "none", `rx="${T.radius.panel - 1}" stroke="${T.redHot}" stroke-width="2" class="run"`)}
${text(224, 52, title, { size: 24, weight: 800, fill: T.redLight })}
${lines.map((line, i) => text(224, 86 + i * 24, line, { size: 17 })).join("\n")}
${meta.length ? round(224, 181, 12, 12, T.red, "small") + text(246, 193, meta.join("    "), { size: 16, fill: T.muted, extra: 'xml:space="preserve"' }) : ""}
${text(972, 193, "view repository", { size: 15, fill: T.red, anchor: "end" })}`;
  return svg({ width: 1000, height: 216, css: CSS, body, label: `${repo.name}: ${repo.description}` });
}

import { createHash } from "node:crypto";
import { THEME as T } from "../lib/theme.mjs";
import { svg, rect, round, text, wrap, heading, delay } from "../lib/svg.mjs";

const hash = (value) => createHash("sha1").update(value).digest("hex").slice(0, 7);

/** About section drawn as `git log --graph`, fed entirely by config.json. */
export function about({ config }) {
  const commits = [
    config.tagline && { lines: [config.tagline], head: true },
    config.bio && { lines: wrap(config.bio, 74) },
    config.stack?.length && { lines: wrap(`Writing ${config.stack.join(", ")}`, 74) },
    config.location && { lines: [`Based in ${config.location}`] }
  ].filter(Boolean);

  const top = 130;
  let y = top, rows = "", nodes = "", k = 0, last = top;
  for (const commit of commits) {
    last = y;
    nodes += rect(47, y - 14, 18, 18, commit.head ? T.redHot : T.red, `rx="${T.radius.small}" class="pop" ${delay(0.2 + k * 0.18)}`);
    rows += text(84, y, hash(commit.lines.join(" ")), { size: 17, fill: T.red, extra: `class="rise" ${delay(0.25 + k * 0.18)}` });
    commit.lines.forEach((line, i) => {
      let x = 176;
      if (commit.head) {
        rows += text(x, y, "(HEAD -> main)", { size: 17, fill: T.redLight, weight: 700, extra: `class="rise" ${delay(0.3)}` });
        x += 158;
      }
      rows += text(x, y, line, { size: 17, weight: commit.head ? 700 : 400, extra: `class="rise" ${delay(0.3 + k * 0.18)}` });
      y += 27;
      if (i < commit.lines.length - 1) k++;
    });
    y += 18;
    k++;
  }
  const height = y + 10;
  const length = last - top;
  const body = `
${heading("About", "git log --graph")}
${round(24, 64, 952, height - 84, T.panel, "card", `stroke="${T.edge}"`)}
${text(44, 94, "$ git log --graph --oneline --decorate", { size: 16, fill: T.muted })}
${round(428, 81, 9, 16, T.redHot, "pixel", 'class="blink"')}
<path d="M56 ${top - 5}V${last - 5}" stroke="${T.redDeep}" stroke-width="3" fill="none" class="draw"/>
<path d="M56 ${top - 5}V${last - 5}" stroke="${T.redLight}" stroke-width="3" fill="none" class="pulse"/>
${nodes}${rows}`;
  const css = `
@keyframes draw{0%{stroke-dashoffset:${length}}14%,90%{stroke-dashoffset:0}94%,100%{stroke-dashoffset:${length}}}
@keyframes pulse{from{stroke-dashoffset:${length + 24}}to{stroke-dashoffset:0}}
.draw{stroke-dasharray:${length};animation:draw 14s linear infinite}
.pulse{stroke-dasharray:24 ${length + 100};stroke-dashoffset:${length + 24};animation:pulse 3.5s linear infinite}`;
  return svg({ width: 1000, height, css, body, label: `About: ${config.tagline}. ${config.bio}` });
}

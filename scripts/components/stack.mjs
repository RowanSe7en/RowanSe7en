import * as SimpleIcons from "simple-icons";
import { THEME as T } from "../lib/theme.mjs";
import { svg, rect, round, text, heading, delay, n } from "../lib/svg.mjs";

// Each icon gets its own gradient so the colour shift can ripple across the row.
function gradient(i) {
  const [dark, mid, light] = T.iconGradient;
  const late = delay(i * 0.25);
  return `<linearGradient id="icon${i}" x1="0" y1="1" x2="1" y2="0">
<stop offset="0" stop-color="${dark}"/>
<stop offset=".6" stop-color="${mid}" class="warm" ${late}/>
<stop offset="1" stop-color="${light}" class="shine" ${late}/>
</linearGradient>`;
}

// config label -> simple-icons slug, where the two differ
const ALIASES = { "c++": "cplusplus", "css3": "css", "java": "openjdk", "photoshop": "adobephotoshop" };

function findIcon(label) {
  const key = label.toLowerCase();
  const slug = ALIASES[key] ?? key.replace(/[^a-z0-9]/g, "");
  return Object.values(SimpleIcons).find((icon) => icon?.slug === slug);
}

export function stack({ config }) {
  const items = config.stack ?? [];
  const perRow = 7, w = 124, h = 106, gap = 12;
  const rows = Math.max(1, Math.ceil(items.length / perRow));
  const height = 72 + rows * (h + gap) + 14;
  const tiles = items.map((label, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, items.length - row * perRow);
    const x = (1000 - (inRow * (w + gap) - gap)) / 2 + (i % perRow) * (w + gap);
    const y = 72 + row * (h + gap);
    const icon = findIcon(label);
    // Brands that simple-icons does not ship get a lettered block instead.
    const paint = `url(#icon${i})`;
    const art = icon
      ? `<path transform="translate(${n(x + w / 2 - 22)} ${y + 17}) scale(1.83)" fill="${paint}" d="${icon.path}"/>`
      : round(x + w / 2 - 21, y + 18, 42, 42, "none", "card", `stroke="${paint}" stroke-width="3"`) +
        text(x + w / 2, y + 47, label === "Photoshop" ? "Ps" : label.slice(0, 2), { size: 22, weight: 800, anchor: "middle", fill: paint });
    const fit = label.length > 11 ? `textLength="${w - 12}" lengthAdjust="spacingAndGlyphs"` : "";
    return `<g class="flip" ${delay(i * 0.09)}>
${gradient(i)}
<clipPath id="tile${i}">${round(x, y, w, h, "#fff")}</clipPath>
<g clip-path="url(#tile${i})">
${rect(x, y, w, h, T.panel)}
${rect(x, y + h - 5, w, 5, T.red)}
</g>
${round(x, y, w, h, "none", "card", `stroke="${T.edge}" stroke-width="2"`)}
${round(x + w - 14, y + 8, 6, 6, T.redHot, "pixel", `class="glow" ${delay(i * 0.23)}`)}
${art}
${text(x + w / 2, y + 87, label, { size: 15, weight: 700, anchor: "middle", extra: fit })}
</g>`;
  }).join("\n");
  const css = `
@keyframes warm{0%,100%{stop-color:${T.iconGradient[1]}}50%{stop-color:${T.redLight}}}
@keyframes shine{0%,100%{stop-color:${T.iconGradient[2]}}50%{stop-color:#ffd0cc}}
.warm{animation:warm 4s ease-in-out infinite}
.shine{animation:shine 4s ease-in-out infinite}`;
  const body = `${heading("Stack", `ls ~/stack | wc -l  ${items.length}`)}\n${tiles}`;
  return svg({ width: 1000, height, css, body, label: `Stack: ${items.join(", ")}` });
}

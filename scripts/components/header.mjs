import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { THEME as T } from "../lib/theme.mjs";
import { svg, rect, round, text, delay, n } from "../lib/svg.mjs";
import { pixels, columns, supported } from "../lib/pixelfont.mjs";
import { rest } from "../lib/github.mjs";

/**
 * The avatar is kept in assets/source/avatar-cells.svg so that it never changes
 * on its own. Delete that file to pixelate the current GitHub avatar again.
 */
async function avatar(root, config) {
  const file = path.join(root, "assets", "source", "avatar-cells.svg");
  try {
    return await fs.readFile(file, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  try {
    const user = await rest(`/users/${encodeURIComponent(config.username)}`);
    const response = await fetch(user.avatar_url);
    if (!response.ok) throw new Error(`avatar HTTP ${response.status}`);
    const { data, info } = await sharp(Buffer.from(await response.arrayBuffer()))
      .resize(40, 40, { fit: "cover" }).removeAlpha().raw()
      .toBuffer({ resolveWithObject: true });
    let cells = "";
    for (let y = 0; y < 40; y++) {
      for (let x = 0; x < 40; x++) {
        const i = (y * 40 + x) * info.channels;
        cells += `<rect x="${x * 5}" y="${y * 5}" width="4.3" height="4.3" rx=".5" fill="rgb(${data[i]},${data[i + 1]},${data[i + 2]})"/>`;
      }
    }
    const group = `<g id="avatar">${cells}</g>\n`;
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, group);
    return group;
  } catch (error) {
    console.warn(`Avatar unavailable (${error.message}); drawing an initial instead.`);
    return text(100, 135, config.displayName?.[0] ?? "?", { size: 96, weight: 800, fill: T.red, anchor: "middle" });
  }
}

function nameBlock(displayName, x, top, maxWidth) {
  const words = displayName.trim().split(/\s+/);
  if (!words.every(supported)) {
    return text(x, top + 120, displayName, { size: Math.min(72, maxWidth / (displayName.length * 0.62)), weight: 800 });
  }
  const pitch = Math.min(21, maxWidth / Math.max(...words.map(columns)), 210 / (words.length * 8 - 1));
  const size = pitch * 0.86;
  let out = "";
  words.forEach((word, line) => {
    const fill = line === 0 ? T.red : T.text;
    const y0 = top + line * pitch * 8;
    for (const { col, row, letter } of pixels(word)) {
      const px = x + col * pitch;
      const py = y0 + row * pitch;
      // drop shadow, then the block that assembles, then the passing highlight
      out += rect(px + 4, py + 4, size, size, T.redDark, `rx="${T.radius.small}" class="build" ${delay(line * 0.5 + letter * 0.14 + row * 0.04)}`);
      out += rect(px, py, size, size, fill, `rx="${T.radius.small}" class="build" ${delay(line * 0.5 + letter * 0.14 + row * 0.04)}`);
      out += rect(px, py, size, size, T.redLight, `rx="${T.radius.small}" class="sweep" opacity="0" ${delay(col * 0.045 + row * 0.02)}`);
    }
  });
  return out;
}

const CSS = `
@keyframes build{0%{opacity:0;transform:translateY(-14px) scale(.3)}4%{opacity:1;transform:translateY(2px) scale(1.12)}6%,94%{opacity:1;transform:none}97%,100%{opacity:0;transform:scale(.3)}}
@keyframes sweep{0%,35%{opacity:0}37%{opacity:.95}41%,100%{opacity:0}}
.build{animation:build 14s ease-out infinite backwards;transform-box:fill-box;transform-origin:center}
.sweep{animation:sweep 7s linear infinite}`;

export async function header({ root, config }) {
  const cells = await avatar(root, config);
  const sparks = [[944, 38], [962, 56], [944, 74], [926, 56], [962, 226], [944, 244]]
    .map(([x, y], i) => round(x, y, 13, 13, i % 2 ? T.red : T.redDeep, "small", `class="glow" ${delay(i * 0.35)}`)).join("");
  const handle = `github.com/${config.username}`;
  const shortName = config.headerName || config.displayName.trim().split(/\s+/)[0];
  const end = 284 + handle.length * 10.3;
  const body = `
${round(28, 54, 212, 212, T.panel, "card", `stroke="${T.red}" stroke-width="2"`)}
${round(22, 48, 14, 14, T.redHot, "small")}${round(232, 258, 14, 14, T.redHot, "small")}
<g transform="translate(34 60)">${cells}</g>
${nameBlock(shortName, 284, 56, 620)}
${sparks}
${round(284, 227, 12, 12, T.redHot, "small")}
${text(308, 240, config.tagline, { size: 22, weight: 700 })}
${text(284, 266, handle, { size: 17, fill: T.redLight })}
${text(end + 26, 266, config.location, { size: 17, fill: T.muted })}
${round(end + 36 + String(config.location).length * 10.3, 253, 9, 16, T.redHot, "pixel", 'class="blink"')}`;
  return svg({ width: 1000, height: 320, css: CSS, body, label: `${shortName}, ${config.tagline}, ${config.location}` });
}

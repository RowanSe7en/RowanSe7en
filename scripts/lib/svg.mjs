import { THEME as T } from "./theme.mjs";

export const esc = (value = "") => String(value ?? "")
  // characters XML 1.0 does not allow
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
  .replace(/\s+/g, " ")
  .replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

export function safeUrl(value) {
  try {
    const url = new URL(String(value));
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export const n = (value) => Math.round(value * 100) / 100;

export const rect = (x, y, w, h, fill, extra = "") =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${extra && " " + extra}/>`;

export const text = (x, y, value, { size = 16, fill = T.text, weight = 400, anchor, extra = "" } = {}) =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}" font-weight="${weight}"` +
  `${anchor ? ` text-anchor="${anchor}"` : ""}${extra && " " + extra}>${esc(value)}</text>`;

/** A rect with rounded corners; level is a key of THEME.radius. */
export const round = (x, y, w, h, fill, level = "card", extra = "") =>
  rect(x, y, w, h, fill, `rx="${T.radius[level]}"${extra && " " + extra}`);

/** Word wrap for monospace text. Adds an ellipsis when maxLines is exceeded. */
export function wrap(value, chars, maxLines = Infinity) {
  const lines = [];
  let line = "";
  for (let word of String(value ?? "").split(/\s+/).filter(Boolean)) {
    while (word.length > chars) {
      if (line) { lines.push(line); line = ""; }
      lines.push(word.slice(0, chars));
      word = word.slice(chars);
    }
    if (line && line.length + word.length + 1 > chars) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, chars - 1).replace(/[\s,;:.]+$/, "") + "…";
  }
  return lines;
}

/** Shared entrance animations. The un-animated state is always the visible one. */
const MOTION = `
@keyframes pop{0%{opacity:0;transform:scale(.2)}2.5%{opacity:1;transform:scale(1.18)}4%,90%{opacity:1;transform:scale(1)}94%,100%{opacity:0;transform:scale(.2)}}
@keyframes rise{0%{opacity:0;transform:translateY(8px)}4%,90%{opacity:1;transform:translateY(0)}94%,100%{opacity:0;transform:translateY(8px)}}
@keyframes flip{0%{opacity:0;transform:scaleX(0)}3%{opacity:1;transform:scaleX(-.35)}5%,90%{opacity:1;transform:scaleX(1)}94%,100%{opacity:0;transform:scaleX(0)}}
@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}
@keyframes glow{0%,100%{opacity:.25}50%{opacity:1}}
.pop{animation:pop 14s ease-out infinite backwards;transform-box:fill-box;transform-origin:center}
.rise{animation:rise 14s ease-out infinite backwards}
.flip{animation:flip 14s ease-out infinite backwards;transform-box:fill-box;transform-origin:center}
.blink{animation:blink 1.1s step-end infinite}
.glow{animation:glow 3s ease-in-out infinite}`;

export const delay = (seconds) => `style="animation-delay:${n(seconds)}s"`;

export function svg({ width, height, label, body, css = "", frame = true, attrs = "" }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}"${attrs && " " + attrs}>
<title>${esc(label)}</title>
<style>text{font-family:${T.font}}${MOTION}${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<defs><clipPath id="bounds">${round(0, 0, width, height, "#fff", "panel")}</clipPath></defs>
<g clip-path="url(#bounds)">
${rect(0, 0, width, height, T.bg)}
${body}
</g>
${frame ? rect(1, 1, width - 2, height - 2, "none", `rx="${T.radius.panel - 1}" stroke="${T.edge}" stroke-width="2"`) : ""}
</svg>
`;
}

/** Section heading used by every panel: square marker, title, terminal command. */
export function heading(title, command) {
  return round(28, 27, 14, 14, T.redHot, "small") +
    text(54, 42, title, { size: 24, weight: 700 }) +
    text(54 + title.length * 14.5 + 20, 42, command, { size: 16, fill: T.muted });
}

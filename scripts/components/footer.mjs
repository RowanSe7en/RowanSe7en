import { THEME as T } from "../lib/theme.mjs";
import { svg, round, delay } from "../lib/svg.mjs";
import { pixels, columns } from "../lib/pixelfont.mjs";

export function footer() {
  const line = "EVERYTHING UP-TO-DATE";
  const pitch = 4, x0 = (1000 - columns(line) * pitch) / 2;
  const squares = Array.from({ length: 56 }, (_, i) =>
    round(24 + i * 17, 20, 12, 12, [T.redDark, T.redDeep, T.red, T.redHot][i % 4], "small", `class="glow" ${delay(i * 0.06)}`)).join("");
  const words = pixels(line).map(({ col, row }) => round(x0 + col * pitch, 50 + row * pitch, 3.5, 3.5, T.redHot, "pixel")).join("");
  return svg({ width: 1000, height: 96, body: squares + words, label: "Everything up-to-date" });
}

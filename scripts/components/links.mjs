import { THEME as T } from "../lib/theme.mjs";
import { svg, round, text, heading, safeUrl, delay } from "../lib/svg.mjs";

export function linkItems(social = {}) {
  return [
    ["github", "GitHub", social.github],
    ["linkedin", "LinkedIn", social.linkedin],
    ["email", "Email", social.email && `mailto:${social.email}`],
    ["school", "1337 School", social.school]
  ].map(([id, label, url]) => ({ id, label, url: url && safeUrl(url) })).filter((item) => item.url);
}

export const linksTitle = () => svg({
  width: 1000, height: 70, label: "Find me", body: heading("Find me", "cat ~/links")
});

export function linkButton({ label }, index) {
  const body = `
${round(8, 8, 234, 60, T.panel, "card", `stroke="${T.red}" stroke-width="2"`)}
${round(26, 31, 14, 14, T.redHot, "small", `class="glow" ${delay(index * 0.4)}`)}
${text(54, 45, label, { size: 20, weight: 700 })}`;
  return svg({ width: 250, height: 76, body, label, frame: false });
}

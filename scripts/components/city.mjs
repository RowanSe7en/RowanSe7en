import { THEME as T } from "../lib/theme.mjs";
import { svg, rect, round, text, esc, n } from "../lib/svg.mjs";

const weekday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();

function longestRun(days) {
  let best = 0, current = 0;
  for (const day of days) {
    current = day.contributionCount > 0 ? current + 1 : 0;
    best = Math.max(best, current);
  }
  return best;
}

const CSS = `
@keyframes grow{from{opacity:0;transform:translateY(-22px)}to{opacity:1;transform:none}}
@keyframes glint{0%,40%{opacity:0}44%{opacity:.35}50%,100%{opacity:0}}
.grow{animation:grow .7s ease-out backwards}
.glint{animation:glint 8s linear infinite}`;

/** Isometric contribution city. Returns a "no data" panel when days is empty. */
export function city({ config, days }) {
  const title = text(968, 56, "Contribution city", { size: 24, weight: 700, anchor: "end" });
  if (!days?.length) {
    return svg({
      width: 1000, height: 180, label: "Contribution data unavailable",
      body: `${round(28, 40, 14, 14, T.redHot, "small")}${text(54, 55, "Contribution city", { size: 24, weight: 700 })}
${text(54, 105, "Contribution data is unavailable.", { size: 18 })}
${text(54, 135, "Run the generator with GH_TOKEN set to draw it.", { size: 16, fill: T.muted })}`
    });
  }

  const year = [...days].sort((a, b) => a.date.localeCompare(b.date)).slice(-365);
  const total = year.reduce((sum, d) => sum + d.contributionCount, 0);
  const active = year.filter((d) => d.contributionCount > 0).length;
  const max = Math.max(1, ...year.map((d) => d.contributionCount));
  const offset = weekday(year[0].date);
  const placed = year.map((day, i) => ({ ...day, week: Math.floor((i + offset) / 7), dow: (i + offset) % 7 }));
  const weeks = placed.at(-1).week + 1;

  const hw = Math.min(15, 920 / (weeks + 7)), hh = hw / 2;
  const ox = (1000 - (weeks + 7) * hw) / 2 + 7 * hw;
  const oy = 120;
  const height = Math.ceil(oy + (weeks + 7) * hh + 40);

  // back-to-front so nearer towers cover farther ones
  const cells = placed.sort((a, b) => (a.week + a.dow) - (b.week + b.dow)).map((day) => {
    const count = day.contributionCount;
    const level = count ? Math.min(3, Math.ceil((count / max) * 4) - 1) : -1;
    const lift = count ? 7 + Math.sqrt(count / max) * 62 : 0;
    const x = ox + (day.week - day.dow) * hw;
    const y = oy + (day.week + day.dow) * hh - lift;
    const w = hw - 0.8, t = hh - 0.4;
    const top = `M${n(x)} ${n(y)}l${n(w)} ${n(t)}l${n(-w)} ${n(t)}l${n(-w)} ${n(-t)}z`;
    const info = `<title>${esc(day.date)}: ${count} contribution${count === 1 ? "" : "s"}</title>`;
    if (!count) {
      return `<path d="${top}" fill="${T.bg}" stroke="#3a1a1d" stroke-width=".8" stroke-linejoin="round" data-date="${esc(day.date)}" data-count="0">${info}</path>`;
    }
    const left = `M${n(x - w)} ${n(y + t)}l${n(w)} ${n(t)}v${n(lift)}l${n(-w)} ${n(-t)}z`;
    const right = `M${n(x)} ${n(y + 2 * t)}l${n(w)} ${n(-t)}v${n(lift)}l${n(-w)} ${n(t)}z`;
    const base = T.heat[level];
    return `<g class="grow" style="animation-delay:${n(day.week * 0.04 + day.dow * 0.03)}s" data-date="${esc(day.date)}" data-count="${count}">${info}
<path d="${left}" fill="${base}"/><path d="${left}" fill="#000" opacity=".28"/>
<path d="${right}" fill="${base}"/><path d="${right}" fill="#000" opacity=".52"/>
<path d="${top}" fill="${base}"/><path d="${top}" fill="#fff" opacity="0" class="glint" style="animation-delay:${n(day.week * 0.07)}s"/></g>`;
  }).join("\n");

  const stat = (y, value, label) =>
    text(34, y, String(value), { size: 22, weight: 800, fill: T.redLight }) +
    text(34 + String(value).length * 13.4 + 10, y, label, { size: 16, fill: T.muted });

  const legendY = height - 34;
  const body = `
${title}
${text(968, 108, total.toLocaleString("en-US"), { size: 48, weight: 800, fill: T.redHot, anchor: "end" })}
${text(968, 132, "contributions in the last 365 days", { size: 16, fill: T.muted, anchor: "end" })}
${cells}
${stat(height - 130, active, "active days")}
${stat(height - 100, longestRun(year), "day longest streak")}
${stat(height - 70, max, "on the busiest day")}
${text(34, legendY, "Less", { size: 14, fill: T.muted })}
${[T.bg, ...T.heat].map((c, i) => round(78 + i * 20, legendY - 12, 14, 14, c, "small", `stroke="#3a1a1d"`)).join("")}
${text(184, legendY, "More", { size: 14, fill: T.muted })}
${text(968, height - 20, `${year[0].date} to ${year.at(-1).date}`, { size: 14, fill: T.muted, anchor: "end" })}`;
  return svg({
    width: 1000, height, css: CSS, body, attrs: 'data-source="github"',
    label: `${total} contributions in the last 365 days, ${active} active days`
  });
}

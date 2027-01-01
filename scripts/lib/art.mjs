// Deterministic 16x16 block illustrations chosen from repository metadata.
import { createHash } from "node:crypto";
import { THEME as T } from "./theme.mjs";
import { rect, round, n } from "./svg.mjs";

const N = 16;
const W = "#f5f5f5", G = "#8a8a8a", K = "#1a1a1a";
const R = T.red, H = T.redHot, L = T.redLight, D = T.redDeep, X = T.redDark;

function seeded(key) {
  let state = createHash("sha256").update(key).digest().readUInt32BE(0);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas() {
  const grid = Array.from({ length: N }, () => Array(N).fill(null));
  const dot = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) grid[y][x] = c; };
  const box = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) dot(i, j, c); };
  return { grid, dot, box };
}

const MOTIFS = [
  {
    // a Parcheesi board with four homes, tracks and a die
    match: /parche?esi|ludo|board game|dice|pawn/,
    draw({ dot, box }, random) {
      // four coloured homes, each holding four pawns
      [[0, 0, R, W], [10, 0, W, R], [0, 10, G, H], [10, 10, D, W]].forEach(([x, y, home, pawn]) => {
        box(x, y, 6, 6, home); box(x + 1, y + 1, 4, 4, K);
        [[1, 1], [4, 1], [1, 4], [4, 4]].forEach(([i, j]) => dot(x + i, y + j, pawn === W ? W : H));
      });
      // pale tracks with a coloured home stretch down the middle of each arm
      box(6, 0, 4, N, "#6b6b6b"); box(0, 6, N, 4, "#6b6b6b");
      box(7, 1, 2, 5, R); box(1, 7, 5, 2, G); box(10, 7, 5, 2, W); box(7, 10, 2, 5, D);
      // the die
      box(6, 6, 4, 4, W);
      [[6, 6], [9, 9], [6, 9], [9, 6]].forEach(([x, y]) => dot(x, y, "#c9c9c9"));
      const pips = random() < 0.5 ? [[7, 7], [8, 8]] : [[8, 7], [7, 8]];
      pips.forEach(([x, y]) => dot(x, y, R));
    }
  },
  {
    // a burger on a tray
    match: /food|meal|restaurant|pizza|burger|delivery|recipe/,
    draw({ dot, box }, random) {
      box(4, 1, 8, 1, L); box(3, 2, 10, 1, L); box(2, 3, 12, 2, R);
      for (let i = 0; i < 6; i++) dot(3 + Math.floor(random() * 10), 2 + Math.floor(random() * 2), W);
      for (let x = 1; x < 15; x++) { dot(x, 5, G); if (x % 3 !== 0) dot(x, 6, G); }
      box(2, 7, 12, 2, X); box(3, 7, 10, 1, D);
      box(2, 9, 12, 1, H); dot(4, 10, H); dot(11, 10, H);
      box(2, 10, 2, 1, W); box(5, 10, 6, 1, W); box(12, 10, 2, 1, W);
      box(2, 11, 12, 1, R); box(3, 12, 10, 1, D);
      box(0, 14, 16, 1, G); box(1, 15, 14, 1, "#444444");
    }
  },
  {
    // a finished tic-tac-toe round
    match: /tic.?tac.?toe|noughts|morpion/,
    draw({ dot, box }, random) {
      [5, 10].forEach((i) => { box(i, 0, 1, 16, "#5a5a5a"); box(0, i, 16, 1, "#5a5a5a"); });
      const cross = (cx, cy, c) => [[0, 0], [1, 1], [2, 2], [3, 3], [3, 0], [2, 1], [1, 2], [0, 3]]
        .forEach(([i, j]) => dot(cx + i, cy + j, c));
      const ring = (cx, cy, c) => { box(cx + 1, cy, 2, 1, c); box(cx + 1, cy + 3, 2, 1, c); box(cx, cy + 1, 1, 2, c); box(cx + 3, cy + 1, 1, 2, c); };
      const at = [0, 6, 11];
      [0, 1, 2].forEach((i) => cross(at[i], at[i], H));
      const free = [[1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2]].sort(() => random() - 0.5);
      free.slice(0, 2).forEach(([x, y]) => ring(at[x], at[y], W));
      free.slice(2, 3).forEach(([x, y]) => cross(at[x], at[y], D));
    }
  },
  {
    // a real recursive-backtracker maze with its solution
    match: /maze|labyrinth|pathfind/,
    draw({ dot, box }, random) {
      const size = 15;
      box(0, 0, size, size, "#4d4d4d");
      const open = new Set(["1,1"]), parent = new Map(), path = [[1, 1]];
      while (path.length) {
        const [x, y] = path.at(-1);
        const next = [[2, 0], [-2, 0], [0, 2], [0, -2]]
          .map(([dx, dy]) => [x + dx, y + dy])
          .filter(([a, b]) => a > 0 && b > 0 && a < size - 1 && b < size - 1 && !open.has(`${a},${b}`));
        if (!next.length) { path.pop(); continue; }
        const [a, b] = next[Math.floor(random() * next.length)];
        open.add(`${(a + x) / 2},${(b + y) / 2}`); open.add(`${a},${b}`);
        parent.set(`${(a + x) / 2},${(b + y) / 2}`, `${x},${y}`);
        parent.set(`${a},${b}`, `${(a + x) / 2},${(b + y) / 2}`);
        path.push([a, b]);
      }
      for (const key of open) dot(...key.split(",").map(Number), K);
      for (let key = "13,13"; key; key = parent.get(key)) dot(...key.split(",").map(Number), H);
      dot(1, 1, W); dot(13, 13, W);
    }
  },
  {
    match: /shell|terminal|command.?line|\bcli\b|printf|minishell/,
    draw({ dot, box }) {
      box(1, 2, 14, 12, G); box(2, 4, 12, 9, K); [2, 4, 6].forEach((x) => dot(x, 3, R));
      [[3, 6], [4, 7], [5, 8], [4, 9], [3, 10]].forEach(([x, y]) => dot(x, y, H)); box(7, 10, 5, 1, W);
    }
  },
  {
    match: /server|network|docker|container|database|nginx|irc/,
    draw({ dot, box }, random) {
      [1, 6, 11].forEach((y) => { box(2, y, 12, 4, G); box(3, y + 1, 10, 2, K);
        [4, 6].forEach((x) => dot(x, y + 1, random() > 0.5 ? H : D)); box(9, y + 2, 3, 1, R); });
    }
  },
  {
    match: /game|play|arcade|snake|pac.?man/,
    draw({ dot, box }) {
      box(2, 5, 12, 7, D); box(3, 4, 10, 1, R); box(1, 7, 1, 5, D); box(14, 7, 1, 5, D);
      box(4, 6, 1, 3, W); box(3, 7, 3, 1, W); dot(11, 6, H); dot(12, 7, W); dot(10, 7, W); dot(11, 8, H);
    }
  }
];

// Anything else: a mirrored block totem that is unique to the metadata.
function totem({ dot }, random) {
  for (let y = 2; y < 14; y++) {
    for (let x = 2; x < 8; x++) {
      if (random() < 0.52) {
        const c = [D, R, H, G][Math.floor(random() * 4)];
        dot(x, y, c); dot(N - 1 - x, y, c);
      }
    }
  }
}

export function pixelArt(repo, x, y, size) {
  const about = `${repo.name} ${repo.description} ${repo.topics.join(" ")}`.toLowerCase().replace(/[_-]+/g, " ");
  const random = seeded([repo.name, repo.description, repo.topics.join(","), repo.language].join("|"));
  const art = canvas();
  const motif = MOTIFS.find((m) => m.match.test(about));
  (motif ? motif.draw : totem)(art, random);

  const cell = size / N;
  // keep every block inside the rounded picture
  const id = `art-${Math.round(x)}-${Math.round(y)}`;
  let out = `<clipPath id="${id}">${round(x, y, size, size, "#fff")}</clipPath><g clip-path="url(#${id})">`;
  art.grid.forEach((row, j) => row.forEach((color, i) => {
    const px = x + i * cell, py = y + j * cell;
    // stone-like background noise
    const fill = color ?? ["#080808", "#0d0d0d", "#120a0a"][Math.floor(random() * 3)];
    out += rect(px, py, cell + 0.2, cell + 0.2, fill);
    if (color) {
      out += rect(px, py, cell, n(cell * 0.18), "#fff", 'opacity=".22"');
      out += rect(px, py + cell * 0.8, cell, cell * 0.2, "#000", 'opacity=".38"');
    }
  }));
  for (let k = 0; k < 4; k++) {
    out += rect(x + Math.floor(random() * N) * cell, y + Math.floor(random() * N) * cell, cell, cell,
      "#fff", `opacity="0" class="twinkle" style="animation-delay:${n(k * 0.9 + random())}s"`);
  }
  return `${out}</g>`;
}

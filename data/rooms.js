"use strict";
// ───────────────────────────────────────────────
//  집 안 그림 모음
//  좌표는 칸 단위(1칸 = 16점). 맨 위 두 줄(y 0~1)은 벽, 문은 맨 아래 줄 가운데.
//  가구(things):
//    x, y, w, h : 차지하는 칸 (그 칸은 지나갈 수 없어요)
//    top        : 칸 위로 솟은 높이(점). 벽에 붙은 큰 가구에 써요
//    name, say  : 있으면 다가가서 살펴볼 수 있어요 (say는 여러 줄 중 하나가 나와요)
//    via        : 계산대 너머에 있는 주민 id. 계산대 앞에서 말을 걸 수 있어요
// ───────────────────────────────────────────────

function pen(g) {
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, o = "#4a2f2a";
  return {
    g, R, o,
    box: (x, y, w, h, c) => { R(x, y, w, h, o); R(x + 1, y + 1, w - 2, h - 2, c); },
    ico: (e, x, y, s = 16) => g.drawImage(iconSprite(e, s), Math.round(x), Math.round(y)),
    oval: (cx, cy, rx, ry, c) => { g.fillStyle = c; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / (ry + .5)) ** 2)); g.fillRect(cx - w, cy + y, w * 2, 1); } },
  };
}
let rs = 11; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
const BOOKS = ["#e0483e", "#3f7fe0", "#4fa35a", "#ffd84a", "#8a6fc0", "#f08fa8", "#e8853c", "#5fc4d8"];

// 벽과 바닥
function shell(p, w, h, th) {
  const { R } = p, W = w * T, H = h * T, d = th.deco;
  R(0, 0, W, 26, th.wall);
  if (d === "stripe") for (let x = 0; x < W; x += 16) R(x + 7, 0, 2, 26, th.wall2);
  if (d === "panel") { R(0, 14, W, 12, th.wall2); R(0, 14, W, 1, shade(th.wall2, -.25)); for (let x = 12; x < W; x += 24) R(x, 16, 1, 9, shade(th.wall2, -.2)); }
  if (d === "dots") for (let y = 4, k = 0; y < 24; y += 8) for (let x = (y % 16 ? 4 : 12); x < W; x += 16) R(x, y, 3, 3, th.wall2[k++ % th.wall2.length]);
  if (d === "logs") for (let y = 0; y < 26; y += 6) { R(0, y + 5, W, 1, th.wall2); for (let x = (y * 7) % 40; x < W; x += 40) R(x, y + 2, 2, 2, th.wall2); }
  if (d === "planks") for (let x = 0; x < W; x += 12) { R(x, 0, 1, 26, th.wall2); R(x + 5, (x * 3) % 20, 2, 1, th.wall2); }
  if (d === "stone") for (let y = 0; y < 26; y += 8) { R(0, y + 7, W, 1, th.wall2); for (let x = (y % 16 ? 0 : 10); x < W; x += 20) R(x, y, 1, 8, th.wall2); }
  if (d === "stars") for (let i = 0; i < W / 4; i++) R(Math.floor(rr() * W), Math.floor(rr() * 25), 1, 1, rr() < .3 ? "#ffd84a" : "#fff");
  if (d === "paws") for (let y = 3, k = 0; y < 22; y += 11, k++) for (let x = k % 2 ? 4 : 16; x < W; x += 24) { R(x, y + 3, 4, 3, th.wall2); R(x - 1, y, 1, 2, th.wall2); R(x + 1, y - 1, 2, 2, th.wall2); R(x + 4, y, 1, 2, th.wall2); }
  R(0, 26, W, 6, th.trim); R(0, 26, W, 1, shade(th.trim, .25)); R(0, 31, W, 1, shade(th.trim, -.35));
  for (let y = 32; y < H; y += 8) for (let x = 0; x < W; x += 8) {
    if (th.floor === "wood") { R(x, y, 8, 8, th.f1); R(x, y + 7, 8, 1, th.f2); if ((x + (y % 16 ? 16 : 40)) % 48 === 0) R(x, y, 1, 8, th.f2); }
    if (th.floor === "check") R(x, y, 8, 8, ((x + y) / 8) % 2 ? th.f1 : th.f2);
    if (th.floor === "stone") { R(x, y, 8, 8, th.f1); if (x % 16 === 0) R(x, y, 1, 8, th.f2); if ((y - 32) % 16 === 0) R(x, y, 8, 1, th.f2); if (rr() < .25) R(x + 3, y + 4, 1, 1, th.f2); }
  }
  R(0, 32, W, 2, "#00000018");
  const dx = (w - 1) / 2 * T; // 문 앞 발판
  R(dx, H - 14, 16, 12, "#8a5c38"); R(dx + 1, H - 13, 14, 10, th.mat || "#c98a55"); for (let i = dx + 3; i < dx + 14; i += 3) R(i, H - 13, 1, 10, shade(th.mat || "#c98a55", -.18));
}

// ── 작은 그림 도구 ──
function win(p, x, y, w, h, night) {
  p.box(x, y, w, h, night ? "#1d2a5a" : "#8fd4f2");
  if (night) { p.R(x + 3, y + 3, 1, 1, "#fff"); p.R(x + w - 5, y + 5, 1, 1, "#ffd84a"); p.R(x + 6, y + h - 6, 1, 1, "#fff"); }
  else { p.R(x + 1, y + 1, w - 2, 3, "#cdeffc"); p.R(x + 1, y + h - 6, w - 2, 5, "#8ed36b"); }
  p.R(x + (w >> 1) - 1, y + 1, 2, h - 2, "#fff"); p.R(x + 1, y + (h >> 1), w - 2, 1, "#fff");
}
function curtains(p, x, y, w, h, c) { p.R(x - 4, y - 1, 7, h + 2, c); p.R(x + w - 3, y - 1, 7, h + 2, c); p.R(x - 6, y - 3, w + 12, 2, "#b4713f"); for (let i = 0; i < h; i += 4) { p.R(x - 2, y + i, 1, 2, shade(c, -.2)); p.R(x + w, y + i, 1, 2, shade(c, -.2)); } }
function framed(p, x, y, e, s = 12, bg = "#fff6dc") { p.box(x, y, s + 4, s + 4, "#b4713f"); p.R(x + 2, y + 2, s, s, bg); p.ico(e, x + 2, y + 2, s); }
function shadow(p, X, Y, w) { p.R(X + 2, Y + 13, w * T - 4, 3, "#00000022"); }
// 벽에 붙은 선반. rows: 줄마다 올려 둘 이모지 (빈 줄이면 책을 꽂는다)
function shelf(p, X, Y, w, top, rows, wood = "#8a5a3a") {
  const W = w * T, y0 = Y - top, Hh = top + 15, rh = Math.floor((Hh - 4) / rows.length);
  shadow(p, X, Y, w); p.box(X, y0, W, Hh, wood); p.R(X + 2, y0 + 2, W - 4, Hh - 4, shade(wood, -.35));
  rows.forEach((row, i) => {
    const by = y0 + 2 + (i + 1) * rh - 2;
    if (!row.length) for (let x = X + 3; x < X + W - 5;) { const bw = 2 + Math.floor(rr() * 2), bh = rh - 4 - Math.floor(rr() * 3), c = BOOKS[Math.floor(rr() * BOOKS.length)]; p.R(x, by - bh, bw, bh, c); p.R(x, by - bh + 2, bw, 1, shade(c, .4)); x += bw + 1; }
    else row.forEach((e, k) => { const sw = (W - 4) / row.length; p.ico(e, X + 2 + k * sw + (sw - 12) / 2, by - 12, 12); });
    p.R(X + 1, by, W - 2, 2, shade(wood, .2));
  });
}
function counter(p, X, Y, w, items = [], top = "#e2b27a", front = "#a8683c") {
  const W = w * T; shadow(p, X, Y, w); p.box(X, Y - 4, W, 18, front); p.R(X, Y - 7, W, 4, p.o); p.R(X + 1, Y - 6, W - 2, 2, top);
  for (let x = X + 12; x < X + W - 4; x += 12) p.R(x, Y - 2, 1, 14, shade(front, -.25));
  items.forEach((e, k) => p.ico(e, X + 6 + k * (W - 24) / Math.max(1, items.length - 1), Y - 19, 12));
}
function table(p, X, Y, w, items = [], c = "#c98a55") {
  const W = w * T; shadow(p, X, Y, w); p.R(X + 3, Y + 2, 2, 11, p.o); p.R(X + W - 5, Y + 2, 2, 11, p.o);
  p.box(X + 1, Y - 3, W - 2, 7, c); p.R(X + 2, Y - 2, W - 4, 2, shade(c, .25));
  items.forEach((e, k) => p.ico(e, X + 3 + k * (W - 18) / Math.max(1, items.length - 1), Y - 15, 12));
}
function vitrine(p, X, Y, e) { shadow(p, X, Y, 1); p.box(X + 1, Y + 2, 14, 12, "#8a6a4a"); p.box(X + 1, Y - 14, 14, 17, "#d8eef6"); p.ico(e, X + 2, Y - 12, 12); p.R(X + 3, Y - 12, 1, 7, "#ffffffcc"); p.R(X + 5, Y - 12, 1, 3, "#ffffffcc"); }
function tinted(e, s, col, line) { // 이모지 모양만 따서 한 가지 색으로 (화석 뼈 등)
  const src = iconSprite(e, s), [c, g] = mk(s + 2, s + 2), [m, mg] = mk(s, s);
  mg.drawImage(src, 0, 0); mg.globalCompositeOperation = "source-atop";
  mg.fillStyle = line; mg.fillRect(0, 0, s, s); for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(m, dx, dy);
  mg.fillStyle = col; mg.fillRect(0, 0, s, s); mg.fillStyle = shade(col, -.2); for (let x = 2; x < s; x += 4) mg.fillRect(x, 0, 1, s); g.drawImage(m, 1, 1);
  return c;
}
const CHALK = { // 칠판 글씨 (3×5칸)
  "1": [".#.", "##.", ".#.", ".#.", "###"], "2": ["##.", "..#", ".#.", "#..", "###"], "3": ["##.", "..#", ".#.", "..#", "##."],
  "+": ["...", ".#.", "###", ".#.", "..."], "=": ["...", "###", "...", "###", "..."],
  A: [".#.", "#.#", "###", "#.#", "#.#"], U: ["#.#", "#.#", "#.#", "#.#", "###"],
  r: ["...", "#.#", "##.", "#..", "#.."], i: [".#.", "...", "##.", ".#.", "###"], s: ["...", ".##", "#..", "..#", "##."],
  l: ["##.", ".#.", ".#.", ".#.", "###"], a: ["...", ".##", "#.#", "#.#", ".##"], B: ["##.", "#.#", "##.", "#.#", "##."], C: [".##", "#..", "#..", "#..", ".##"],
};
function chalk(p, s, x, y) { [...s].forEach((ch, k) => (CHALK[ch] || []).forEach((row, j) => [...row].forEach((c, i) => { if (c === "#") p.R(x + k * 8 + i * 2, y + j * 2, 2, 2, "#f4f6f0"); }))); }

// 크리스마스 장식
function xmasTree(p, X, Y) { // 2칸짜리 큰 트리
  const cx = X + 16, G = ["#2f7a45", "#3f9a55", "#58b86a"];
  p.R(X + 3, Y + 12, 26, 3, "#00000022"); p.box(cx - 4, Y + 2, 8, 11, "#8a5c38");
  for (let k = 0; k < 3; k++) for (let j = 0; j < 14; j++) {
    const y = Y - 36 + k * 12 + j, hw = Math.round(2 + k * 3 + j * (.62 + k * .08));
    p.R(cx - hw - 1, y, hw * 2 + 2, 1, p.o); p.R(cx - hw, y, hw * 2, 1, G[k]); p.R(cx - hw, y, Math.max(1, hw >> 1), 1, shade(G[k], .2));
  }
  for (let j = 0; j < 36; j += 3) { const y = Y - 34 + j, hw = 1 + j * .45; p.R(Math.round(cx - hw + (j * 7) % (hw * 2 + 1)), y, 2, 1, "#fff6c0"); } // 반짝이는 전구
  [[-5, -24, "#e0483e"], [5, -18, "#ffd84a"], [-8, -10, "#3f7fe0"], [7, -6, "#e0483e"], [-2, -14, "#f08fa8"], [0, -2, "#ffd84a"], [-11, 0, "#e0483e"], [11, 1, "#3f7fe0"]]
    .forEach(([dx, dy, c]) => { p.R(cx + dx - 1, Y + dy - 1, 4, 4, p.o); p.R(cx + dx, Y + dy, 2, 2, c); p.R(cx + dx, Y + dy, 1, 1, "#fff"); });
  p.ico("⭐", cx - 7, Y - 49, 14);
}
function garland(p, W) { // 벽 위쪽 전구 줄
  const C = ["#e0483e", "#ffd84a", "#3f7fe0", "#4fc46a", "#f08fa8"];
  for (let x = 0; x < W; x += 2) p.R(x, 2 + Math.round(Math.abs(Math.sin(x / 24 * Math.PI)) * 4), 2, 2, "#2f7a45");
  for (let x = 12, k = 0; x < W; x += 24, k++) { const y = 2 + Math.round(Math.abs(Math.sin(x / 24 * Math.PI)) * 4); p.R(x - 1, y + 2, 3, 4, C[k % C.length]); p.R(x - 1, y + 2, 1, 1, "#fff"); }
}
function snowWin(p, x, y, w, h) { // 눈 오는 창문
  p.box(x, y, w, h, "#9fc4e8"); p.R(x + 1, y + h - 5, w - 2, 4, "#fff"); p.R(x + 1, y + 1, w - 2, 2, "#c8def4");
  for (let i = 0; i < 7; i++) p.R(x + 2 + (i * 7) % (w - 4), y + 3 + (i * 5) % (h - 9), 1, 1, "#fff");
  p.R(x + (w >> 1) - 1, y + 1, 2, h - 2, "#fff"); p.R(x + 1, y + (h >> 1), w - 2, 1, "#fff");
}
function wreath(p, x, y) { p.oval(x, y, 9, 9, p.o); p.oval(x, y, 8, 8, "#2f7a45"); p.oval(x, y, 4, 4, "#f6ead0"); for (const [a, b] of [[-6, -3], [5, -4], [-4, 5], [6, 3], [0, -7]]) p.R(x + a, y + b, 2, 2, "#e0483e"); p.R(x - 3, y + 6, 6, 3, "#e0483e"); p.R(x - 1, y + 7, 2, 4, "#c0303a"); }

// ── 하늘이네 집 그림 도구 ──
const HOME_FLOOR = { c: ["#ecc994", "#d9b07a"], k: ["#dca870", "#c48e56"], i: ["#f0c79a", "#dcae80"], b: ["#c99a6a", "#b0804f"], g: ["#c8cdd2", "#b2b8be"], h: ["#eef0f2", "#c4c8cc"], D: ["#eef0f2", "#c4c8cc"], t: ["#7d8a94", "#68747e"] };
const HOME_PAPER = { c: "#efe2f4", g: "#e4e8ec", k: "#f6eedf", i: "#ffdde8", h: "#f6eedf", D: "#f6eedf", t: "#dff0f4", b: "#e0eaf4" };
function homePaint(p, plan) {
  const { R } = p, H = plan.length, W = plan[0].length, at = (x, y) => (plan[y] || "")[x] || "#", wall = (x, y) => at(x, y) === "#";
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // 바닥
    const z = at(x, y), X = x * T, Y = y * T; if (z === "#") continue; const [a, b] = HOME_FLOOR[z];
    if (z === "g" || z === "t") { R(X, Y, 16, 16, a); R(X, Y + 15, 16, 1, b); R(X + 15, Y, 1, 16, b); R(X, Y + 7, 16, 1, b); R(X + 7, Y, 1, 16, b); }
    else if (z === "h" || z === "D") { R(X, Y, 16, 16, a); for (const [u, v] of [[0, 3], [8, 11]]) { R(X + u + 2, Y + v, 4, 1, b); R(X + u + 1, Y + v + 1, 1, 3, b); R(X + u + 6, Y + v + 1, 1, 3, b); R(X + u + 2, Y + v + 4, 4, 1, b); } }
    else for (let j = 0; j < 16; j += 8) { R(X, Y + j, 16, 8, a); R(X, Y + j + 7, 16, 1, b); R(X + ((x * 5 + y * 3 + j) % 3) * 5 + 1, Y + j, 1, 7, b); }
  }
  const rug = (cx, cy, r1, r2, c1, c2) => { p.oval(cx, cy, r1 + 1, r2 + 1, p.o); p.oval(cx, cy, r1, r2, c1); p.oval(cx, cy, r1 - 4, r2 - 3, c2); };
  rug(5 * T + 4, 18 * T + 8, 34, 22, "#9ab8d8", "#c8dcef"); // 거실 러그
  rug(16 * T + 8, 7 * T + 10, 22, 13, "#e87aa4", "#ffc4d8"); // 하늘이 방 러그
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // 벽
    if (!wall(x, y)) continue; const X = x * T, Y = y * T, cap = "#d8cab6", edge = "#8a7660";
    const top2 = y < 2 && !wall(x, 2), below = at(x, y + 1);
    if (top2) { // 맨 위 바깥벽: 두 칸짜리 벽면
      if (y === 0) { R(X, 0, 16, 4, cap); R(X, 4, 16, 28, HOME_PAPER[at(x, 2)]); R(X, 26, 16, 5, "#fff"); R(X, 31, 16, 1, edge); }
      continue;
    }
    if (below !== "#" && y >= 2) { R(X, Y, 16, 5, cap); R(X, Y + 4, 16, 1, edge); R(X, Y + 5, 16, 9, HOME_PAPER[below]); R(X, Y + 13, 16, 3, "#fff"); R(X, Y + 15, 16, 1, edge); }
    else { R(X, Y, 16, 16, cap); for (let k = 3; k < 16; k += 6) R(X + 2, Y + k, 12, 1, "#cdbea8"); }
    if (y >= 2 && !wall(x - 1, y) && x > 0) R(X, Y, 1, 16, edge);
    if (!wall(x + 1, y) && x < W - 1) R(X + 15, Y, 1, 16, edge);
    if (y >= 2 && !wall(x, y - 1)) R(X, Y, 16, 1, edge);
  }
  // 창문: 옷방(넓힌 베란다 창), 다용도 베란다, 안쪽 창
  snowWin(p, 14, 6, 40, 18); for (const x of [8, 11, 14, 17]) snowWin(p, x * T + 2, 6, 28, 18);
  garland(p, 6 * T); garland(p, 20 * T);
  for (const x of [14, 16, 18]) { p.box(x * T + 3, 4 * T + 5, 26, 8, "#bcd8ec"); p.R(x * T + 15, 4 * T + 6, 2, 6, "#fff"); } // 하늘이 방 창
  p.box(7 * T + 3, 4 * T + 5, 26, 8, "#bcd8ec"); p.box(10 * T + 3, 4 * T + 5, 26, 8, "#bcd8ec");
  framed(p, 14 * T + 2, 10 * T - 1, "🌈", 8); // 하늘이 방 문 옆
  p.ico("🗺️", 3 * T, 10 * T + 4, 10); framed(p, 1 * T + 4, 10 * T + 1, "👨‍👩‍👧", 8); // 현관 벽 가족사진
  // 현관문 (왼쪽)
  R(0, 12 * T - 12, 6, 28, p.o); R(1, 12 * T - 11, 4, 26, "#8a5a36"); R(3, 12 * T + 2, 2, 2, "#ffd84a"); wreath(p, 9, 12 * T - 16);
  R(T + 1, 12 * T + 3, 13, 11, "#8a5c38"); R(T + 2, 12 * T + 4, 11, 9, "#c0303a");
  // 하늘이 침대 (오른쪽 아래, 세로)
  const bx = 19 * T, by = 8 * T; R(bx + 1, by - 6, 14, 6, p.o); R(bx + 2, by - 5, 12, 4, "#f08fa8");
  p.box(bx, by - 2, 16, 34, "#fff"); p.box(bx + 2, by, 12, 7, "#fff6f8"); p.box(bx, by + 9, 16, 23, "#ff9fb8"); p.R(bx + 1, by + 10, 14, 2, "#ffc4d8");
  for (const [a, b] of [[4, 16], [10, 22], [5, 27]]) p.ico("❤️", bx + a - 2, by + b - 2, 6);
  p.ico("🧸", bx + 1, by - 2, 9);
}
function closetWall(p, X, Y, n) { // 왼쪽 벽 붙박이장
  const H = n * T; p.R(X + 14, Y, 3, H, "#00000022"); p.box(X, Y - 10, 15, H + 10, "#f4f0ea");
  for (let k = 0; k < n; k++) { p.R(X + 1, Y + k * T + 15, 13, 1, "#c8bfb2"); p.R(X + 11, Y + k * T + 4, 2, 6, "#b89a6a"); }
  p.R(X + 1, Y - 9, 13, 3, "#e0dbd2");
}
function washer(p, X, Y, c) { shadow(p, X, Y, 1); p.box(X + 1, Y - 6, 14, 20, c); p.R(X + 2, Y - 5, 12, 3, "#c8d0d8"); p.oval(X + 8, Y + 5, 5, 5, "#6a7680"); p.oval(X + 8, Y + 5, 4, 4, "#9fd0ee"); p.R(X + 6, Y + 3, 2, 2, "#fff"); }
function kitchenRow(p, X, Y) { // 왼쪽 벽 조리대: 가스레인지, 싱크대
  p.R(X + 14, Y, 3, 80, "#00000022"); p.box(X, Y - 6, 15, 86, "#f6f6f2"); p.R(X + 1, Y - 5, 13, 84, "#d8dcdc");
  for (let k = 1; k < 5; k++) p.R(X + 1, Y + k * T - 1, 13, 1, "#b8bcbc");
  p.box(X + 2, Y + 1, 11, 22, "#3a3a40"); for (const v of [6, 16]) { p.oval(X + 7, Y + v, 3, 3, "#8a8a90"); p.oval(X + 7, Y + v, 1, 1, "#3a3a40"); }
  p.box(X + 2, Y + 38, 11, 18, "#e8eef2"); p.R(X + 3, Y + 39, 9, 16, "#b8d4e4"); p.oval(X + 7, Y + 47, 2, 2, "#8a9aa6"); p.R(X + 1, Y + 42, 2, 2, "#9aa6b2");
  p.ico("🍳", X + 1, Y + 62, 12);
}
function desk(p, X, Y) { shadow(p, X, Y, 2); p.box(X + 1, Y - 8, 30, 22, "#a8603e"); p.R(X + 2, Y - 7, 28, 3, "#c07a50"); p.ico("📒", X + 3, Y - 6, 11); p.ico("🖍️", X + 16, Y - 5, 10); p.oval(X + 16, Y + 18, 5, 3, "#4a4a52"); }
function toilet(p, X, Y) { shadow(p, X, Y, 1); p.box(X + 3, Y - 2, 10, 6, "#fff"); p.oval(X + 8, Y + 8, 5, 6, p.o); p.oval(X + 8, Y + 8, 4, 5, "#fff"); p.oval(X + 8, Y + 9, 2, 3, "#d6eef6"); }
function sink(p, X, Y) { shadow(p, X, Y, 1); p.box(X + 2, Y - 2, 12, 12, "#fff"); p.oval(X + 8, Y + 5, 4, 3, "#bfe3f2"); p.R(X + 7, Y - 1, 2, 3, "#9aa6b2"); p.ico("🧼", X + 1, Y - 10, 8); }
function tub(p, X, Y) { p.box(X, Y - 2, 32, 48, "#fff"); p.box(X + 4, Y + 2, 24, 40, "#bfe3f2"); p.R(X + 5, Y + 3, 22, 3, "#e0f3fb"); p.ico("🦆", X + 10, Y + 18, 12); p.R(X + 14, Y, 4, 3, "#9aa6b2"); }
function sofa(p, X, Y) { // 왼쪽 벽 소파 (세로)
  p.R(X + 16, Y + 2, 3, 62, "#00000022"); p.box(X, Y - 4, 17, 68, "#d8d2c4"); p.R(X + 1, Y - 3, 5, 66, "#c4bcac");
  for (const v of [2, 22, 42]) p.box(X + 6, Y + v, 10, 19, "#ece6d8");
  p.box(X + 7, Y + 6, 8, 8, "#a84a5a"); p.box(X + 7, Y + 44, 8, 8, "#7a8a9a");
}
function tvWall(p, X, Y) { p.R(X - 2, Y + 2, 3, 46, "#00000022"); p.box(X + 6, Y - 4, 10, 52, "#6a4a3a"); p.box(X + 1, Y + 4, 6, 36, "#22252c"); p.R(X + 2, Y + 6, 4, 32, "#3a4a6a"); p.R(X + 3, Y + 8, 1, 10, "#6a8ab8"); }
function bigBed(p, X, Y) { // 안방 침대: 머리맡이 오른쪽
  p.R(X + 2, Y + 30, 46, 3, "#00000022"); p.box(X + 42, Y - 6, 6, 38, "#6a4a3a");
  p.box(X, Y - 2, 44, 32, "#fff"); p.box(X + 30, Y, 11, 12, "#f4f4f4"); p.box(X + 30, Y + 15, 11, 12, "#f4f4f4");
  p.box(X, Y - 2, 28, 32, "#5a5a64"); for (let j = 0; j < 30; j += 4) for (let i = (j % 8 ? 2 : 0); i < 26; i += 4) p.R(X + 1 + i, Y - 1 + j, 2, 2, "#e8e8ee");
}

function tri(p, x, y, k) { // 눈 덮인 작은 전나무 (호그와트 가는 길 숲)
  const { R } = p, c = ["#2f6a45", "#3a7a50", "#2a5a3a"][k];
  R(x + 6, y + 18, 4, 5, "#6a4632"); for (let i = 0; i < 9; i++) { R(x + 8 - i, y + 2 + i * 2, i * 2, 2, c); if (i % 3 === 0) R(x + 8 - i, y + 2 + i * 2, i * 2, 1, "#f4f8ff"); }
}
function archDoor(p, X, c) { // 벽에 난 둥근 문 (호그와트 연회장 양옆)
  p.R(X, 4, 16, 28, "#3a3848"); p.R(X + 2, 8, 12, 24, c); p.R(X + 4, 6, 8, 2, c); p.R(X + 7, 8, 2, 24, "#00000033"); p.R(X + 11, 18, 2, 2, "#ffd84a");
}
// ───────── 방마다 ─────────
const ROOM_DEFS = {
  // 하늘이네 집 (위: 옷방·다용도 베란다·부엌·하늘이 방, 가운데: 현관·거실·욕실, 아래: 안방·안방 욕실)
  // 왼쪽 위 베란다는 옷방으로, 아래 베란다는 거실과 안방으로 넓혔어요
  home: {
    w: 20, h: 24, door: [0, 12], enter: [1, 12, 3], light: [5, 18],
    plan: [ // c 옷방  g 베란다  k 부엌·거실  i 하늘이 방  h 현관  t 욕실  b 안방  # 벽  D 현관문
      "####################",
      "####################",
      "cccccc#ggggggggggggg",
      "cccccc#ggggggggggggg",
      "cccccc###g##########",
      "cccccc#kkkkk#iiiiiii",
      "cccccc#kkkkk#iiiiiii",
      "cccccc#kkkkk#iiiiiii",
      "cccccc#kkkkk#iiiiiii",
      "cccccc#kkkkk#iiiiiii",
      "#####c#kkkkk#i######",
      "hhhhkkkkkkkkkkk#tttt",
      "Dhhhkkkkkkkkkkkttttt",
      "hhhhkkkkkkkkkkk#tttt",
      "kkkkkkkkkk#b########",
      "kkkkkkkkkk#bbbbbbbbb",
      "kkkkkkkkkk#bbbbbbbbb",
      "kkkkkkkkkk#bbbbbbbbb",
      "kkkkkkkkkk#bbbbbbbbb",
      "kkkkkkkkkk#bbbbbbbbb",
      "kkkkkkkkkk#bbbbbbbbb",
      "kkkkkkkkkk#bbbbb#t##",
      "kkkkkkkkkk#bbbbb#ttt",
      "kkkkkkkkkk#bbbbb#ttt",
    ],
    paint(p) { homePaint(p, this.plan); },
    things: [
      // 옷방
      { x: 0, y: 2, h: 7, draw: (p, X, Y) => closetWall(p, X, Y, 7), name: "붙박이장", closet: 1 },
      { x: 5, y: 2, top: 14, draw: (p, X, Y) => { p.box(X + 2, Y - 14, 12, 28, "#c9a77c"); p.R(X + 4, Y - 12, 8, 23, "#cfe9f6"); p.R(X + 5, Y - 11, 2, 12, "#fff"); }, name: "전신 거울", say: ["거울 속에 내가 있어!\n오늘 옷 정말 잘 어울린다~", "거울아 거울아,\n세상에서 누가 제일 멋쟁이니? …바로 나!"] },
      { x: 3, y: 6, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.oval(X + 8, Y + 6, 7, 5, p.o); p.oval(X + 8, Y + 6, 6, 4, "#e8a0b8"); p.oval(X + 8, Y + 5, 4, 2, "#f6c6d6"); }, name: "푹신 의자", say: ["옷 갈아입을 때 앉는 동그란 의자야.\n폭신폭신~"] },
      // 다용도 베란다
      { x: 7, y: 2, draw: (p, X, Y) => washer(p, X, Y, "#f4f6f8"), name: "세탁기", say: ["윙윙~ 빨래가 빙글빙글 돌아가고 있어!", "세탁기 안에서 거품이 보글보글~"] },
      { x: 8, y: 2, draw: (p, X, Y) => washer(p, X, Y, "#e2e6ea"), name: "건조기", say: ["따끈따끈 보송보송!\n건조기에서 꺼낸 수건은 정말 포근해."] },
      { x: 12, y: 2, w: 3, draw: (p, X, Y) => { shadow(p, X, Y, 3); p.R(X + 2, Y - 10, 2, 24, p.o); p.R(X + 42, Y - 10, 2, 24, p.o); p.R(X + 2, Y - 10, 42, 2, p.o); [["#ffd84a", 6], ["#8fd4f2", 16], ["#ff9fb8", 28], ["#fff", 36]].forEach(([c, x]) => p.box(X + x, Y - 8, 7, 12, c)); }, name: "빨래 건조대", say: ["내 양말이랑 수건이 나란히 말라 가고 있어.", "햇볕에 바싹 말리면 냄새도 좋아!"] },
      { x: 18, y: 2, w: 2, draw: (p, X, Y) => { shadow(p, X, Y, 2); p.ico("🪴", X, Y - 4, 15); p.ico("🌵", X + 16, Y - 2, 13); }, name: "화분", say: ["베란다에서 쑥쑥 자라는 화분들!\n물은 일주일에 한 번만 줘도 된대."] },
      // 부엌 (식탁 없음)
      { x: 7, y: 5, h: 5, draw: (p, X, Y) => kitchenRow(p, X, Y), name: "부엌 조리대", say: ["싱크대랑 가스레인지가 나란히 있어.\n불 쓸 때는 꼭 어른이랑 같이!", "보글보글~ 엄마가 맛있는 걸 만들고 있나 봐!"] },
      { x: 11, y: 5, top: 16, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.box(X + 1, Y - 16, 14, 30, "#eef2f6"); p.R(X + 2, Y - 3, 12, 1, "#b8c2cc"); p.R(X + 11, Y - 12, 1, 6, "#9aa6b2"); p.R(X + 11, Y + 1, 1, 6, "#9aa6b2"); p.ico("⭐", X + 3, Y - 13, 7); }, name: "냉장고", say: ["냉장고 문에 내가 그린 그림이 붙어 있어!", "냉장고 안에 딸기랑 우유가 있어.\n간식은 엄마한테 물어보고 먹기!"] },
      // 하늘이 방: 책상은 위, 침대는 오른쪽 아래에 세로로
      { x: 16, y: 5, w: 2, top: 8, draw: (p, X, Y) => desk(p, X, Y), name: "내 책상", say: ["내 책상! 색연필이랑 스케치북이 있어.", "책상 위에 산타 할아버지께 쓴 편지가 있어. 비밀이야!"] },
      { x: 13, y: 5, top: 6, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.box(X + 2, Y - 6, 12, 20, "#f6d0dc"); p.ico("🐷", X, Y - 13, 16); } , pig: 1 },
      { x: 19, y: 8, h: 2, hidden: true, bed: 1 },
      { x: 19, y: 5, top: 4, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.R(X + 7, Y, 2, 14, "#8a5c38"); p.box(X + 2, Y - 4, 12, 9, "#ff8fb0"); p.R(X + 3, Y - 3, 10, 1, "#ffc4d6"); p.R(X + 5, Y + 1, 6, 1, p.o); p.R(X + 13, Y - 8, 1, 6, p.o); p.R(X + 13, Y - 8, 3, 3, "#e0483e"); p.ico("💌", X + 3, Y - 14, 10); }, name: "💌 편지함", letter: 1 },
      { x: 15, y: 9, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.box(X + 1, Y + 1, 14, 12, "#ffcf6a"); p.R(X + 1, Y + 4, 14, 1, p.o); p.ico("🧸", X + 2, Y - 8, 12); }, name: "장난감 상자", say: ["장난감 상자에 인형이랑 블록이 가득!\n다 놀고 나면 제자리에 쏙~"] },
      // 현관
      { x: 0, y: 11, w: 2, top: 6, draw: (p, X, Y) => { shadow(p, X, Y, 2); p.box(X, Y - 6, 32, 20, "#5a4036"); p.R(X + 2, Y - 4, 13, 16, "#6e5044"); p.R(X + 17, Y - 4, 13, 16, "#6e5044"); p.R(X + 13, Y + 2, 1, 4, "#d8b070"); p.R(X + 18, Y + 2, 1, 4, "#d8b070"); }, name: "신발장", say: ["신발장에 내 운동화랑 장화가 있어.\n나갈 땐 신발 꼭 신기!"] },
      // 욕실
      { x: 16, y: 11, draw: (p, X, Y) => toilet(p, X, Y), name: "변기", say: ["볼일 보고 물 내리기! 쏴아~\n그리고 손 씻기도 잊지 말기!"] },
      { x: 17, y: 11, draw: (p, X, Y) => sink(p, X, Y), name: "세면대", say: ["뽀득뽀득 손 씻기!\n비누 거품을 내서 30초 동안 싹싹~"] },
      { x: 18, y: 11, w: 2, h: 3, draw: (p, X, Y) => tub(p, X, Y), name: "욕조", bath: 1 },
      // 거실 (아래 베란다까지 넓어짐)
      { x: 0, y: 16, h: 4, draw: (p, X, Y) => sofa(p, X, Y), name: "소파", say: ["푹신한 소파! 가족이 다 같이 앉아서\n영화 보는 시간이 제일 좋아.", "소파 쿠션 밑에서 동전을 찾았…\n…아니, 사탕 껍질이었어!"] },
      { x: 3, y: 17, h: 2, draw: (p, X, Y) => { shadow(p, X, Y + 16, 1); p.box(X + 1, Y - 2, 14, 32, "#8a4a32"); p.R(X + 2, Y - 1, 12, 2, "#a8603e"); p.ico("📚", X + 2, Y + 2, 11); p.ico("🍊", X + 3, Y + 15, 10); }, name: "거실 탁자", say: ["탁자 위에 그림책이랑 귤이 있어.\n귤 하나 까 먹을까?"] },
      { x: 9, y: 16, h: 3, top: 4, draw: (p, X, Y) => tvWall(p, X, Y), name: "텔레비전", say: ["텔레비전은 하루에 조금만!\n아빠랑 약속했어.", "지금은 퀴즈마을 놀이가 더 재밌어!"] },
      { x: 7, y: 21, w: 2, top: 36, draw: (p, X, Y) => xmasTree(p, X, Y), name: "크리스마스 트리", say: ["우리 가족이 같이 꾸민 트리야!\n반짝반짝 전구가 예쁘다.", "트리 아래에 선물을 놓아 둘 거야.\n산타 할아버지, 꼭 와 주세요!"] },
      { x: 0, y: 22, w: 2, draw: (p, X, Y) => { shadow(p, X, Y, 2); p.ico("🪴", X, Y - 6, 16); p.ico("🎹", X + 16, Y - 2, 13); }, name: "넓어진 거실 창가", say: ["원래 베란다였던 곳이야.\n거실이 넓어져서 뛰어놀기 좋아!", "창밖으로 하얀 눈이 펑펑 내려!"] },
      // 안방 (아래 베란다까지 넓어짐)
      { x: 17, y: 16, w: 3, h: 2, draw: (p, X, Y) => bigBed(p, X, Y), name: "엄마 아빠 침대", say: ["엄마 아빠 침대는 엄청 커!\n가끔 여기서 같이 자고 싶어.", "베개가 두 개, 아니 세 개!\n내 베개도 있었나?"] },
      { x: 13, y: 15, w: 2, top: 10, draw: (p, X, Y) => shelf(p, X, Y, 2, 10, [["🕰️", "🖼️"]], "#a8784a"), name: "서랍장", say: ["서랍장 위에 가족사진이 있어!\n내가 아기였을 때 사진이래."] },
      { x: 11, y: 23, w: 2, draw: (p, X, Y) => { shadow(p, X, Y, 2); p.box(X + 2, Y - 2, 28, 14, "#c9a77c"); p.ico("🧺", X + 9, Y - 10, 13); }, name: "넓어진 안방 창가", say: ["원래 베란다였던 곳이야.\n햇볕이 잘 들어서 따뜻해."] },
      // 안방 욕실
      { x: 19, y: 22, draw: (p, X, Y) => sink(p, X, Y), name: "세면대", say: ["안방 욕실 세면대야.\n아빠 면도기가 있으니 만지면 안 돼!"] },
      { x: 18, y: 23, draw: (p, X, Y) => toilet(p, X, Y), name: "변기", say: ["안방 욕실 변기야.\n쓰고 나서 뚜껑 닫기!"] },
    ],
  },

  // 새싹 유치원: 칠판 앞에 Sunny 선생님과 Jack 선생님, 책상마다 A반 친구들
  school: { // 새싹 유치원 A반: 크리스마스 꾸미기
    w: 19, h: 10, th: { wall: "#f6ead0", deco: "panel", wall2: "#e2cfa8", trim: "#8f6a4a", floor: "wood", f1: "#e8c48a", f2: "#cda06a", mat: "#c0303a" },
    wall(p) {
      snowWin(p, 22, 6, 24, 18); snowWin(p, 258, 6, 24, 18);
      p.box(88, 2, 128, 23, "#8a5c38"); p.R(90, 4, 124, 17, "#2f5d46"); p.R(90, 21, 124, 3, "#b4713f"); p.R(190, 20, 7, 2, "#fff"); p.R(200, 20, 6, 2, "#e0483e");
      chalk(p, "Class A", 125, 7); p.R(96, 6, 2, 2, "#fff"); p.R(206, 15, 2, 2, "#fff"); p.R(100, 16, 1, 1, "#fff"); p.R(203, 8, 1, 1, "#fff");
      garland(p, 19 * T);
      wreath(p, 66, 14); wreath(p, 238, 14);
      for (const [x, c] of [[52, "#e0483e"], [226, "#4fc46a"], [76, "#4fc46a"], [250, "#e0483e"]]) { p.R(x, 20, 1, 3, "#fff"); p.box(x - 2, 22, 5, 5, c); p.R(x - 2, 22, 5, 2, "#fff"); }
    },
    things: [
      { x: 0, y: 2, w: 2, top: 20, draw: (p, X, Y) => shelf(p, X, Y, 2, 20, [["🎅", "⛄"], []]), name: "학급 문고", say: ["크리스마스 그림책이 가득해!\n'산타 할아버지의 선물 썰매'가 제일 인기래.", "선반 위에서 눈사람 인형이 웃고 있어."] },
      { x: 8, y: 3, w: 3, draw: (p, X, Y) => table(p, X, Y, 3, ["🍎", "🔔", "📚"], "#b4713f"), name: "선생님 책상", say: ["반짝반짝 빨간 사과와 작은 종이 놓여 있어.\n딸랑딸랑!", "칭찬 스티커가 가득해!\n오늘은 누가 받을까?"] },
      { x: 17, y: 2, w: 2, top: 36, draw: (p, X, Y) => xmasTree(p, X, Y), name: "크리스마스 트리", say: ["우아, 반짝반짝 크리스마스 트리!\n꼭대기에 커다란 별이 빛나.", "A반 친구들이 만든 장식이 달려 있어.\n이건 누가 만들었을까?"] },
      { x: 17, y: 3, w: 2, draw: (p, X, Y) => { shadow(p, X, Y, 2); p.ico("🎁", X, Y - 4, 14); p.ico("🎁", X + 16, Y - 2, 13); p.ico("🧸", X + 9, Y - 9, 12); }, name: "선물 상자", say: ["선물 상자에 '크리스마스까지 열지 마세요!'\n라고 쓰여 있어. 궁금하다!", "흔들어 보니 달그락 소리가 나.\n뭐가 들어 있을까?"] },
      { x: 2, y: 2, top: 8, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.R(X + 7, Y, 2, 12, p.o); p.box(X + 3, Y + 10, 10, 4, "#8a5c38"); p.ico("🌍", X, Y - 10, 16); }, name: "지구본", say: ["빙글빙글 지구본!\n산타 할아버지는 북극에 사신대."] },
      { x: 0, y: 8, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("⛄", X - 1, Y - 8, 18); }, name: "눈사람", say: ["솜으로 만든 눈사람이야.\n당근 코가 귀여워!"] },
      { x: 18, y: 8, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("🦌", X - 1, Y - 8, 18); }, name: "루돌프 인형", say: ["빨간 코 루돌프 인형!\n코를 누르니까 반짝 빛나!"] },
      ...[[2, 5, "leo"], [6, 5, "mia"], [11, 5, "lily"], [15, 5, "noah"], [2, 8, "maxkid"], [6, 8, "zoe"], [11, 8, "ruby"]].map(([x, y, via], i) => ({ x, y, w: 2, via,
        draw: (p, X, Y) => table(p, X, Y, 2, [["🦖", "🚗"], ["🖍️", "🎨"], ["❄️", "🎤"], ["🧱", "🏰"], ["✂️", "📄"], ["📕", "🎀"], ["✉️", "✏️"]][i], ["#ffb4b4", "#b4e0ff", "#d8c4ff", "#ffe08a", "#b4f0c4", "#ffc8e8", "#ffd8a8"][i]) })),
      { x: 15, y: 8, w: 2, draw: (p, X, Y) => table(p, X, Y, 2, ["📒", "🖍️"], "#c8f0ff"), get name() { return ME.nick + " 자리"; }, say: ["내 자리야! 서랍에 크리스마스 카드가 들어 있어.", "책상에 '산타 할아버지께'라고 쓴 편지가 있어.\n어떤 선물을 부탁할까?"] },
    ],
  },

  // 사촌 언니네 집: 보드게임 박사 큰아빠, 상냥한 큰엄마, 공놀이 좋아하는 토비. 크리스마스 준비 중!
  cousin: {
    w: 11, h: 8, th: { wall: "#fbe4e8", deco: "stripe", wall2: "#f6cdd6", trim: "#a8365e", floor: "wood", f1: "#e8c48a", f2: "#d8ad74", mat: "#c0303a" },
    wall(p) {
      snowWin(p, 58, 6, 24, 18); snowWin(p, 96, 6, 24, 18);
      garland(p, 11 * T); wreath(p, 47, 13);
      framed(p, 22, 6, "👨‍👩‍👧", 12); // 가족사진
    },
    floor(p) { // 토비 방석과 공
      p.oval(40, 104, 11, 6, p.o); p.oval(40, 104, 10, 5, "#e0483e"); p.oval(40, 103, 7, 3, "#f08a7a");
      p.ico("🎾", 52, 106, 8); p.ico("🦴", 22, 106, 9);
    },
    things: [
      { x: 0, y: 2, w: 2, top: 20, draw: (p, X, Y) => shelf(p, X, Y, 2, 20, [["🎲", "♟️"], ["🧩", "🃏"]], "#6a4a3a"), name: "보드게임 선반", say: ["보드게임이 한가득!\n큰아빠가 모은 게임이 백 개도 넘는대.", "체스, 바둑, 윷놀이, 퍼즐…\n오늘은 뭘 하고 놀까?"] },
      { x: 4, y: 4, w: 2, draw: (p, X, Y) => table(p, X, Y, 2, ["♟️", "🎲"], "#8a5c38"), name: "게임 탁자", say: ["체스판 위에 말들이 줄지어 서 있어.\n큰아빠랑 한 판 해 볼까?"] },
      { x: 7, y: 2, w: 2, draw: (p, X, Y) => counter(p, X, Y, 2, ["🍪", "🥛"], "#f6e2c0", "#c07a8a"), name: "부엌 조리대", say: ["큰엄마가 구운 진저브레드 쿠키 냄새가 솔솔~", "우유랑 쿠키는 산타 할아버지 드릴 거래!"] },
      { x: 9, y: 2, w: 2, top: 36, draw: (p, X, Y) => xmasTree(p, X, Y), name: "크리스마스 트리", say: ["사촌 언니랑 같이 꾸민 트리야!\n꼭대기 별은 큰아빠가 달았대.", "트리 아래에 토비 선물도 있대.\n멍멍! 무슨 선물일까?"] },
      { x: 10, y: 6, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("🎁", X, Y - 4, 15); }, name: "선물 상자", say: ["리본에 '토비에게'라고 쓰여 있어.\n새 공이 들어 있으려나?"] },
      { x: 0, y: 6, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("🧦", X, Y - 6, 15); }, name: "크리스마스 양말", say: ["커다란 빨간 양말!\n산타 할아버지가 선물을 넣어 주신대."] },
    ],
  },

  // 도서관: 위인전과 그리스 로마 신화 책이 가득. 사서 선생님은 대출 창구 뒤에
  books: {
    w: 11, h: 8, th: { wall: "#e4efe8", deco: "panel", wall2: "#b8d4c4", trim: "#2f5a4a", floor: "wood", f1: "#b98a5a", f2: "#9a6a40", mat: "#2f7a6a" },
    wall(p) { win(p, 66, 4, 44, 19); curtains(p, 66, 4, 44, 19, "#2f7a6a"); framed(p, 50, 5, "🏛️", 10); framed(p, 113, 5, "⚡", 10); },
    floor(p) { p.oval(88, 86, 46, 22, "#2f5a4a"); p.oval(88, 86, 42, 19, "#3f8a7a"); p.oval(88, 86, 30, 12, "#5aa894"); },
    things: [
      { x: 0, y: 2, w: 3, top: 22, draw: (p, X, Y) => shelf(p, X, Y, 3, 22, [[], []]), name: "위인전 책장", say: ["'세종대왕' 책이 꽂혀 있어.\n백성을 위해 한글을 만드신 임금님!", "'이순신' 책이다.\n거북선을 타고 나라를 지킨 장군님이야.", "'에디슨' 책을 펼쳤어.\n'천재는 1%의 영감과 99%의 노력'이래!", "'헬렌 켈러' 책이야.\n보지도 듣지도 못했지만 포기하지 않았대."] },
      { x: 8, y: 2, w: 3, top: 22, draw: (p, X, Y) => shelf(p, X, Y, 3, 22, [[], []]), name: "그리스 로마 신화 책장", say: ["'그리스 로마 신화' 1권!\n올림포스산에 사는 열두 신 이야기래.", "제우스가 번개를 던지는 그림이 있어. 우르릉 쾅!", "'페르세우스와 메두사'…\n메두사 눈을 보면 돌이 된대! 으스스~", "'이카로스의 날개'…\n해에 너무 가까이 가면 안 돼!"] },
      { x: 4, y: 3, w: 3, via: "story", draw: (p, X, Y) => counter(p, X, Y, 3, ["📕", "🏺", "📗"], "#c8e0d4", "#2f5a4a") },
      { x: 1, y: 5, w: 2, draw: (p, X, Y) => table(p, X, Y, 2, ["📖", "🦉"]), name: "책 읽는 탁자", say: ["부엉이 인형이 책을 지키고 있어.\n부엉이는 지혜의 여신 아테나의 새래!"] },
      { x: 8, y: 5, w: 2, draw: (p, X, Y) => table(p, X, Y, 2, ["📘", "⚓"]), name: "책 읽는 탁자", say: ["'오디세우스의 모험'이 펼쳐져 있어.\n10년 동안 바다를 떠돌았대!"] },
      { x: 10, y: 6, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("🪴", X, Y - 6, 16); } },
    ],
  },

  // 호그와트 가는 길: 눈 덮인 숲 사이 돌길, 관문 다섯 개(그림은 게임이 그린다), 맨 위에 성
  hogpath: {
    w: 11, h: 40, door: [5, 39],
    plan: Array.from({ length: 40 }, (_, y) => y === 2 ? "###########" : y === 3 ? "#####.#####" : y === 25 ? "###......##" : "###.....###"), // 양쪽은 숲, 가운데 돌길, 성 (25번째 줄 오른쪽은 퀴디치 경기장 가는 비밀 통로)문은 (5, 3)
    paint(p) {
      const { R } = p, W = 11 * T;
      R(0, 0, W, 40 * T, "#e8f0fa");
      for (let y = 64; y < 40 * T; y += 16) for (let x = 48; x < 128; x += 16) { R(x, y, 16, 16, (x + y) % 32 ? "#cfc8bc" : "#d8d2c6"); R(x, y + 15, 16, 1, "#b4ac9e"); R(x + 15, y, 1, 16, "#b4ac9e"); if ((x * 3 + y) % 5 === 0) R(x + 4, y + 6, 4, 2, "#fff"); }
      R(46, 64, 2, 40 * T - 64, "#f4f8ff"); R(128, 64, 2, 40 * T - 64, "#f4f8ff");
      for (let y = 40; y < 40 * T; y += 22) for (const x of [4, 24, 136, 156]) { if (x > 100 && Math.abs(y - 24 * T) < 30) continue; const k = (x + y) % 3; tri(p, x + (y % 44 ? 0 : 6), y, k); }
      // 비밀 통로: 숲 사이로 난 좁은 길과 어두운 굴, 작은 깃발
      for (let x = 128; x < 146; x += 2) R(x, 25 * T + 2, 2, 12, (x / 2) % 2 ? "#cfc8bc" : "#c2baac");
      tri(p, 138, 22 * T - 4, 1); tri(p, 158, 22 * T, 2); tri(p, 160, 27 * T + 2, 0);
      p.box(146, 24 * T + 2, 26, 30, "#2a3a2a"); R(149, 24 * T + 6, 20, 26, "#101a14"); R(149, 24 * T + 6, 20, 3, "#1e2a20");
      for (let i = 0; i < 6; i++) R(150 + i * 3, 24 * T + 10 + (i % 2) * 6, 1, 1, "#ffd84a88");
      R(142, 23 * T + 6, 1, 14, "#6a4a30"); R(143, 23 * T + 6, 8, 5, "#b8302a"); R(143, 23 * T + 8, 8, 1, "#ffd84a");
      // 성: 밤하늘, 탑, 불 켜진 창문, 가운데 큰 문
      R(0, 0, W, 64, "#1f2a5a"); for (let i = 0; i < 40; i++) R(Math.floor(rr() * W), Math.floor(rr() * 30), 1, 1, rr() < .3 ? "#ffd84a" : "#fff");
      R(4, 26, 7 * 24, 38, "#7a7890");
      for (const [x, w, h] of [[2, 22, 56], [70, 36, 62], [152, 22, 56], [36, 18, 44], [122, 18, 44]]) {
        p.box(x, 64 - h, w, h, "#8a88a0"); for (let y = 64 - h + 6; y < 60; y += 8) R(x + 1, y, w - 2, 1, "#74728a");
        for (let i = 0; i < w / 2; i++) R(x + i, 64 - h - i * 1.2, w - i * 2, 2, i < 2 ? "#4a2f2a" : "#3a4a8a");
        R(x + w / 2 - 2, 64 - h + 8, 4, 6, "#ffd84a"); R(x + w / 2 - 1, 64 - h + 8, 2, 1, "#fff6c0");
      }
      for (let x = 10; x < W - 10; x += 14) if (x < 72 || x > 104) { R(x, 44, 4, 6, "#ffd84a"); R(x, 44, 4, 1, "#fff6c0"); }
      p.box(78, 40, 20, 24, "#4a2f2a"); R(80, 42, 16, 22, "#ffcf70"); R(80, 42, 16, 4, "#ffe9a8"); R(87, 42, 2, 22, "#e0a040");
      p.ico("🏰", 80, 20, 16);
    },
    things: [{ x: 9, y: 25, quid: 1, name: "⚡ 퀴디치 경기장 가는 비밀 통로" }],
  },

  // 호그와트 큰 연회장: 덤블도어 교수님은 교수님 식탁 뒤에, 해리 포터는 그 옆에
  hogwarts: {
    w: 15, h: 12, enter: [7, 10, 2],
    th: { wall: "#5a5870", deco: "stone", wall2: "#4a4860", trim: "#3a3848", floor: "stone", f1: "#8a8698", f2: "#767286" },
    wall(p) {
      [["#b8302a", "#ffd84a"], ["#2f7a45", "#d8dce4"], ["#e8c030", "#2a2a2a"], ["#2f5aa8", "#c8904a"]].forEach(([c, d], i) => { const x = [44, 74, 152, 182][i]; p.R(x, 2, 14, 20, c); p.R(x, 22, 7, 3, c); p.R(x + 7, 22, 7, 2, c); p.R(x + 4, 7, 6, 6, d); });
      win(p, 104, 3, 32, 20, true);
      archDoor(p, 1 * T, "#5a3a8a"); archDoor(p, 13 * T, "#8a5a2a"); // 왼쪽 마법 교실, 오른쪽 다이애건 앨리
    },
    floor(p) {
      p.R(6 * T + 2, 4 * T, 3 * T - 4, 8 * T, "#8a2a30"); p.R(6 * T + 4, 4 * T, 3 * T - 8, 8 * T, "#a8343a"); for (let y = 4 * T; y < 12 * T; y += 8) p.R(7 * T + 7, y + 2, 2, 4, "#ffd84a");
      for (const [x, y] of [[24, 56], [56, 44], [200, 50], [170, 40], [36, 100], [200, 104], [120, 70], [90, 110]]) { p.R(x + 1, y + 12, 6, 2, "#00000018"); p.ico("🕯️", x, y - 4, 10); }
    },
    things: [
      { x: 5, y: 3, w: 5, via: "dumbledore", draw: (p, X, Y) => counter(p, X, Y, 5, ["🏆", "🦉", "🕯️", "📜"], "#e8d8b0", "#6a3a28") },
      { x: 1, y: 6, w: 4, draw: (p, X, Y) => table(p, X, Y, 4, ["🍗", "🥧", "🍎"], "#8a5a3a"), name: "그리핀도르 식탁", say: ["빨간색과 금색 깃발! 용감한 마법사들의 식탁이래.", "맛있는 파이와 닭다리가 가득해!\n냠냠, 마법으로 차린 음식이래."] },
      { x: 10, y: 6, w: 4, draw: (p, X, Y) => table(p, X, Y, 4, ["🍰", "🧃", "🍇"], "#8a5a3a"), name: "래번클로 식탁", say: ["파란색과 구리색 깃발! 지혜로운 마법사들의 식탁이래."] },
      { x: 1, y: 9, w: 4, draw: (p, X, Y) => table(p, X, Y, 4, ["🍞", "🥛", "🍐"], "#8a5a3a"), name: "후플푸프 식탁", say: ["노란색과 검은색 깃발! 성실하고 친절한 마법사들의 식탁이래."] },
      { x: 10, y: 9, w: 4, draw: (p, X, Y) => table(p, X, Y, 4, ["🍮", "🫖", "🍒"], "#8a5a3a"), name: "슬리데린 식탁", say: ["초록색과 은색 깃발! 꾀 많은 마법사들의 식탁이래."] },
      { x: 1, y: 2, go: "hogclass", name: "🪄 마법 교실", draw: (p, X, Y) => { p.R(X + 1, Y + 10, 14, 4, "#00000022"); p.ico("🪄", X + 2, Y - 14, 12); } },
      { x: 13, y: 2, go: "hogalley", name: "🛍️ 다이애건 앨리", draw: (p, X, Y) => { p.R(X + 1, Y + 10, 14, 4, "#00000022"); p.ico("🧹", X + 2, Y - 14, 12); } },
      { x: 12, y: 3, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.box(X + 3, Y + 2, 10, 10, "#6a4a3a"); p.ico("🎩", X, Y - 10, 16); }, name: "낡은 마법 모자", say: ["낡은 모자가 중얼중얼…\n'음… 용감하고 호기심이 많구나! 그리핀도르!'", "모자가 하품을 했어!\n'흠냐… 오늘은 기숙사를 정하는 날이 아니란다.'"] },
    ],
  },

  // 호그와트 마법 교실: 플리트윅 교수님이 교탁 뒤에서 '윙가르디움 레비오우사'를 가르친다
  hogclass: {
    w: 11, h: 9,
    th: { wall: "#4a4a6a", deco: "stone", wall2: "#3e3e5a", trim: "#2e2e46", floor: "wood", f1: "#8a6a4a", f2: "#6a4e34" },
    wall(p) {
      p.box(56, 3, 64, 21, "#5a3a2a"); p.R(58, 5, 60, 17, "#2f4a3a"); // 칠판: 깃털 그림과 반짝이
      p.ico("🪶", 62, 7, 12); p.R(76, 12, 20, 1, "#f4f6f0"); p.R(94, 11, 2, 3, "#f4f6f0"); p.ico("✨", 100, 7, 12);
      win(p, 12, 4, 26, 19, true); win(p, 138, 4, 26, 19, true);
    },
    things: [
      { x: 4, y: 3, w: 3, via: "flitwick", draw: (p, X, Y) => counter(p, X, Y, 3, ["📚", "🪶", "🕯️"], "#c8a878", "#5a3a2a") },
      { x: 1, y: 5, w: 3, draw: (p, X, Y) => table(p, X, Y, 3, ["🪶", "📖"], "#8a5a3a"), name: "연습용 깃털", say: ["하얀 깃털이 책상 위에 놓여 있어.\n주문을 외우면 둥둥 떠오른대!", "'레비오우사'는 길게 '오우'!\n짧게 말하면 깃털이 꿈쩍도 안 한대."] },
      { x: 7, y: 5, w: 3, draw: (p, X, Y) => table(p, X, Y, 3, ["📖", "🪶"], "#8a5a3a"), name: "연습용 깃털", say: ["지팡이를 휙, 톡! 흔드는 게 중요하대."] },
      { x: 1, y: 7, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("🦉", X, Y - 6, 16); }, name: "부엉이", say: ["부엉부엉! 마법 교실을 지키는 부엉이야."] },
      { x: 9, y: 7, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("🧪", X, Y - 6, 16); }, name: "반짝이는 병", say: ["병 속에서 작은 별이 반짝반짝 떠다녀!"] },
    ],
  },

  // 다이애건 앨리: 왼쪽은 올리밴더 지팡이 가게, 오른쪽은 퀴디치 용품점
  hogalley: {
    w: 13, h: 9,
    th: { wall: "#7a5a44", deco: "planks", wall2: "#6a4a36", trim: "#4a3428", floor: "stone", f1: "#a8a090", f2: "#8e8676" },
    wall(p) {
      p.box(8, 2, 72, 12, "#3a2a5a"); p.ico("🪄", 12, 3, 10); p.R(26, 7, 48, 2, "#ffd84a"); // 지팡이 가게 간판
      p.box(128, 2, 72, 12, "#5a2a2a"); p.ico("🧹", 132, 3, 10); p.R(146, 7, 48, 2, "#ffd84a"); // 퀴디치 용품점 간판
      win(p, 88, 5, 28, 19, false);
    },
    floor(p) { for (let x = 8; x < 13 * T; x += 24) p.R(x, 7 * T + 4, 12, 2, "#c8c0b0"); },
    things: [
      { x: 1, y: 3, w: 4, via: "ollivander", draw: (p, X, Y) => counter(p, X, Y, 4, ["🪄", "📦", "📦", "🪄"], "#c8a878", "#3a2a5a") },
      { x: 8, y: 3, w: 4, via: "broomk", draw: (p, X, Y) => counter(p, X, Y, 4, ["🧹", "⚽", "🧹"], "#e0c090", "#5a2a2a") },
      { x: 0, y: 6, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("🦉", X, Y - 6, 16); }, name: "부엉이 가게 부엉이", say: ["부엉! 편지 배달은 부엉이에게 맡겨!"] },
      { x: 12, y: 6, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("🍦", X, Y - 6, 16); }, name: "아이스크림 가판대", say: ["알록달록 마법 아이스크림!\n먹으면 혀 색깔이 바뀐대!"] },
    ],
  },

  // 한글나라: 한글 선생님 누리는 데스크 뒤에
  library: {
    w: 11, h: 8, th: { wall: "#efe3cc", deco: "panel", wall2: "#d8c4a0", trim: "#6a4632", floor: "wood", f1: "#c98a55", f2: "#a8683c", mat: "#7a3a4a" },
    wall(p) { win(p, 66, 4, 44, 19); curtains(p, 66, 4, 44, 19, "#a84a5a"); framed(p, 113, 5, "🤫", 10); },
    floor(p) { p.oval(88, 86, 46, 22, "#7a3a4a"); p.oval(88, 86, 42, 19, "#a84a5a"); p.oval(88, 86, 30, 12, "#c86a6a"); },
    things: [
      { x: 0, y: 2, w: 3, top: 22, draw: (p, X, Y) => shelf(p, X, Y, 3, 22, [[], []]), name: "책장", say: ["'개미는 자기 몸무게의 수십 배를\n들 수 있어요.' 우아, 힘이 세다!", "'세상에서 가장 큰 동물은 흰긴수염고래'\n라고 쓰여 있어.", "'한글은 세종대왕이 만들었어요.'\n고맙습니다, 세종대왕님!"] },
      { x: 8, y: 2, w: 3, top: 22, draw: (p, X, Y) => shelf(p, X, Y, 3, 22, [[], []]), name: "책장", say: ["그림책이 잔뜩 꽂혀 있어.\n'구름빵', '팥죽 할멈과 호랑이'…", "'달은 스스로 빛을 내지 않아요.\n햇빛을 받아서 빛나요.' 신기하다!"] },
      { x: 4, y: 3, w: 3, via: "lib", draw: (p, X, Y) => counter(p, X, Y, 3, ["📕", "🔖", "📗"], "#e2b27a", "#8a5a3a") },
      { x: 1, y: 5, w: 2, draw: (p, X, Y) => table(p, X, Y, 2, ["📖"]), name: "책 읽는 탁자", say: ["누가 읽던 그림책이 펼쳐져 있어.\n'아기 돼지 삼형제'네!"] },
      { x: 8, y: 5, w: 2, draw: (p, X, Y) => table(p, X, Y, 2, ["📘", "🔍"]), name: "책 읽는 탁자", say: ["돋보기와 곤충 도감이 놓여 있어.\n무당벌레 점은 몇 개일까?"] },
      { x: 10, y: 6, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("🪴", X, Y - 6, 16); } },
    ],
  },

  // 장난감 가게
  toy: {
    w: 11, h: 8, th: { wall: "#fff3c4", deco: "dots", wall2: ["#ff9fb8", "#8fd4f2", "#b4e88a", "#ffd84a"], trim: "#e8853c", floor: "check", f1: "#ffe0e6", f2: "#fff8f0", mat: "#e8853c" },
    wall(p) { p.ico("🎈", 54, 1, 14); p.ico("🎈", 110, 3, 14); framed(p, 80, 2, "🧸", 12); },
    things: [
      { x: 0, y: 2, w: 3, top: 22, draw: (p, X, Y) => shelf(p, X, Y, 3, 22, [["🧸", "🚂", "🤖"], ["🪀", "⚽", "🚗"]], "#e8853c"), name: "장난감 선반", say: ["곰인형이 날 보고 웃는 것 같아!", "기차, 로봇, 자동차…\n전부 갖고 싶다!"] },
      { x: 8, y: 2, w: 3, top: 22, draw: (p, X, Y) => shelf(p, X, Y, 3, 22, [["🦖", "🎸", "🚀"], ["✈️", "🎮", "🛸"]], "#e8853c"), name: "장난감 선반", say: ["UFO 모형이 반짝반짝 빛나!", "우주 로켓이다! 3, 2, 1, 발사~"] },
      { x: 4, y: 3, w: 3, via: "toyk", draw: (p, X, Y) => counter(p, X, Y, 3, ["🎁", "🪀"], "#ffe08a", "#e8853c") },
      { x: 1, y: 5, w: 2, draw: (p, X, Y) => table(p, X, Y, 2, ["🧩", "🎲"], "#8fd4f2"), name: "놀이 탁자", say: ["퍼즐 조각이 하나 모자라!\n…아, 탁자 밑에 있었네."] },
      { x: 8, y: 5, w: 2, draw: (p, X, Y) => table(p, X, Y, 2, ["🚒", "🎹"], "#b4e88a"), name: "진열대", say: ["삐뽀삐뽀! 소방차 장난감이야.\n사다리가 쭉 올라가!"] },
    ],
  },

  // 모자 가게
  hat: { // 모자·옷 가게: 왼쪽은 모자, 오른쪽은 옷
    w: 11, h: 8, th: { wall: "#f9d3e0", deco: "stripe", wall2: "#f2b8cc", trim: "#b8507a", floor: "wood", f1: "#9a6a4a", f2: "#7a4a34", mat: "#e87aa4" },
    wall(p) { win(p, 62, 5, 22, 18); curtains(p, 62, 5, 22, 18, "#e87aa4"); framed(p, 38, 4, "🎩", 12); framed(p, 98, 4, "👗", 12); },
    floor(p) { p.oval(88, 92, 34, 16, "#b8507a"); p.oval(88, 92, 30, 13, "#f7a8c4"); },
    things: [
      { x: 0, y: 2, w: 2, top: 22, draw: (p, X, Y) => shelf(p, X, Y, 2, 22, [["🧢", "🎓"], ["👒", "⛑️"]], "#b8507a"), name: "모자 선반", say: ["졸업 모자도 있네!\n학교를 다 마치면 쓰는 모자래."] },
      { x: 10, y: 2, top: 22, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.box(X + 1, Y - 22, 14, 34, "#ffd84a"); p.R(X + 3, Y - 20, 10, 30, "#cfeaf6"); p.R(X + 5, Y - 18, 2, 10, "#fff"); p.R(X + 8, Y - 16, 1, 5, "#fff"); }, name: "전신 거울", say: ["거울 속의 내가 웃고 있어.\n모자랑 옷이 정말 잘 어울려!", "빙그르르~ 한 바퀴 돌아 봤어!"] },
      { x: 2, y: 3, w: 3, via: "hatk", draw: (p, X, Y) => counter(p, X, Y, 3, ["🎀", "👑"], "#f7c8d8", "#b8507a") },
      { x: 7, y: 3, w: 3, via: "clothk", draw: (p, X, Y) => counter(p, X, Y, 3, ["🧣", "🧤"], "#d4e4f8", "#3a6ab8") },
      ...[[1, 5, "🎩"], [2, 5, "👒"]].map(([x, y, e]) => ({ x, y, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.R(X + 7, Y - 2, 2, 13, p.o); p.box(X + 3, Y + 10, 10, 4, "#b4713f"); p.oval(X + 8, Y - 4, 5, 4, p.o); p.oval(X + 8, Y - 4, 4, 3, "#f4e6d8"); p.ico(e, X + 1, Y - 18, 14); }, name: "모자 진열대", say: ["써 보고 싶은 모자가 가득해!", "모자를 쓰면 마을 친구들이\n깜짝 놀랄 거야!"] })),
      { x: 8, y: 5, w: 2, draw: (p, X, Y) => { shadow(p, X, Y, 2); p.R(X + 2, Y - 10, 2, 24, p.o); p.R(X + 28, Y - 10, 2, 24, p.o); p.R(X + 2, Y - 10, 28, 2, p.o); ["👗", "🧥"].forEach((e, i) => { p.R(X + 9 + i * 12, Y - 8, 1, 3, p.o); p.ico(e, X + 3 + i * 12, Y - 6, 13); }); }, name: "옷걸이", say: ["드레스랑 코트가 나란히 걸려 있어.\n옷가게 언니에게 말을 걸면 입어 볼 수 있어!"] },
      { x: 10, y: 5, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.R(X + 1, Y - 12, 14, 2, p.o); p.R(X + 2, Y - 10, 12, 22, "#8fb8e8"); p.R(X + 5, Y - 10, 1, 22, "#6a94c8"); p.R(X + 10, Y - 10, 1, 22, "#6a94c8"); }, name: "탈의실", say: ["커튼 뒤에서 옷을 입어 볼 수 있어.\n짜잔~ 하고 나오면 재밌겠다!"] },
    ],
  },

  // 펫 가게
  pet: {
    w: 11, h: 8, th: { wall: "#d8f0c8", deco: "paws", wall2: "#b8dca8", trim: "#55b075", floor: "check", f1: "#f4ecd8", f2: "#e8dcc0", mat: "#55b075" },
    wall(p) { win(p, 64, 5, 48, 18); framed(p, 114, 4, "🐾", 10); },
    things: [
      { x: 0, y: 2, w: 2, top: 14, draw: (p, X, Y) => { shadow(p, X, Y, 2); p.box(X, Y + 6, 32, 8, "#6a4632"); p.box(X, Y - 14, 32, 21, "#57b5e8"); p.R(X + 1, Y + 2, 30, 4, "#e8d8a8"); p.ico("🐠", X + 3, Y - 11, 11); p.ico("🐟", X + 17, Y - 5, 11); p.ico("🌿", X + 22, Y - 9, 9); for (const [a, b] of [[8, -12], [10, -8], [27, -12]]) p.R(X + a, Y + b, 2, 2, "#d8f3ff"); }, name: "수족관", say: ["알록달록 물고기들이 헤엄치고 있어.\n보글보글~"] },
      { x: 8, y: 2, w: 3, top: 14, draw: (p, X, Y) => { shadow(p, X, Y, 3); ["🐿️", "🐇", "🦜"].forEach((e, i) => { const x = X + i * 16; p.box(x, Y - 12, 16, 26, "#fff8ec"); p.R(x + 1, Y + 6, 14, 7, "#e8c89a"); for (let k = x + 2; k < x + 14; k += 3) p.R(k, Y + 7, 2, 1, "#f6dca8"); p.ico(e, x + 1, Y - 6, 14); }); }, name: "아기 동물 집", say: ["다람쥐가 도토리를 오물오물 먹고 있어!", "앵무새가 '안녕! 안녕!' 하고\n따라 말해!", "아기 토끼가 폴짝폴짝 뛰어놀아."] },
      { x: 4, y: 3, w: 3, via: "petk", draw: (p, X, Y) => counter(p, X, Y, 3, ["🦴", "🥫"], "#e8f4d8", "#55b075") },
      { x: 1, y: 5, w: 2, draw: (p, X, Y) => { shadow(p, X, Y, 2); p.oval(X + 16, Y + 7, 14, 6, "#b8403a"); p.oval(X + 16, Y + 7, 11, 4, "#f7a8a8"); p.ico("🐕", X + 8, Y - 5, 16); }, name: "강아지 방석", say: ["쿨쿨… 강아지가 낮잠을 자고 있어.\n쉿, 깨우지 말자!"] },
      { x: 9, y: 5, top: 12, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.R(X + 6, Y - 4, 4, 16, "#c8a06a"); p.box(X + 1, Y - 6, 14, 4, "#8a6fc0"); p.box(X + 2, Y + 10, 12, 4, "#8a6fc0"); p.ico("🐈", X + 1, Y - 19, 14); }, name: "캣타워", say: ["야옹~ 고양이는 높은 곳을 좋아해."] },
    ],
  },

  // 마을회관: 촌장님 책상까지 빨간 카펫
  hall: {
    w: 13, h: 8, th: { wall: "#efe0c0", deco: "panel", wall2: "#c8945c", trim: "#7a4a2a", floor: "check", f1: "#ece8e0", f2: "#d8d2c6", mat: "#c0392b" },
    wall(p) {
      win(p, 30, 5, 22, 18); win(p, 156, 5, 22, 18);
      for (const x of [64, 134]) { p.R(x - 1, 1, 12, 20, p.o); p.R(x, 2, 10, 18, "#d8503f"); p.R(x, 2, 10, 2, "#ffd84a"); p.ico("⭐", x + 1, 7, 8); p.R(x, 20, 4, 3, "#d8503f"); p.R(x + 6, 20, 4, 3, "#d8503f"); }
      p.box(88, 1, 32, 24, "#ffd84a"); p.R(90, 3, 28, 20, "#fff6dc"); p.ico("🏘️", 92, 4, 24);
    },
    floor(p) { p.R(97, 64, 14, 64, "#ffd84a"); p.R(98, 64, 12, 64, "#c0392b"); p.R(100, 64, 1, 64, "#e0584a"); p.R(107, 64, 1, 64, "#e0584a"); },
    things: [
      { x: 0, y: 2, w: 2, top: 22, draw: (p, X, Y) => shelf(p, X, Y, 2, 22, [["🏆", "🥇"], ["🏅", "🎖️"]], "#7a4a2a"), name: "트로피 장식장", say: ["마을 퀴즈 대회 트로피야!\n언젠가 내 이름도 새겨질까?"] },
      { x: 11, y: 2, w: 2, top: 22, draw: (p, X, Y) => shelf(p, X, Y, 2, 22, [[], []], "#7a4a2a"), name: "마을 기록 책장", say: ["퀴즈마을의 옛날이야기가\n가득 담긴 책들이야.", "'퀴즈마을 첫 번째 촌장님은\n수수께끼를 아주 좋아했다.'"] },
      { x: 4, y: 2, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("🪴", X, Y - 6, 16); } },
      { x: 8, y: 2, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.ico("🪴", X, Y - 6, 16); } },
      { x: 5, y: 3, w: 3, via: "mayor", draw: (p, X, Y) => counter(p, X, Y, 3, ["📜", "🔔"], "#a8683c", "#6a3f2c") },
      ...[[1, 5], [9, 5]].map(([x, y]) => ({ x, y, w: 3, draw: (p, X, Y) => { shadow(p, X, Y, 3); p.R(X + 3, Y + 4, 2, 9, p.o); p.R(X + 43, Y + 4, 2, 9, p.o); p.box(X + 1, Y - 6, 46, 5, "#a8683c"); p.box(X + 1, Y + 1, 46, 5, "#c98a55"); }, name: "긴 의자", say: ["마을 회의 때 모두 여기 앉는대.\n오늘은 조용하네."] })),
    ],
  },

  // 별빛 천문대: 별박사의 우주 연구실
  observatory: {
    w: 11, h: 8, th: { wall: "#1d2550", deco: "stars", trim: "#4a5a9a", floor: "check", f1: "#2e3560", f2: "#363e6e", mat: "#5a6aa8" },
    wall(p) {
      p.oval(88, 13, 13, 12, "#b4b8d8"); p.oval(88, 13, 11, 10, "#0d1430"); p.ico("🌙", 82, 7, 12); p.R(80, 16, 1, 1, "#fff"); p.R(95, 9, 1, 1, "#fff");
      p.ico("🪐", 20, 4, 18); p.ico("☄️", 130, 4, 12); p.box(48, 5, 22, 16, "#0d1430"); for (const [a, b] of [[52, 9], [57, 12], [63, 8], [66, 16], [54, 17]]) p.R(a, b, 1, 1, "#ffd84a"); p.R(53, 10, 4, 1, "#5a6aa8"); p.R(58, 12, 5, 1, "#5a6aa8"); p.R(63, 9, 1, 4, "#5a6aa8");
    },
    floor(p) { p.oval(88, 86, 28, 12, "#4a5a9a"); p.oval(88, 86, 25, 10, "#5a6aa8"); },
    things: [
      { x: 1, y: 3, w: 2, draw: (p, X, Y) => table(p, X, Y, 2, ["📓", "🔬"], "#5a6aa8"), name: "연구 책상", say: ["별박사의 연구 노트야.\n'오늘 밤 유성우 예정!'이라고 적혀 있어."] },
      { x: 8, y: 2, w: 2, h: 2, top: 12, draw: (p, X, Y) => { p.R(X + 4, Y + 28, 24, 3, "#00000033"); p.R(X + 15, Y + 10, 2, 18, "#8a8a9a"); p.R(X + 9, Y + 18, 2, 11, "#8a8a9a"); p.R(X + 21, Y + 18, 2, 11, "#8a8a9a"); p.ico("🔭", X, Y - 12, 32); }, name: "커다란 천체 망원경", say: ["망원경으로 보니 토성의 고리가 보여!\n우아~", "달에 울퉁불퉁 구덩이가 있어.\n운석이 부딪혀서 생긴 거래!"] },
      { x: 1, y: 5, w: 2, top: 6, draw: (p, X, Y) => { table(p, X, Y, 2, [], "#4a5a9a"); disc(p.g, X + 16, Y - 9, 5, "#ffd84a"); disc(p.g, X + 16, Y - 9, 3, "#ffb03a"); for (const [a, b, c] of [[5, -6, "#b4b8d8"], [26, -11, "#57b5e8"], [9, -14, "#e0583e"], [28, -5, "#e8b06a"]]) p.R(X + a, Y + b, 3, 3, c); }, name: "태양계 모형", say: ["수, 금, 지, 화, 목, 토, 천, 해!\n태양 둘레를 도는 여덟 행성이야."] },
      { x: 9, y: 5, top: 10, draw: (p, X, Y) => { shadow(p, X, Y, 1); p.box(X + 3, Y + 8, 10, 6, "#4a5a9a"); p.ico("🚀", X, Y - 10, 18); }, name: "로켓 모형", say: ["3, 2, 1, 발사!\n언젠가 진짜 우주에 가 보고 싶다."] },
    ],
  },

  // 할머니네 농가: 통나무 벽, 벽난로, 채소가 가득한 식탁
  farm: {
    w: 11, h: 8, th: { wall: "#c8945c", deco: "logs", wall2: "#a8703c", trim: "#7a4a2a", floor: "wood", f1: "#b4713f", f2: "#8f5a30", mat: "#7fa858" },
    wall(p) {
      win(p, 66, 5, 30, 18); for (let i = 0; i < 18; i += 4) { p.R(62, 4 + i, 4, 2, "#e0483e"); p.R(96, 6 + i, 4, 2, "#e0483e"); } p.R(60, 3, 42, 2, "#7a4a2a");
      p.R(118, 2, 1, 6, p.o); p.ico("🌶️", 112, 7, 12); p.R(136, 2, 1, 6, p.o); p.ico("🧄", 130, 7, 12); framed(p, 152, 5, "🐓", 10);
    },
    floor(p) { p.oval(32, 98, 20, 9, "#d8503f"); p.oval(32, 98, 16, 7, "#ffd84a"); p.oval(32, 98, 11, 4, "#7fa858"); },
    things: [
      { x: 0, y: 2, w: 2, top: 20, draw: (p, X, Y) => {
        shadow(p, X, Y, 2); p.box(X, Y - 20, 32, 34, "#9a948c"); for (let y = Y - 16; y < Y + 12; y += 6) p.R(X + 1, y, 30, 1, "#7a746c");
        p.box(X - 1, Y - 22, 34, 5, "#7a4a2a"); p.box(X + 6, Y - 6, 20, 19, "#2a1a1a"); p.R(X + 9, Y + 9, 14, 3, "#6a3a22");
        p.R(X + 11, Y + 1, 3, 8, "#ff9f43"); p.R(X + 15, Y - 2, 3, 11, "#ffd84a"); p.R(X + 19, Y + 3, 3, 6, "#ff9f43"); p.R(X + 16, Y + 3, 1, 4, "#fff4b0");
      }, name: "벽난로", say: ["타닥타닥, 따뜻한 벽난로야.\n겨울에도 집이 포근해!"] },
      { x: 9, y: 2, w: 2, top: 6, draw: (p, X, Y) => { shadow(p, X, Y, 2); for (const [x, e] of [[0, "🥔"], [16, "🍎"]]) { p.box(X + x, Y - 4, 16, 17, "#c98a55"); p.R(X + x + 1, Y + 3, 14, 1, "#8a5c38"); p.ico(e, X + x + 2, Y - 8, 12); } }, name: "채소 상자", say: ["감자랑 사과가 가득!\n할머니가 직접 키우셨대."] },
      { x: 4, y: 4, w: 3, via: "farmer", draw: (p, X, Y) => table(p, X, Y, 3, ["🧺", "🥕", "🌽"], "#c98a55") },
      { x: 1, y: 6, draw: (p, X, Y) => p.ico("🐈", X, Y - 4, 15), name: "고양이 나비", say: ["그르릉… 할머니네 고양이가\n양탄자 위에서 졸고 있어."] },
    ],
  },

  // 공룡 박물관: 가운데에 커다란 공룡 뼈
  museum: {
    w: 13, h: 8, th: { wall: "#d8d0c0", deco: "stone", wall2: "#bfb6a6", trim: "#7a6a5a", floor: "stone", f1: "#c8c0b0", f2: "#ada594", mat: "#8f7a5a" },
    wall(p) { framed(p, 22, 4, "🌋", 14); framed(p, 168, 4, "☄️", 14); p.box(84, 3, 40, 12, "#7a6a5a"); for (const [i, e] of ["🦕", "🦖", "🦴"].entries()) p.ico(e, 90 + i * 11, 4, 10); },
    things: [
      { x: 4, y: 2, w: 5, h: 2, top: 18, draw: (p, X, Y) => {
        p.R(X + 4, Y + 28, 72, 3, "#00000026"); p.box(X + 2, Y + 14, 76, 16, "#8a7a6a"); p.R(X + 3, Y + 15, 74, 3, "#b0a090");
        p.g.drawImage(tinted("🦕", 50, "#f2ead8", "#5a4a3a"), X + 14, Y - 26); p.box(X + 30, Y + 21, 20, 6, "#ffd84a");
      }, name: "공룡 뼈 화석", say: ["목이 아주아주 긴 공룡의 뼈야!\n높은 나무의 잎을 먹었대.", "이 뼈는 아주아주 오래전,\n사람이 살기 훨씬 전의 거래!"] },
      { x: 1, y: 3, draw: (p, X, Y) => vitrine(p, X, Y, "🥚"), name: "공룡 알 화석", say: ["공룡도 알에서 태어났대.\n이 알은 돌처럼 단단해!"] },
      { x: 1, y: 5, draw: (p, X, Y) => vitrine(p, X, Y, "🦴"), name: "공룡 다리뼈", say: ["내 키만큼 커다란 다리뼈야!"] },
      { x: 11, y: 3, draw: (p, X, Y) => vitrine(p, X, Y, "🦷"), name: "티라노 이빨", say: ["티라노사우루스의 이빨은\n바나나만큼 컸대!"] },
      { x: 11, y: 5, draw: (p, X, Y) => vitrine(p, X, Y, "🐾"), name: "공룡 발자국", say: ["진흙에 남은 발자국이\n돌로 굳어서 화석이 되었어."] },
    ],
  },
};

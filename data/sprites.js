// 도트 그림 모음. 캐릭터와 모자는 왼쪽 절반(8칸)만 그리고 좌우로 뒤집어 완성한다.
const T = 16;
function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; }
const mirror = r => r + [...r].reverse().join("");
function paint(g, rows, pal, ox, oy) {
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(ox + x, oy + y, 1, 1); } }));
}
function shade(hex, k) { // k<0 어둡게, k>0 밝게
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
}

// o 외곽선  h 머리  H 머리 윤기  s 피부  P 볼  e 눈  c 옷  C 옷 그림자  p 바지  b 신발
const HEAD_F = ["........", ".....ooo", "...oohhh", "..ohhhHH", "..ohhhhh", ".ohhhhhh", ".ohhhshh", ".ohhssss", ".ohsesss", ".ohsesss", "..osPsss", "...ossss"];
const HEAD_B = ["........", ".....ooo", "...oohhh", "..ohhhHH", "..ohhhhh", ".ohhhhhh", ".ohhhhhh", ".ohhhhhh", ".ohhhhhh", ".ohhhhhh", "..ohhhhh", "...ohhhh"];
// 갸름한 얼굴 (턱이 좁다)
const HEAD_F_SLIM = ["........", ".....ooo", "...oohhh", "..ohhhHH", "..ohhhhh", ".ohhhhhh", ".ohhhshh", "..ohssss", "..osesss", "..osesss", "...oPsss", "....osss"];
const HEAD_B_SLIM = ["........", ".....ooo", "...oohhh", "..ohhhHH", "..ohhhhh", ".ohhhhhh", ".ohhhhhh", "..ohhhhh", "..ohhhhh", "..ohhhhh", "...ohhhh", "....ohhh"];
const BODY = ["....oooo", "...occcc", "..oscccc", "..oscccc", "...oCCCC", "...opppp"];
const LEGS = [
  ["...obbo..obbo...", "....oo....oo...."],
  ["...obbo..oppo...", "....oo...obbo..."],
  ["...oppo..obbo...", "...obbo...oo...."],
];
const SIDE = [
  "................", ".....oooooo.....", "...oohhhhhhoo...", "..ohhhHHhhhhho..", "..ohhhhhhhhhho..", ".ohhhhhhhhhhhho.",
  ".ohhsshhhhhhhho.", ".osssssshhhhhho.", ".ossesssshhhhho.", ".ossesssshhhhho.", "..osPssssshhho..", "...ossssssooo...",
  "....oooooooo....", "....occcccco....", "....occsscco....", "....occsscco....", "....oCCCCCCo....", "....oppppppo....",
];
const SIDE_LEGS = [[".....obbbbo.....", "......oooo......"], ["...obbo..obbo...", "....oo....oo...."]];

const HATS = {
  cap:   { y: 0, pal: h => ({ r: h.color, R: shade(h.color, -.3), w: "#fff" }), rows: [".....ooo", "...oorrr", "..orrrrw", "..orrrrw", ".orrrrrr", ".oRRRRRR", "..oooooo"] },
  straw: { y: -1, pal: () => ({ y: "#f2cf6b", r: "#d8503f" }), rows: [".....ooo", "....oyyy", "...oyyyy", "...orrrr", "oooyyyyy", "oyyyyyyy", ".ooooooo"] },
  bunny: { y: -7, pal: () => ({ w: "#fff", p: "#ff9fb8" }), rows: ["..ooo...", "..owwo..", "..owpo..", "..owpo..", "..owpo..", "...owpo.", "...owwo.", "....oooo", "...owwww", "..oooooo"] },
  dino:  { y: -2, pal: () => ({ g: "#5fbf57", y: "#ffd84a", w: "#fff" }), rows: ["......oy", ".....oyy", "...ooogg", "..oggggg", "..ogwogg", "..ogoogg", ".ogggggg", ".ogwgwgw", ".o......"] },
  wizard:{ y: -8, pal: h => ({ v: h.color, y: "#ffd84a" }), rows: [".......o", "......ov", "......ov", ".....ovv", ".....ovy", "....ovvv", "....ovvv", "...ovyvv", "...ovvvv", "..oyyyyy", "oovvvvvv", "ovvvvvvv", ".ooooooo"] },
  chef:  { y: -7, pal: () => ({ w: "#fff", W: "#e2e4ec" }), rows: ["....oooo", "..oowwww", ".owwwwww", ".owwwwww", "..owwwww", "...owwww", "...oWWWW", "...ooooo"] },
  beret: { y: -1, pal: h => ({ r: h.color, R: shade(h.color, -.3) }), rows: ["........", ".......o", "....ooor", "..oorrrr", ".orrrrrr", "oRRRRRRR", ".ooooooo"] },
  santa: { y: -6, pal: () => ({ r: "#d8303a", R: "#a82030", w: "#fff" }), rows: ["........", "........", "......ww", ".....oww", "....orrr", "...orrrr", "..orrrrr", "..orrrRR", ".owwwwww", ".owwwwww", "..oooooo"] },
  band:  { y: 4, pal: h => ({ r: h.color, w: "#fff" }), rows: [".orrrrrr", ".orwrrrw"] },
  crown: { y: -3, pal: () => ({ y: "#ffd84a", Y: "#e0a52c", r: "#e0483e" }), rows: ["...o...o", "..oyo.oy", "..oyyoyy", "..oyyyyr", "..oyyyyy", "..oYYYYY", "..oooooo"] },
};

const HEADROOM = 9; // 모자가 들어갈 위쪽 여백
const charCache = {};
// dir: 0 아래 1 왼쪽 2 위 3 오른쪽 / fr: 0 서기 1,2 걷기
function charSprite(look, dir, fr) {
  const key = JSON.stringify(look) + dir + fr;
  if (charCache[key]) return charCache[key];
  const [c, g] = mk(16, 20 + HEADROOM), Y = HEADROOM, o = "#3a2430";
  const skin = look.skin || "#ffdcb8", hs = look.style; // style: 머리 모양 bald 대머리, spiky 삐죽, curly 곱슬, bun 똥머리, pony 꽁지머리
  const pal = { o, h: look.hair, H: shade(look.hair, .35), s: skin, S: shade(skin, .3), P: look.skin ? shade(look.skin, .22) : "#ff9f8f", e: "#33202c", c: look.cloth, C: shade(look.cloth, -.25), p: look.pants || "#46588f", b: look.shoe || "#7a4a34" };
  if (dir === 3) { g.translate(16, 0); g.scale(-1, 1); }
  const side = dir === 1 || dir === 3, back = dir === 2;
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, Y + y, w, h); };
  const darkSkin = look.skin && parseInt(look.skin.slice(1, 3), 16) < 190; // 피부가 짙으면 눈에 하이라이트를 넣는다
  const ell = (cx, cy, rx, ry, c) => { g.fillStyle = c; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + .5)) ** 2))); g.fillRect(cx - w, Y + cy + y, w * 2, 1); } };
  const bald = rows => rows.map((r, i) => hs === "bald" && i > 0 && i < 6 ? r.replace(/[hH]/g, i === 3 ? "S" : "s") : r);
  if (hs === "curly") { ell(8, 6, 8, 7, o); ell(8, 6, 7, 6, look.hair); for (const [a, b] of [[2, 4], [12, 3], [1, 8], [14, 8], [5, 1], [10, 1]]) px(a, b, 1, 1, pal.H); }
  if (hs === "bun") { const bx = side ? 11 : 8; ell(bx, 0, 3, 2, o); ell(bx, 0, 2, 1, look.hair); }
  if (hs === "spiky") for (const x of side ? [3, 6, 9] : [3, 6, 9]) { px(x + 1, -1, 1, 1, o); px(x, 0, 3, 2, o); px(x + 1, 0, 1, 2, look.hair); }
  if (hs === "pony") { if (side) { px(12, 5, 4, 8, o); px(13, 6, 2, 6, look.hair); } else if (back) { px(6, 9, 4, 7, o); px(7, 9, 2, 6, look.hair); } else { px(13, 5, 3, 8, o); px(14, 6, 1, 6, look.hair); } }
  if (side) {
    if (look.long) { px(8, 11, 6, 4, o); px(9, 11, 4, 3, look.hair); }
    paint(g, bald(SIDE).concat(SIDE_LEGS[fr ? 1 : 0]), pal, 0, Y);
    if (look.long) px(10, 10, 3, 4, look.hair);
    if (look.beard) px(2, 10, 6, 3, look.beard);
    if (hs === "quiff") { px(3, -1, 7, 1, o); px(2, 0, 2, 1, o); px(3, 0, 7, 2, look.hair); px(10, 0, 1, 2, o); px(4, 0, 3, 1, pal.H); } // 앞머리를 위로 올린 머리
    if (look.trim) { px(2, 11, 6, 1, look.trim); px(7, 9, 1, 3, look.trim); px(2, 10, 3, 1, look.trim); }
    if (look.tee) { px(5, 13, 2, 4, look.tee); }
    if (look.mustache) px(2, 10, 3, 1, look.mustache);
    if (darkSkin) px(4, 8, 1, 1, "#fff");
    if (look.stubble) px(2, 11, 5, 1, shade(skin, -.25));
    if (look.glasses) { px(3, 7, 4, 1, o); px(3, 10, 4, 1, o); px(6, 8, 1, 2, o); px(7, 8, 3, 1, o); }
  } else {
    if (look.long && !back) { px(1, 9, 3, 6, o); px(12, 9, 3, 6, o); px(2, 9, 2, 5, look.hair); px(12, 9, 2, 5, look.hair); }
    paint(g, bald(back ? (look.slim ? HEAD_B_SLIM : HEAD_B) : (look.slim ? HEAD_F_SLIM : HEAD_F)).concat(BODY).map(mirror).concat(LEGS[fr]), pal, 0, Y);
    if (look.long && back) { px(2, 10, 12, 5, o); px(3, 10, 10, 4, look.hair); }
    if (look.apron && !back) { px(5, 13, 6, 4, "#fff"); px(5, 14, 6, 1, "#e5e5ee"); }
    if (look.tee && !back) { px(6, 12, 4, 5, look.tee); px(7, 12, 2, 1, skin); px(5, 12, 1, 5, shade(look.cloth, -.35)); px(10, 12, 1, 5, shade(look.cloth, -.35)); }
    if (hs === "quiff") { px(5, -1, 8, 1, o); px(4, 0, 1, 2, o); px(13, 0, 1, 1, o); px(5, 0, 8, 2, look.hair); px(12, 1, 1, 1, look.hair); px(6, 0, 4, 1, pal.H); } // 앞머리를 위로 올린 머리
    if (look.trim && !back) { px(3, 9, 1, 2, look.trim); px(12, 9, 1, 2, look.trim); px(4, 11, 8, 1, look.trim); px(6, 10, 4, 1, "#5a2a20"); px(7, 10, 2, 1, "#fff"); }
    if (look.beard && !back) { px(4, 10, 8, 2, look.beard); px(5, 12, 6, 2, look.beard); px(7, 10, 2, 1, "#d9756a"); }
    if (darkSkin && !back) { px(4, 8, 1, 1, "#fff"); px(11, 8, 1, 1, "#fff"); }
    if (look.mustache && !back) { px(5, 10, 6, 1, look.mustache); px(7, 11, 2, 1, "#d9756a"); }
    if (look.stubble && !back) { px(4, 11, 8, 1, shade(skin, -.25)); px(5, 12, 6, 1, shade(skin, -.25)); px(7, 11, 2, 1, "#8a4a3a"); }
    if (look.glasses && !back) { for (const x of [3, 9]) { px(x, 7, 4, 1, o); px(x, 10, 4, 1, o); px(x, 8, 1, 2, o); px(x + 3, 8, 1, 2, o); } px(7, 8, 2, 1, o); }
    if (look.ribbon) { px(10, 1, 2, 3, "#ff6f91"); px(13, 1, 2, 3, "#ff6f91"); px(12, 2, 1, 1, "#d94a6e"); }
  }
  if (look.wand) { // 손에 든 마법 지팡이: 손잡이는 짙게, 끝은 반짝
    const W = side ? [[6, 15, "#3a2210"], [5, 15, "#3a2210"], [4, 14, "#6a4022"], [3, 14, "#6a4022"], [2, 13, "#6a4022"], [1, 13, "#6a4022"], [0, 12, "#fff6b0"]] : back ? [[2, 15, "#3a2210"], [1, 14, "#6a4022"], [1, 13, "#6a4022"], [0, 12, "#6a4022"]] : [[13, 16, "#3a2210"], [13, 15, "#3a2210"], [14, 14, "#6a4022"], [14, 13, "#6a4022"], [15, 12, "#6a4022"], [15, 11, "#fff6b0"]];
    for (const [x, y, col] of W) px(x, y, 1, 1, col);
  }
  if (look.hat && HATS[look.hat.sprite]) { const h = HATS[look.hat.sprite]; paint(g, h.rows.map(mirror), { o, ...h.pal(look.hat) }, 0, Y + h.y); }
  return charCache[key] = c;
}

// 이모지를 작은 도트 그림으로 바꾸고 외곽선을 두른다
const iconCache = {};
function iconSprite(emoji, size = 18) {
  const key = emoji + size;
  if (iconCache[key]) return iconCache[key];
  if (CUSTOM_ICON[emoji]) return iconCache[key] = CUSTOM_ICON[emoji](size);
  const [, b] = mk(96, 96);
  b.font = '72px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  b.textAlign = "center"; b.textBaseline = "middle"; b.fillText(emoji, 48, 52);
  const d = b.getImageData(0, 0, 96, 96).data;
  let x0 = 96, y0 = 96, x1 = 0, y1 = 0;
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) if (d[(y * 96 + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const [c, g] = mk(size, size), n = size - 2;
  if (x1 <= x0) return c;
  const cell = Math.max(x1 - x0 + 1, y1 - y0 + 1) / n;
  const w = Math.round((x1 - x0 + 1) / cell), h = Math.round((y1 - y0 + 1) / cell), ox = 1 + ((n - w) >> 1), oy = 1 + (n - h);
  const on = {};
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, gg = 0, bl = 0, a = 0, k = 0;
    for (let yy = Math.floor(y0 + y * cell); yy < y0 + (y + 1) * cell; yy++) for (let xx = Math.floor(x0 + x * cell); xx < x0 + (x + 1) * cell; xx++) {
      if (xx > 95 || yy > 95) continue;
      const i = (yy * 96 + xx) * 4, al = d[i + 3]; r += d[i] * al; gg += d[i + 1] * al; bl += d[i + 2] * al; a += al; k++;
    }
    if (k && a / k > 95) {
      const q = v => Math.min(255, Math.round(v / a / 24) * 24);
      g.fillStyle = `rgb(${q(r)},${q(gg)},${q(bl)})`; g.fillRect(ox + x, oy + y, 1, 1); on[(ox + x) + "," + (oy + y)] = 1;
    }
  }
  g.fillStyle = "#3a2430";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++)
    if (!on[x + "," + y] && (on[(x - 1) + "," + y] || on[(x + 1) + "," + y] || on[x + "," + (y - 1)] || on[x + "," + (y + 1)])) g.fillRect(x, y, 1, 1);
  return iconCache[key] = c;
}

function disc(g, cx, cy, r, col) { g.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r + r * .6 - y * y)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }

// 겨울 나무: 0 눈 덮인 전나무, 1 전구를 단 전나무, 2 눈꽃이 핀 둥근 나무
function treeSprite(kind) {
  const [c, g] = mk(34, 40), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (kind === 2) {
    R(13, 26, 8, 13, "#4a2f22"); R(14, 26, 6, 12, "#7a5a4a"); R(15, 27, 2, 10, "#9a7a68");
    const blobs = [[10, 20, 8], [23, 20, 8], [17, 11, 9], [17, 22, 8]];
    blobs.forEach(([x, y, r]) => disc(g, x, y, r + 1, "#5a6a8a"));
    blobs.forEach(([x, y, r]) => disc(g, x, y, r, "#cfdcef"));
    [[10, 18, 6], [23, 18, 6], [17, 9, 7], [17, 19, 6]].forEach(([x, y, r]) => disc(g, x, y, r, "#e8f0fa"));
    [[14, 6, 3], [7, 15, 2], [21, 15, 2]].forEach(([x, y, r]) => disc(g, x, y, r, "#fff"));
    return c;
  }
  R(14, 30, 6, 9, "#4a2f22"); R(15, 30, 4, 8, "#8a5a3a");
  const tiers = [[3, 14, 11], [10, 13, 10], [17, 16, 13]]; // [꼭대기 y, 반너비, 높이] 위에서부터
  for (const [k, [top, hw, h]] of [[2, tiers[2]], [1, tiers[1]], [0, tiers[0]]]) {
    for (let y = 0; y < h; y++) {
      const w = Math.max(1, Math.round(hw * (y + 1) / h)), yy = top + y;
      R(17 - w - 1, yy, w * 2 + 2, 1, "#1f3a2a"); R(17 - w, yy, w * 2, 1, y > h - 3 ? "#2f6a42" : "#3f8a50");
      if (y < h * .45) R(17 - Math.max(1, w - 1), yy, Math.max(1, w - 1) * 2, 1, "#fff"); // 위쪽은 눈
      else if (y < h * .6 && (y + k) % 2) R(17 - w + 1, yy, 3, 1, "#fff");
    }
    R(17 - hw, top + h - 2, 3, 2, "#fff"); R(17 + hw - 3, top + h - 2, 3, 2, "#fff"); // 가지 끝에 쌓인 눈
  }
  if (kind === 1) {
    for (const [x, y, col] of [[12, 15, "#ff4f5f"], [21, 14, "#ffd84a"], [9, 23, "#4fc4ff"], [17, 21, "#ff9fd0"], [25, 24, "#ff4f5f"], [7, 29, "#ffd84a"], [15, 28, "#4fc46a"], [24, 30, "#4fc4ff"]]) { R(x, y, 2, 2, col); R(x, y, 1, 1, "#fff"); }
    R(16, 0, 2, 4, "#ffd84a"); R(15, 1, 4, 2, "#ffd84a"); // 꼭대기 별
  }
  return c;
}

function houseSprite(w, roof, icon, wall = "#fbeccb") {
  const W = w * T, H = 4 * T + 10, [c, g] = mk(W + 6, H), o = "#4a2f2a", dk = shade(roof, -.28), lt = shade(roof, .28);
  const R = (x, y, ww, h, col) => { g.fillStyle = col; g.fillRect(x, y, ww, h); };
  const wy = 38;
  R(4, wy - 4, W - 2, H - wy + 4, o); R(5, wy - 4, W - 4, H - wy + 3, wall);
  R(5, wy, W - 4, 3, shade(wall, -.22)); R(5, H - 6, W - 4, 5, "#b5a08c"); for (let x = 8; x < W; x += 8) R(x, H - 6, 1, 5, "#8f7c6c");
  for (let y = 0; y < wy; y++) { // 사다리꼴 지붕
    const ins = Math.max(0, Math.round((wy - y) * .34) - 4), x = ins, ww = W + 6 - ins * 2;
    R(x, y, ww, 1, o); if (y > 0 && y < wy - 1) R(x + 1, y, ww - 2, 1, y < 4 ? lt : y % 7 === 6 ? dk : roof);
  }
  for (let y = 4; y < wy - 1; y += 7) for (let x = 14 + (y % 2 ? 4 : 0); x < W - 8; x += 9) R(x, y, 1, 6, dk);
  R(W - 18, 0, 9, 12, o); R(W - 17, 1, 7, 10, "#c98a6a"); R(W - 17, 1, 7, 2, "#efe6dc");
  for (let y = 1; y < 14; y++) { // 지붕에 소복이 쌓인 눈
    const ins = Math.max(0, Math.round((wy - y) * .34) - 4), x = ins + 1, ww = W + 4 - ins * 2;
    R(x, y, ww, 1, y < 11 ? "#f4f8ff" : "#dfe8f6");
  }
  for (let x = 6; x < W; x += 5) { const ins = Math.max(0, Math.round((wy - 13) * .34) - 4); if (x > ins && x < W + 6 - ins) R(x, 13, 3, 1 + (x * 7) % 3, "#f4f8ff"); } // 눈 고드름
  R(W - 18, -1, 9, 3, "#f4f8ff");
  for (let x = 4, k = 0; x < W + 2; x += 5, k++) { R(x, wy - 2, 1, 2, "#3a3a3a"); R(x - 1, wy, 3, 3, ["#ff4f5f", "#ffd84a", "#4fc46a", "#4fc4ff"][k % 4]); R(x - 1, wy, 1, 1, "#fff"); } // 처마 전구
  const dx = 3 + ((w - 1) / 2) * T;
  R(dx, H - 23, 16, 23, o); R(dx + 1, H - 22, 14, 22, "#a8683c"); R(dx + 3, H - 20, 10, 8, "#c98a55"); R(dx + 3, H - 10, 10, 8, "#c98a55"); R(dx + 11, H - 12, 2, 2, "#ffd84a"); disc(g, dx + 8, H - 16, 4, "#2f7a45"); disc(g, dx + 8, H - 16, 2, "#a8683c"); R(dx + 6, H - 13, 4, 2, "#e0483e");
  for (const x of w >= 7 ? [10, 30, W - 38, W - 18] : [12, W - 20]) {
    R(x, H - 25, 14, 13, o); R(x + 1, H - 24, 12, 11, "#8fd4f2"); R(x + 1, H - 24, 12, 3, "#cdeffc"); R(x + 6, H - 24, 2, 11, "#fff"); R(x + 1, H - 19, 12, 1, "#fff");
    R(x - 1, H - 12, 16, 3, "#b4713f"); R(x - 1, H - 14, 16, 2, "#f4f8ff"); R(x + 1, H - 24, 3, 2, "#f4f8ff"); R(x + 10, H - 24, 3, 1, "#f4f8ff");
  }
  const sx = dx - 3, sy = 11; // 간판
  R(sx, sy, 22, 22, o); R(sx + 1, sy + 1, 20, 20, "#fff6dc"); g.drawImage(iconSprite(icon, 18), sx + 2, sy + 2);
  return c;
}

const COINSPR = (() => { const [c, g] = mk(9, 9); disc(g, 4, 4, 4, "#8a5a14"); disc(g, 4, 4, 3, "#ffd84a"); g.fillStyle = "#fff4b0"; g.fillRect(2, 2, 2, 2); g.fillStyle = "#d89a24"; g.fillRect(4, 3, 1, 3); return c; })();
function bubbleSprite(ch) {
  const [c, g] = mk(13, 13); g.fillStyle = "#3a2430"; g.fillRect(1, 0, 11, 10); g.fillRect(0, 1, 13, 8); g.fillRect(5, 10, 3, 2);
  g.fillStyle = "#fff"; g.fillRect(1, 1, 11, 8); g.fillRect(6, 9, 1, 2);
  const art = ch === "?" ? [".rrr.", "r...r", "...r.", "..r..", ".....", "..r.."] : ["bbbb.", "...b.", "..b..", ".b...", "bbbb.", "....."];
  paint(g, art, { r: "#e0483e", b: "#7a8fc0" }, 4, 2); return c;
}

// 이모지에 없는 그림: 밝기에 따라 색을 바꿔 만든다 (외곽선은 그대로)
function recolor(src, fn) {
  const [c, g] = mk(src.width, src.height); g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3] || (d[i] === 0x3a && d[i + 1] === 0x24 && d[i + 2] === 0x30)) continue;
    const [r, gg, b] = fn((d[i] + d[i + 1] + d[i + 2]) / 3, (i / 4) % c.width, Math.floor(i / 4 / c.width), d[i], d[i + 2]); d[i] = r; d[i + 1] = gg; d[i + 2] = b;
  }
  g.putImageData(im, 0, 0); return c;
}
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const CUSTOM_ICON = {
  // 한글나라 간판: ㄱㄴㄷ 글자판 (🔤 이모지는 abc라서)
  "ㄱㄴㄷ": size => {
    const [c, g] = mk(size, size), k = Math.max(1, Math.floor(size / 22)), G = ["11111/00001/00001/00001/00001", "10000/10000/10000/10000/11111", "11111/10000/10000/10000/11111"], col = ["#e0483e", "#3a6ad8", "#3a9a4a"];
    const w = (5 * 3 + 2) * k + 4, h = 5 * k + 6, x0 = Math.floor((size - w) / 2), y0 = Math.floor((size - h) / 2);
    g.fillStyle = "#3a2430"; g.fillRect(x0, y0 + 1, w, h - 2); g.fillRect(x0 + 1, y0, w - 2, h);
    g.fillStyle = "#fffaf0"; g.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
    G.forEach((r, n) => r.split("/").forEach((row, y) => [...row].forEach((v, x) => { if (v === "1") { g.fillStyle = col[n]; g.fillRect(x0 + 2 + (n * 6 + x) * k, y0 + 3 + y * k, k, k); } })));
    return c;
  },
  // 유니콘: 하얀 말에 무지개 갈기와 금빛 뿔 (🦄 이모지는 머리만 있어서)
  "🦄": size => {
    const c = recolor(iconSprite("🐎", size), (l, x, y) => rgb(l < 70 ? ["#ff8fc8", "#b48cf0", "#7fc8f8"][y % 3] : l > 150 ? "#ffffff" : l > 100 ? "#f2eefa" : "#d4cce8"));
    const g = c.getContext("2d"), d = g.getImageData(0, 0, size, size).data;
    let hx = -1, hy = -1; // 가장 위쪽 왼편 = 머리
    for (let y = 0; y < size && hx < 0; y++) for (let x = 0; x < size; x++) if (d[(y * size + x) * 4 + 3]) { hx = x; hy = y; break; }
    g.fillStyle = "#3a2430"; for (let i = 0; i < 4; i++) g.fillRect(hx + 1 - Math.floor(i / 2) - 1, hy - i, 3, 1);
    g.fillStyle = "#ffd84a"; for (let i = 0; i < 4; i++) g.fillRect(hx + 1 - Math.floor(i / 2), hy - i, 1, 1);
    return c;
  },
  // 토비: 갈색 털 말티푸
  "🐩🤎": size => recolor(iconSprite("🐩", size), l => rgb(l > 190 ? "#d8a878" : l > 140 ? "#b88050" : l > 90 ? "#8a5a34" : "#5a3a22")),
  // 황금 붕어
  "🌟🐟": size => recolor(iconSprite("🐟", size), l => rgb(l > 170 ? "#fff4b0" : l > 110 ? "#ffd84a" : "#e0a52c")),
};

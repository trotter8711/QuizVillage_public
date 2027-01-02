"use strict";
// ───────── 공통 ─────────
const $ = s => document.querySelector(s);
const rnd = n => Math.floor(Math.random() * n);
const ri = (a, b) => a + rnd(b - a + 1);
const pick = a => a[rnd(a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
const won = n => n.toLocaleString("ko-KR") + "원";
const wait = ms => new Promise(r => setTimeout(r, ms));
function josa(w, pair) { // 받침에 맞는 조사 붙이기 (숫자도 가능)
  w = String(w); const [a, b] = pair.split("/"), l = w[w.length - 1], c = l.charCodeAt(0) - 0xac00;
  return w + ((c >= 0 && c < 11172 && c % 28) || "013678".includes(l) ? a : b);
}
// 터치 기기면 화면 버튼과 안내 문구를 핸드폰용으로 바꾼다
let touch = matchMedia("(pointer: coarse)").matches;
const ui = (pc, phone) => touch ? phone : pc;
function setTouch(v) { touch = v; document.body.classList.toggle("touch", v); const t = $("#title .tip"); if (t) t.textContent = ui("방향키로 고르고 Space 키로 정해요", "톡 눌러서 골라요"); }
const portrait = () => innerWidth < innerHeight;
const DX = [0, -1, 0, 1], DY = [1, 0, -1, 0];
const TITLES = ["퀴즈 새내기", "호기심 꼬마", "똑똑 새싹", "척척 탐험가", "생각 발전소", "지혜의 기사", "퀴즈 마법사", "만물박사", "퀴즈 영웅", "퀴즈 대왕"];
const LOOKS = [
  { hair: "#5a3726", cloth: "#e8534a", pants: "#46588f" },
  { hair: "#33303c", cloth: "#4a90e2", pants: "#5d5348" },
  { hair: "#7a4a2a", cloth: "#f7a8c4", pants: "#8a6fc0", long: true, ribbon: true },
  { hair: "#44302c", cloth: "#ffc93c", pants: "#4d8f5a", long: true },
];
// 직접 정한 이름에 맞춰 "민준이", "민준아", "수아", "수아야"처럼 부른다
const ME = {
  get name() { return S.name || CONFIG.name; },
  get known() { return this.name === CONFIG.name || this.name === CONFIG.nick; },
  tail(a, b) { const c = this.name.charCodeAt(this.name.length - 1) - 0xac00; return c >= 0 && c < 11172 ? this.name + (c % 28 ? a : b) : this.name; },
  get nick() { return this.known ? CONFIG.nick : this.tail("이", ""); },
  get call() { return this.known ? CONFIG.call : this.tail("아", "야"); },
};
const ALL = Object.entries(ITEMS).flatMap(([type, list]) => list.map(i => ({ ...i, type })));
const itemOf = id => ALL.find(i => i.id === id);

// ───────── 저장 ─────────
const KEY = "quiz-village-v1";
const PLOTS = [[8, 40], [10, 40], [12, 40], [8, 42], [10, 42], [12, 42]]; // 텃밭 칸
const fresh = () => ({ name: "", look: 0, coin: 0, exp: 0, lv: 1, combo: 0, own: [], hat: null, pet: null, shoes: false, placed: {}, stat: {}, used: {}, gift: "", music: true, done: false, fish: {}, fishDone: false, mail: "", bun: "", found: 0, clothes: [], outfit: null, rec: {}, gran: "", tagWin: 0, plots: PLOTS.map(() => ({ c: null })), veg: [], cropBook: {}, cropGold: {}, seeds: {}, cake: false, room: "", hog: { day: "", done: false }, broom: false, magic: [], spells: [], hand: "wand", broomSel: "", lastBroom: "", x: 6, y: 13 });
let S = fresh();
function save() { try { const h = HOUSES.find(h => h.id === P.map); [S.x, S.y] = P.map === "town" ? [P.x, P.y] : h ? [h.door[0], h.door[1] + 1] : P.map.startsWith("hog") ? [HOG_DOOR[0], 4] : [6, 13]; localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
const rec = (k, d) => (S.rec || (S.rec = {}))[k] || (S.rec[k] = d); // 놀이 기록
function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); return d ? { ...fresh(), ...d } : null; } catch (e) { return null; } }

// ───────── 마을 지도 ─────────
const W = 44, H = 52;
const town = { w: W, h: H, solid: new Uint8Array(W * H), kind: new Array(W * H).fill("g"), props: [] };
const at = (x, y) => y * W + x;
// 집은 모두 문을 열고 들어갈 수 있어요. 집 안 모습은 data/rooms.js 에서 꾸며요
const HOUSES = [
  { id: "home", x: 4, y: 8, w: 5, roof: "#e8635a", icon: "🏠", get name() { return ME.nick + "네 집"; } },
  { id: "school", x: 10, y: 8, w: 9, roof: "#4f86d9", icon: "🏫", name: "새싹 유치원" },
  { id: "library", x: 26, y: 8, w: 5, roof: "#8a6fc0", icon: "ㄱㄴㄷ", name: "한글나라" },
  { id: "books", x: 34, y: 8, w: 5, roof: "#2f7a6a", icon: "📚", name: "도서관" },
  { id: "hall", x: 20, y: 2, w: 5, roof: "#c0504a", icon: "🏛️", name: "마을회관", wall: "#f4e4c4" },
  { id: "hat", x: 4, y: 20, w: 5, roof: "#e87aa4", icon: "🎩", name: "모자·옷 가게" },
  { id: "pet", x: 12, y: 20, w: 5, roof: "#55b075", icon: "🐶", name: "펫 가게" },
  { id: "toy", x: 26, y: 20, w: 5, roof: "#f2a33c", icon: "🧸", name: "장난감 가게" },
  { id: "farm", x: 4, y: 31, w: 5, roof: "#d9a441", icon: "🌾", name: "할머니네 농가", wall: "#e8c898" },
  { id: "observatory", x: 12, y: 31, w: 5, roof: "#3d4f8f", icon: "🔭", name: "별빛 천문대", wall: "#e4e8f4" },
  { id: "museum", x: 26, y: 31, w: 5, roof: "#8f7a5a", icon: "🦕", name: "공룡 박물관", wall: "#e8e0d0" },
  { id: "cousin", x: 34, y: 31, w: 5, roof: "#a8365e", icon: "🎲", name: "사촌 언니네 집", wall: "#fbe4e8" },
];
// 퀴즈를 내는 주민. room: 사는 집, x·y: 집 안에서 서 있는 칸
const NPCS = [
  { id: "mayor", name: "촌장님", sub: "common", tag: "상식 퀴즈", room: "hall", x: 6, y: 2, look: { hair: "#f4f0ea", cloth: "#7a5fb0", pants: "#4c3d66", beard: "#fffaf2", style: "bald" },
    hi: `오, {call}! 우리 마을에서는 아는 것이 곧 용돈이란다. 허허허!` },
  { id: "teacher", name: "Sunny Teacher", sub: "math", tag: "수학·물건값 퀴즈", room: "school", x: 4, y: 2, look: { hair: "#c8864a", cloth: "#d9435a", pants: "#3f8f5a", long: true, glasses: true, ribbon: true },
    hi: "안녕, {call}! 나는 Sunny 선생님이야.\n숫자는 우리 친구! 계산 문제도, 물건값 문제도 천천히 생각하면 다 풀 수 있어." },
  { id: "lib", name: "한글 선생님 누리", sub: "korean", tag: "국어 퀴즈", room: "library", x: 5, y: 2, look: { hair: "#8a4a3a", cloth: "#f0e6d8", pants: "#7a4a6a", style: "bun" },
    hi: "한글나라에 온 걸 환영해! 가나다라~ 재미있는 우리말 퀴즈가 있단다." },
  { id: "story", name: "사서 선생님", sub: "story", tag: "위인·신화 퀴즈", room: "books", x: 5, y: 2, look: { hair: "#3a2a26", cloth: "#4a8a7a", pants: "#4a4a5a", glasses: true, long: true },
    hi: "쉿! 여기는 도서관이란다.\n위인전이랑 그리스 로마 신화, 어디까지 읽었니? 퀴즈로 알아볼까?" },
  { id: "star", name: "별박사", sub: "science", tag: "과학 퀴즈", room: "observatory", x: 5, y: 3, look: { hair: "#5fa8d8", cloth: "#f4f6fa", pants: "#4a5a7a", glasses: true, style: "spiky" },
    hi: "우주는 넓고 궁금한 건 많지! 과학 실험… 아니, 과학 퀴즈 시작해 볼까?" },
  { id: "Jack", name: "Jack Teacher", sub: "english", tag: "영어 퀴즈", room: "school", x: 14, y: 2, face: 1, look: { hair: "#241a16", skin: "#b07a52", cloth: "#2c5fb8", pants: "#3a4a6a", tee: "#fff", trim: "#2a1d18", style: "quiff", shoe: "#f4f6fa" },
    hi: "Hello, {name}! I'm Jack. Let's have fun with English!" },
  { id: "farmer", name: "농부 할머니", sub: "nature", tag: "동물·식물 퀴즈", room: "farm", x: 5, y: 3, look: { hair: "#d8d4d0", cloth: "#7fa858", pants: "#6a5a46", long: true, hat: { sprite: "straw" } },
    hi: "아이고, 우리 강아지 왔네! 동물이랑 채소 이야기 좀 들어 볼래?" },
  { id: "fisher", name: "낚시꾼 삼촌", sub: "riddle", tag: "수수께끼", room: "town", x: 33, y: 22, face: 3, look: { hair: "#4a3a32", skin: "#e8b48a", cloth: "#4a7ab8", pants: "#6a6a52", stubble: true, hat: { sprite: "cap", color: "#5f9a6a" } },
    hi: "{call}, 연못에서 같이 낚시할래?\n심심하면 수수께끼도 내 줄게. 히히." },
  { id: "dino", name: "공룡 탐험가", sub: "dino", tag: "공룡 퀴즈", room: "museum", x: 9, y: 3, look: { hair: "#7a4a2a", skin: "#f2c8a0", cloth: "#c8a86a", pants: "#7a6240", hat: { sprite: "dino" } },
    hi: "크아앙! 놀랐지? 박물관에 새 공룡 화석이 들어왔어!" },
].map(n => ({ face: 0, ...n, dir: n.face || 0, rest: 0, fishRest: 0 }));
const SUBNAME = { ...Object.fromEntries(NPCS.map(n => [n.sub, n.tag])), math: "수학 퀴즈", money: "물건값 퀴즈" };
// 가게 주인: 말을 걸면 가게 물건을 보여 준다
const KEEPERS = [
  { id: "toyk", name: "장난감 가게 주인", room: "toy", shop: "toy", x: 5, y: 2, look: { hair: "#e0583e", cloth: "#ffd84a", pants: "#3f7fe0", style: "pony" },
    hi: "어서 오렴! 신나는 장난감이 가득하단다." },
  { id: "hatk", name: "모자 가게 주인", room: "hat", shop: "hat", x: 3, y: 2, look: { hair: "#2f2a33", cloth: "#e87aa4", pants: "#4a4a6a", long: true, hat: { sprite: "wizard", color: "#b8507a" } },
    hi: "어서 와요~ 멋쟁이 손님! 천천히 둘러봐요." },
  { id: "clothk", name: "옷가게 언니", room: "hat", shop: "clothes", x: 8, y: 2, look: { hair: "#3a2a2a", cloth: "#5a8ad8", pants: "#f4f6fa", long: true, ribbon: true, glasses: true },
    hi: "어서 오세요~ 멋쟁이 손님! 예쁜 옷이 잔뜩 있어요.\n마음에 드는 옷을 골라 봐요!" },
  { id: "petk", name: "펫 가게 주인", room: "pet", shop: "pet", x: 5, y: 2, look: { hair: "#4a3020", skin: "#c68a5a", cloth: "#55b075", pants: "#4a5068", style: "curly" },
    hi: "쉿, 아기 동물들이 자고 있어요. 친구를 찾아볼래요?" },
].map(k => ({ ...k, dir: 0, face: 0 }));
// 마을을 오가는 재미있는 이웃과 동물들. route: 왔다 갔다 하는 길, box: 어슬렁거리는 범위, prop: 옆에 둔 물건
const FOLK = [
  { id: "mail", name: "우체부 아저씨", route: [[4, 16], [19, 16], [19, 19], [24, 19], [24, 16], [39, 16]], speed: 2.2,
    look: { hair: "#3a2a20", skin: "#f0c49a", cloth: "#d94a3e", pants: "#2f3a5a", hat: { sprite: "cap", color: "#c43a30" } } },
  { id: "jog", name: "조깅 할아버지", route: [[4, 27], [19, 27], [19, 29], [24, 29], [24, 27], [39, 27]], speed: 3.2,
    look: { hair: "#e8e4de", cloth: "#f07a3a", pants: "#e86a2a", style: "bald", mustache: "#f4f0ea", shoe: "#fff", hat: { sprite: "band", color: "#3fb0e0" } } },
  { id: "painter", name: "화가 언니", x: 24, y: 24, face: 1, prop: { x: 23, y: 24, draw: "easel" },
    look: { hair: "#d86a4a", cloth: "#7fc8c0", pants: "#5a4a7a", long: true, hat: { sprite: "beret", color: "#3a3a6a" } } },
  { id: "bungeo", name: "붕어빵 할아버지", x: 18, y: 13, face: 3, prop: { x: 19, y: 13, draw: "cart" },
    look: { hair: "#bcb8b0", skin: "#eab88e", cloth: "#8a5a3a", pants: "#4a4038", apron: true, glasses: true, mustache: "#d8d4d0" } },
  { id: "kid", name: "콩이", x: 20, y: 29,
    look: { hair: "#1e1a1a", cloth: "#b48cf0", pants: "#3f7fe0", shoe: "#ff6f91", hat: { sprite: "bunny" } } },
  { id: "dog", name: "바둑이", icon: "🐕", box: [18, 23, 25, 30], speed: 2.6 },
  { id: "cat", name: "나비", icon: "🐈", box: [24, 24, 33, 27], speed: 1.4 },
  // 새싹 유치원 A반 친구들 (책상 뒤에 서 있어요)
  ...[["leo", "Leo", 3, 4, { hair: "#5a3726", cloth: "#3fa0e0", pants: "#2f3a5a", style: "spiky", shoe: "#e0483e" }],
    ["mia", "Mia", 6, 4, { hair: "#e8b84a", cloth: "#9ad46a", pants: "#6a4a8a", style: "curly" }],
    ["lily", "Lily", 12, 4, { hair: "#f4e8b8", cloth: "#7fc8f0", pants: "#4a6ab0", long: true, ribbon: true }],
    ["noah", "Noah", 15, 4, { hair: "#2a2026", skin: "#e8b48a", cloth: "#f2a33c", pants: "#4a5a4a", hat: { sprite: "cap", color: "#3f7fe0" } }],
    ["maxkid", "Max", 3, 7, { hair: "#8a4a2a", cloth: "#e0483e", pants: "#30303a", glasses: true }],
    ["zoe", "Zoe", 6, 7, { hair: "#3a2a24", cloth: "#f8a8d0", pants: "#c05a8a", style: "pony", ribbon: true }],
    ["ruby", "Ruby", 12, 7, { hair: "#1e1a1a", cloth: "#fff0a0", pants: "#e88a4a", style: "bun" }]]
    .map(([id, name, x, y, look]) => ({ id, name, x, y, look, room: "school", kid: true })),
  // 가족 공원
  // 사촌 언니네 집
  { id: "toby", name: "토비", icon: "🐩🤎", room: "cousin", x: 2, y: 6 },
  { id: "kang", name: "외할머니", x: 18, y: 44, prop: { x: 17, y: 44, draw: "basket" }, look: { hair: "#e8e0e8", skin: "#f8d2b0", cloth: "#c07ad0", pants: "#6a5a7a", style: "curly", apron: true } },
  { id: "gu", name: "외할아버지", x: 22, y: 44, look: { hair: "#d0ccc4", cloth: "#4a8ac0", pants: "#5a5040", stubble: true, hat: { sprite: "cap", color: "#e8853c" } } },
  { id: "bak", name: "친할아버지", x: 34, y: 45, look: { hair: "#bcb4ac", cloth: "#6aa84a", pants: "#4a4038", style: "spiky", mustache: "#9a928a", glasses: true } },
  { id: "kim", name: "친할머니", x: 38, y: 45, prop: { x: 39, y: 45, draw: "rack" }, look: { hair: "#8a6a7a", cloth: "#e85a7a", pants: "#3a3a5a", style: "bun", glasses: true, shoe: "#e0483e" } },
  { id: "omok", name: "오목 할아버지", x: 25, y: 18, face: 1, prop: { x: 24, y: 18, draw: "omok" }, look: { hair: "#e8e4de", cloth: "#6a5a8a", pants: "#4a4038", beard: "#f4f0ea", style: "bald", glasses: true } },
  { id: "uncle", name: "큰아빠", room: "cousin", x: 3, y: 4, face: 3, look: { hair: "#2a2226", cloth: "#5a6ab0", pants: "#3a3a3a", glasses: true, stubble: true } },
  { id: "aunt", name: "큰엄마", room: "cousin", x: 8, y: 3, look: { hair: "#6a3a2a", cloth: "#f2c84a", pants: "#7a5a9a", long: true, ribbon: false, style: "bun" } },
].map(f => ({ face: 0, room: "town", ...f, folk: true, dir: f.face || 0, x: f.x ?? (f.route ? f.route[0][0] : f.box[0]), y: f.y ?? (f.route ? f.route[0][1] : f.box[1]), walk: 0, wait: 0, leg: 1, ti: 1 }))
  .map(f => Object.assign(f, { px: f.x, py: f.y, home: [f.x, f.y] }));

const NOTICE = [18, 18]; // 마을 광장 게시판 자리 (화가 언니·오목 할아버지와 떨어지게)
let seed = 20;
const sr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
(function buildTown() {
  const fill = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) town.kind[at(x, y)] = k; };
  const ROADS = [15, 26, 37]; // 가로로 난 큰길
  for (const r of ROADS) fill(3, r, 40, r + 1, "p");
  fill(21, 6, 22, 41, "p"); fill(18, 12, 25, 19, "p"); fill(18, 23, 25, 30, "p"); // 위 광장, 아래 광장 fill(20, 6, 24, 7, "p");
  for (const h of HOUSES) {
    const dx = h.x + (h.w - 1) / 2; h.door = [dx, h.y + 3];
    if (h.path) fill(...h.path, "p"); else fill(dx, h.y + 4, dx, ROADS.find(r => r > h.y + 3), "p");
    for (let y = h.y; y < h.y + 4; y++) for (let x = h.x; x < h.x + h.w; x++) { town.solid[at(x, y)] = 1; town.kind[at(x, y)] = "h"; }
    town.props.push({ img: houseSprite(h.w, h.roof, h.icon, h.wall), x: h.x * T - 3, y: h.y * T - 10, base: (h.y + 4) * T - 2 });
  }
  fill(23, 6, 27, 7, "p"); fill(26, 2, 27, 5, "p"); // 마을 맨 위: 호그와트 가는 길
  fill(34, 20, 40, 23, "w"); fill(35, 19, 39, 24, "w");
  fill(6, 40, 14, 42, "s");
  const solid = (x, y) => { town.solid[at(x, y)] = 1; };
  for (let i = 0; i < W * H; i++) if (town.kind[i] === "w") town.solid[i] = 1;
  PLOTS.forEach(([x, y]) => solid(x, y)); // 하늘이 텃밭 (그림은 drawPlot)
  [[21, 15], [22, 15], [21, 16], [22, 16]].forEach(p => solid(...p)); // 위 광장: 커다란 크리스마스 트리
  town.props.push({ bigTree: true, x: 21 * T - 4, y: 15 * T - 12, base: 17 * T - 1 });
  [[21, 26], [22, 26], [21, 27], [22, 27]].forEach(p => solid(...p)); // 아래 광장: 소원 분수
  town.props.push({ fountain: true, x: 21 * T - 4, y: 26 * T - 12, base: 28 * T - 1 });
  [[35, 40], [36, 41]].forEach(p => solid(...p));
  [[26, 2], [27, 2], [26, 3], [27, 3]].forEach(p => solid(...p)); town.props.push({ portal: true, x: 26 * T, y: 2 * T, base: 4 * T - 1 }); // 호그와트로 가는 마법 문
  const outside = [...NPCS, ...FOLK].filter(n => n.room === "town" && !n.route && !n.box); outside.forEach(n => solid(n.x, n.y)); // 마을에 나와 있는 주민 (낚시꾼 삼촌, 화가 언니…)
  for (const f of FOLK) if (f.prop) { solid(f.prop.x, f.prop.y); outside.push(f.prop); town.props.push({ stand: f.prop.draw, x: f.prop.x * T, y: f.prop.y * T, base: f.prop.y * T + 14 }); }
  town.props.push({ icon: "🦴", x: 35 * T - 2, y: 40 * T - 4, base: 41 * T }, { icon: "🥚", x: 36 * T - 2, y: 41 * T - 4, base: 42 * T });
  // 나무와 꽃
  const free = (x, y) => town.kind[at(x, y)] === "g" && !town.solid[at(x, y)];
  town.trees = [];
  const park = (x, y) => x >= 16 && x <= 41 && y >= 39 && y <= 49; // 가족 공원은 나무 없이 넓은 잔디밭
  solid(13, 12); town.props.push({ icon: "🎄", x: 13 * T - 1, y: 12 * T - 6, base: 12 * T + 14 }); // 유치원 앞 트리
  town.decos = [];
  for (const [e, x, y] of [["🎄", 18, 12], ["🎄", 25, 12], ["⛄", 9, 17], ["⛄", 30, 28], ["⛄", 16, 36], ["⛄", 40, 47], ["🛷", 37, 18], ["🎁", 19, 12], ["🎁", 24, 12], ["🎄", 18, 23], ["🎄", 25, 23], ["⛄", 18, 30], ["⛄", 25, 30]]) { // 겨울 마을 장식
    if (town.solid[at(x, y)] || "hw".includes(town.kind[at(x, y)]) || [...NPCS, ...FOLK].some(n => n.room === "town" && n.x === x && n.y === y)) continue;
    solid(x, y); outside.push({ x, y }); town.props.push({ icon: e, x: x * T - 1, y: y * T - 6, base: y * T + 14 }); town.decos.push({ e, x, y });
  }
  town.props.push({ stand: "mat", x: 17 * T, y: 45 * T, base: 45 * T - 20 });
  solid(...NOTICE); outside.push({ x: NOTICE[0], y: NOTICE[1] }); town.props.push({ stand: "notice", x: NOTICE[0] * T, y: NOTICE[1] * T, base: NOTICE[1] * T + 14 }); // 광장 게시판
  const tree = (x, y, k) => { solid(x, y); town.trees.push([x, y]); town.props.push({ img: treeSprite(k), x: x * T - 9, y: y * T - 25, base: y * T + 14 }); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!free(x, y)) continue;
    const edge = x < 2 || y < 2 || x > W - 3 || y > H - 3;
    if (edge) { if ((x + y) % 2 === 0) tree(x, y, 0); else solid(x, y); continue; }
    let near = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ("phsw".includes(town.kind[at(x + i, y + j)]) || outside.some(n => n.x === x + i && n.y === y + j)) near = true;
    if (outside.some(n => n.x === x && n.y === y - 2)) near = true; // 나무가 주민을 가리지 않게
    const r = sr();
    if (park(x, y)) { if (r > .9) town.kind[at(x, y)] = "f"; continue; }
    if (!near && r < .13) tree(x, y, y < 8 ? 2 : sr() < .3 ? 1 : 0);
    else if (r > .86) town.kind[at(x, y)] = "f";
  }
})();

const ground = (() => { // 땅은 한 번만 그려 둔다
  const [c, g] = mk(W * T, H * T), k = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? "g" : town.kind[at(x, y)];
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x * T, Y = y * T, t = k(x, y);
    R(X, Y, T, T, (x + y) % 2 ? "#eef4fc" : "#e8f0fa"); // 눈밭
    for (let i = 0; i < 2; i++) { const a = Math.floor(sr() * 13), b = Math.floor(sr() * 13); R(X + a, Y + b, 3, 1, "#d6e2f0"); R(X + a + 1, Y + b - 1, 1, 1, "#fff"); }
    if (t === "f") { // 눈더미와 반짝이는 눈, 가끔 빨간 열매
      const a = 2 + Math.floor(sr() * 9), b = 4 + Math.floor(sr() * 8); R(X + a, Y + b, 6, 2, "#d0deee"); R(X + a + 1, Y + b - 1, 4, 1, "#fff");
      if (sr() < .3) { R(X + a + 1, Y + b - 3, 2, 2, "#2f7a45"); R(X + a + 2, Y + b - 2, 1, 1, "#e0483e"); }
      else { const c2 = 3 + Math.floor(sr() * 10), d2 = 2 + Math.floor(sr() * 10); R(X + c2, Y + d2 - 1, 1, 3, "#fff"); R(X + c2 - 1, Y + d2, 3, 1, "#fff"); }
    }
    const edge = (same, base, rim) => {
      R(X, Y, T, T, base);
      const n = same(k(x, y - 1)), s = same(k(x, y + 1)), w = same(k(x - 1, y)), e = same(k(x + 1, y));
      if (!n) R(X, Y, T, 2, rim); if (!s) R(X, Y + 14, T, 2, rim); if (!w) R(X, Y, 2, T, rim); if (!e) R(X + 14, Y, 2, T, rim);
      const gr = "#e8f0fa"; if (!n && !w) R(X, Y, 3, 3, gr); if (!n && !e) R(X + 13, Y, 3, 3, gr); if (!s && !w) R(X, Y + 13, 3, 3, gr); if (!s && !e) R(X + 13, Y + 13, 3, 3, gr);
    };
    if (t === "p") {
      edge(q => q === "p" || q === "h", "#d9d2c6", "#f4f8ff"); // 눈을 치운 길 (가장자리엔 눈이 쌓여 있다)
      if (x >= 18 && x <= 25 && ((y >= 12 && y <= 19) || (y >= 23 && y <= 30))) { /* 두 광장의 돌바닥 */ R(X, Y, T, T, (x + y) % 2 ? "#d8dde6" : "#e6eaf0"); R(X, Y + 15, T, 1, "#bcc4d0"); R(X + 15, Y, 1, T, "#bcc4d0"); if ((x * 5 + y * 3) % 4 === 0) R(X + 4, Y + 5, 4, 2, "#fff"); }
      else for (let i = 0; i < 2; i++) { R(X + 3 + Math.floor(sr() * 9), Y + 3 + Math.floor(sr() * 9), 2, 1, "#c4bcae"); R(X + 3 + Math.floor(sr() * 9), Y + 3 + Math.floor(sr() * 9), 2, 1, "#fff"); }
    }
    if (t === "w") { edge(q => q === "w", "#a9d8ee", "#f4f8ff"); if (sr() < .35) { const a = 2 + Math.floor(sr() * 8); R(X + a, Y + 5, 5, 1, "#e4f4fc"); R(X + a + 4, Y + 6, 3, 1, "#e4f4fc"); } } // 꽁꽁 언 연못
    if (t === "s") { edge(q => q === "s", "#a8754a", "#8a5c38"); for (let i = 3; i < 16; i += 5) R(X, Y + i, T, 1, "#8f6040"); R(X + 2 + Math.floor(sr() * 10), Y + 2 + Math.floor(sr() * 10), 2, 1, "#fff"); }
  }
  return c;
})();

// 집 안 (그림은 data/rooms.js)
const FAMILY = [
  { id: "mom", name: "엄마", room: "home", x: 9, y: 7, look: { hair: "#6a3f2c", cloth: "#f08fa8", pants: "#7d6bb0", long: true, apron: true } },
  { id: "dad", name: "아빠", room: "home", x: 6, y: 20, look: { hair: "#2f2a33", cloth: "#4f8f78", pants: "#4a5068", slim: true } },
].map(f => ({ ...f, dir: 0, face: 0 }));
// 호그와트 가는 길의 관문 친구들(gate: 관문 번호, hsub: 관문에서 내는 과목)과 성 안의 해리 포터, 덤블도어 교수님
const HOG_GATES = [34, 28, 22, 16, 10]; // 관문이 있는 줄 (호그와트 가는 길 방)
const ROBE = { cloth: "#2c2a36", pants: "#3a3844", tee: "#b8302a" };
const HOGS = [
  { id: "ron", name: "론", gate: 0, hsub: "math", look: { hair: "#e0662a", ...ROBE },
    hi: "안녕! 난 론 위즐리야.\n첫 번째 관문은 내가 지키고 있어.\n마법사 체스만큼 어려운 문제를 낼 거야!", ok: "우와, 맞혔어! 제법인데?\n관문을 열어 줄게. 다음은 헤르미온느야!", no: "앗, 아깝다! 오늘은 여기까지야.\n마을로 돌아가서 쉬고, 내일 다시 와!", after: "어서 가! 헤르미온느가 기다리고 있어.", later: ["또 왔구나! 빗자루 멋지다!\n나도 타 보고 싶어."] },
  { id: "hermione", name: "헤르미온느", gate: 1, hsub: "korean", look: { hair: "#8a5a32", style: "curly", long: true, ...ROBE },
    hi: "안녕, 난 헤르미온느 그레인저야.\n두 번째 관문이야. 책에서 본 문제를 낼게.\n잘 생각하고 골라야 해!", ok: "정답이야! 책을 많이 읽었구나.\n다음 관문은 해그리드가 지키고 있어.", no: "아, 아쉬워! 정답이 아니야.\n오늘은 돌아가서 책을 더 읽고, 내일 다시 와!", after: "해그리드에게 가 봐! 숲 쪽에 있어.", later: ["안녕! 오늘은 무슨 책을 읽었니?"] },
  { id: "hagrid", name: "해그리드", gate: 2, hsub: "nature", look: { hair: "#3a2a22", beard: "#3a2a22", style: "curly", cloth: "#6a4a30", pants: "#4a3424" },
    hi: "어이, 꼬마 마법사! 난 해그리드란다.\n동물이랑 숲 이야기라면 자신 있지.\n세 번째 관문, 내 문제를 맞혀 보렴!", ok: "허허, 맞혔구나! 똑똑한걸.\n다음은 맥고나걸 교수님이시다. 예의 바르게!", no: "이런, 틀렸구나!\n괜찮다, 괜찮아. 내일 다시 오렴.", after: "맥고나걸 교수님께 가 보렴!", later: ["오, 또 왔구나!\n노버트가 보고 싶다니까…"] },
  { id: "mcg", name: "맥고나걸 교수", gate: 3, hsub: "science", look: { hair: "#5a5a5a", style: "bun", glasses: true, cloth: "#2f6a45", pants: "#24523a", hat: { sprite: "wizard", color: "#2f6a45" } },
    hi: "나는 변신술을 가르치는 맥고나걸 교수란다.\n여기까지 오다니 제법이구나.\n하지만 네 번째 관문은 쉽지 않을 거야.", ok: "훌륭하구나. 그리핀도르에 10점!\n마지막 관문은 스네이프 교수님이 지키고 있다.", no: "아쉽구나. 정답이 아니란다.\n오늘은 돌아가 쉬고 내일 다시 도전하렴.", after: "스네이프 교수님께 가 보렴. 긴장 풀지 말고!", later: ["다시 보니 반갑구나.\n공부는 열심히 하고 있겠지?"] },
  { id: "snape", name: "스네이프 교수", gate: 4, hsub: "riddle", look: { hair: "#1a1a22", long: true, skin: "#f2e0d0", cloth: "#1e1e26", pants: "#1e1e26" },
    hi: "…나는 마법약을 가르치는 스네이프 교수다.\n마지막 관문이지.\n집중해서 풀어라. 기회는 딱 한 번뿐이다.", ok: "…흠. 맞았군.\n지나가도 좋다. 해리 포터가 성 안에서 기다린다.", no: "틀렸다.\n오늘은 돌아가라. 내일 다시 와서 증명해 보도록.", after: "…성으로 가라.", later: ["…또 왔나. 빗자루는 얌전히 타도록."] },
  { id: "harry", name: "해리 포터", room: "hogwarts", x: 3, y: 4, look: { hair: "#2a2226", style: "spiky", glasses: true, ...ROBE } },
  { id: "flitwick", name: "플리트윅 교수", room: "hogclass", x: 5, y: 2, look: { hair: "#f0f0f4", mustache: "#f0f0f4", cloth: "#3a5aa8", pants: "#2a3a78", hat: { sprite: "wizard", color: "#3a5aa8" } } },
  { id: "ollivander", name: "올리밴더 할아버지", room: "hogalley", shop: "wand", x: 2, y: 2, look: { hair: "#e8e8ee", style: "curly", cloth: "#4a3a6a", pants: "#2a2a3a" },
    hi: "어서 오너라. 지팡이가 마법사를 고르는 법이지…\n어디, 너에게 맞는 지팡이를 찾아볼까?" },
  { id: "broomk", name: "퀴디치 용품점 주인", room: "hogalley", shop: "broom", x: 10, y: 2, look: { hair: "#c8864a", style: "quiff", cloth: "#b8302a", pants: "#3a3844" },
    hi: "어서 와! 최고의 빗자루가 다 모였지.\n하늘을 제일 빨리 나는 마법사가 되어 볼래?" },
  { id: "dumbledore", name: "덤블도어 교수", room: "hogwarts", x: 7, y: 2, look: { hair: "#ececf2", beard: "#f4f4f8", glasses: true, cloth: "#6a4aa8", pants: "#4a3478", hat: { sprite: "wizard", color: "#6a4aa8" } } },
].map(q => q.gate === undefined ? { hog: true, dir: 0, face: 0, ...q } : { hog: true, room: "hogpath", x: 2, y: HOG_GATES[q.gate] + 1, dir: 3, face: 3, ...q });
const PEOPLE = [...NPCS, ...KEEPERS, ...FAMILY, ...FOLK, ...HOGS];
const ROOMS = {};
for (const [id, d] of Object.entries(ROOM_DEFS)) {
  const { w, h } = d, r = ROOMS[id] = { id, w, h, solid: new Uint8Array(w * h), things: d.things || [], door: d.door || [(w - 1) / 2, h - 1] };
  r.enter = d.enter || [r.door[0], r.door[1] - 1, 2]; // 들어왔을 때 서는 곳과 방향
  const mark = (x, y) => { r.solid[y * w + x] = 1; };
  for (let x = 0; x < w; x++) { mark(x, 0); mark(x, 1); }
  if (d.plan) d.plan.forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") mark(x, y); })); // 방 사이 벽
  const [c, g] = mk(w * T, h * T), p = pen(g);
  if (d.paint) d.paint(p); else shell(p, w, h, d.th);
  if (d.wall) d.wall(p); if (d.floor) d.floor(p);
  for (const t of r.things) {
    t.w = t.w || 1; t.h = t.h || 1; t.top = t.top || 0;
    for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) mark(t.x + i, t.y + j);
    if (!t.draw) continue; // 그림이 방 배경에 이미 있는 가구 (하늘이네 침대 등)
    t.up = t.top + 22; // 위에 올려 둔 물건이 잘리지 않게 여유를 둔다
    const [tc, tg] = mk(t.w * T + 8, t.h * T + t.up + 4); tg.translate(4 - t.x * T, t.up - t.y * T); t.draw(pen(tg), t.x * T, t.y * T); t.img = tc;
  }
  PEOPLE.filter(q => q.room === id).forEach(q => mark(q.x, q.y));
  r.bg = c;
}
const room = () => ROOMS[P.map];
const thingAt = (r, x, y) => r.things.find(t => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h);

// ───────── 플레이어 ─────────
// px, py: 실제 위치(칸 단위 소수), x, y: 지금 밟고 있는 칸
const P = { map: "title", x: 6, y: 13, px: 6, py: 13, dir: 0, moving: false, walk: 0, jumpT: -9 };
const jumpH = () => { const t = tNow - P.jumpT; return t >= 0 && t < .5 ? Math.round(Math.sin(t / .5 * Math.PI) * 12) : 0; };
let jumps = 0;
function jump() { if (busy || P.map === "title" || tNow - P.jumpT < .5) return; P.jumpT = tNow; jumps++; Sound.fx("jump"); }
const pet = { px: 6, py: 13, flip: false };
let busy = false, sparks = [], flies = [], tNow = 0, boostUntil = 0;
const held = [], stick = { x: 0, y: 0 }; let tap = -1;
const openMenu = () => run(menu);
function act(fn) { if (!busy && P.map !== "title") fn(); }
const inRoom = () => !!ROOMS[P.map];
const map = () => ROOMS[P.map] || town;
function myLook(wear = S.outfit) { const h = S.hat && itemOf(S.hat), o = wear && OUTFITS.find(o => o.id === wear); return { ...LOOKS[S.look], ...(o ? { cloth: o.cloth, pants: o.pants, trim: o.trim, tee: o.tee, apron: o.apron, ...(o.hat && !(h && h.sprite) ? { hat: o.hat } : {}) } : {}), ...(S.shoes ? { shoe: "#ffd84a" } : {}), ...(h && h.sprite ? { hat: { sprite: h.sprite, color: h.color || "#e0483e" } } : {}), ...(S.hand === "wand" && S.magic.includes("wand") ? { wand: 1 } : {}) }; } // 지팡이를 들면 손에 보인다
function blocked(x, y) { const m = map(); if (flying && P.map === "town") return x < 1 || y < 1 || x >= m.w - 1 || y >= m.h - 2; return x < 0 || y < 0 || x >= m.w || y >= m.h || !!m.solid[y * m.w + x] || (P.map === "home" && !!S.placed[x + "," + y]); }
function warp(m, x, y, dir) { if (m !== "town") flying = false; Object.assign(P, { map: m, x, y, px: x, py: y, dir, moving: false }); Object.assign(pet, { px: x, py: y }); resize(); measureHud(); if (m === "town" && typeof myBroom === "function" && myBroom() && !tagLive()) flying = true; } // 빗자루를 끼고 있으면 마을에 나오자마자 탄다

function addSpark() {
  for (let i = 0; i < 80; i++) {
    const x = ri(3, W - 4), y = ri(4, H - 4);
    if ("gf".includes(town.kind[at(x, y)]) && reach[at(x, y)] && !(x === P.x && y === P.y) && !sparks.some(s => s.x === x && s.y === y)) { sparks.push({ x, y }); return; }
  }
}
const reach = (() => { // 걸어서 갈 수 있는 칸
  const r = new Uint8Array(W * H), q = [[6, 13]]; r[at(6, 13)] = 1;
  while (q.length) { const [x, y] = q.pop(); for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d]; if (a >= 0 && b >= 0 && a < W && b < H && !r[at(a, b)] && !town.solid[at(a, b)]) { r[at(a, b)] = 1; q.push([a, b]); } } }
  return r;
})();

// 가까이 있는 것 중 바라보는 쪽에 있고 가장 가까운 것
function target() {
  const cx = P.px + .5, cy = P.py + .65; let best = null, score = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    if (!i && !j) continue;
    const t = lookAt(P.x + i, P.y + j); if (!t) continue;
    const dx = t.x + .5 - cx, dy = t.y + .5 - cy, d = Math.hypot(dx, dy); if (d > (t.say ? 1.2 : 1.45)) continue;
    const v = d - (dx * DX[P.dir] + dy * DY[P.dir]) / d * .6 + (t.say ? .8 : 0);
    if (v < score) { score = v; best = t; }
  }
  return best;
}
function lookAt(x, y) {
  if (P.map === "town") {
    const h = HOUSES.find(h => h.door[0] === x && h.door[1] === y);
    if (h && isNight() && h.id !== "home" && !OP()) return { x, y, name: h.name, act: "문이 닫혔어요", say: ["쿨쿨… 문이 꼭 닫혀 있어요.\n모두 잠들었나 봐요.", "똑똑! …대답이 없어요.\n밤이라 모두 자고 있나 봐요. 나도 집에 가야지!"] };
    if (h) return { h, x, y, name: h.name, act: "들어가기" };
    if (y >= 2 && y <= 3 && HOG_DOOR.includes(x)) return { hog: 1, x, y, name: "호그와트 가는 길", act: S.lv < HOG_LV && !OP() ? `Lv.${HOG_LV}부터 지나가요` : "지나가기" };
    if (isNight()) return null; // 밤에는 마을 친구들도 모두 집에 갔다
    const q = PEOPLE.find(q => q.room === "town" && q.x === x && q.y === y); if (q) return person(q, x, y);
    if (town.kind[at(x, y)] === "w") return { x, y, name: "꽁꽁 언 연못", act: "들여다보기", say: ["꽁꽁 언 연못 아래에서 물고기들이 헤엄쳐요. 뻐끔뻐끔!", "얼음이 반짝반짝! 연못 위쪽에 빨간 썰매가 있어요.\n썰매에 말을 걸면 썰매 경주를 할 수 있어요!"] };
    if (x === NOTICE[0] && y === NOTICE[1]) return { notice: 1, x, y, name: "마을 게시판", act: "순위 보기" };
    if (x >= 21 && x <= 22 && y >= 15 && y <= 16) return { xtree: 1, x, y, name: "커다란 크리스마스 트리", act: "카드 보기·달기" };
    if (x >= 21 && x <= 22 && y >= 26 && y <= 27) return { x, y, name: "소원 분수", act: "소원 빌기", say: "퀴즈를 많이 맞히게 해 주세요!\n…퐁당! 왠지 좋은 일이 생길 것 같아." };
    const pi = PLOTS.findIndex(([a, b]) => a === x && b === y); if (pi >= 0) return plotTarget(pi, x, y);
    const dc = town.decos.find(d => d.x === x && d.y === y);
    if (dc) return { x, y, ...{
      "🎄": { name: "크리스마스 트리", say: ["반짝반짝 크리스마스 트리!\n꼭대기 별이 마을을 환하게 비춰.", "트리 아래에 선물이 잔뜩!\n산타 할아버지가 벌써 다녀가셨나?"] },
      "⛄": { name: "눈사람", act: "인사하기", say: ["안녕, 눈사람! 당근 코가 멋지다!\n…눈사람이 웃은 것 같아!", "누가 만든 눈사람일까?\n목도리까지 둘러 줬네. 따뜻하겠다!", "눈사람 손이 나뭇가지야.\n추워도 씩씩하게 마을을 지켜 주고 있어!"] },
      "🛷": { name: "썰매", act: "썰매 경주", race: 1, say: undefined },
      "🎁": { name: "선물 상자", say: ["'메리 크리스마스!'라고 쓰여 있어.\n무엇이 들어 있을까? 두근두근!"] },
    }[dc.e] };
    if ((x === 35 && y === 40) || (x === 36 && y === 41)) return { x, y, name: "공룡 화석", act: "살펴보기", say: "우아, 아주아주 오래된 공룡의 흔적이야!" };
  } else if (inRoom()) {
    if (P.map === "hogpath") { const g = HOG_GATES.indexOf(y); if (g >= 0 && x >= 3 && x <= 7 && g >= hogOpen()) { const q = HOGS.find(q => q.gate === g); return { ...person(q, x, y), name: "마법 관문", act: `${q.name}의 퀴즈` }; } }
    if (isNight() && !P.map.startsWith("hog")) { const q = FAMILY.find(q => q.room === P.map && q.x === x && q.y === y), t = thingAt(room(), x, y); return q ? person(q, x, y) : t && t.bed ? { bed: 1, x, y, name: "포근한 침대", act: "잠자기" } : null; }
    if (P.map === "home") { const id = S.placed[x + "," + y]; if (id) return { item: itemOf(id), x, y, name: itemOf(id) ? itemOf(id).name : "?", act: "만지기" }; }
    const q = PEOPLE.find(q => q.room === P.map && q.x === x && q.y === y); if (q) return person(q, x, y);
    const t = thingAt(room(), x, y); if (!t) return null;
    if (t.via) { const q = PEOPLE.find(q => q.id === t.via); return { ...person(q, x, y), hy: q.y }; } // 계산대 너머로 말 걸기
    if (t.bed) return { bed: 1, x, y, name: "포근한 침대", act: "잠자기" };
    if (t.pig) return { pig: 1, x, y, name: "돼지저금통", act: "열어보기" };
    if (t.closet) return { closet: 1, x, y, name: t.name, act: "옷 고르기", hy: t.y };
    if (t.bath) return { bath: 1, x, y, name: t.name, act: "목욕하기", hy: t.y };
    if (t.letter) return { letter: 1, x, y, name: t.name, act: "편지 보기", hy: t.y - (t.top ? 1 : 0) };
    if (t.go) return { go: t.go, x, y, name: t.name, act: "들어가기", hy: t.y };
    if (t.quid) return { quid: 1, x, y, name: t.name, act: "들어가기", hy: t.y };
    if (t.name) return { x, y, name: t.name, act: t.act || "살펴보기", say: t.say, hy: t.y - (t.top ? 1 : 0) };
  }
  return null;
}
function person(q, x, y) {
  if (q.hog && !q.shop) return { hg: q, p: q, x, y, name: q.name, act: q.gate !== undefined && q.gate >= hogOpen() ? "관문 퀴즈" : q.id === "harry" && !hogS().done && !hogRun.harry ? "마지막 퀴즈" : q.id === "dumbledore" && !hogS().done && hogRun.harry ? "선물 받기" : q.id === "flitwick" ? (S.spells.includes(SPELL.id) ? "이야기하기" : "마법 배우기") : "이야기하기" };
  if (q.folk) return { o: q, p: q, x: q.room === "town" ? q.px : x, y: q.room === "town" ? q.py : y, name: q.name, act: folkAct(q) };
  if (q.id === "fisher") return { n: q, p: q, x, y, name: q.name, act: "낚시·수수께끼" };
  if (q.sub) return { n: q, p: q, x, y, name: q.name, act: q.rest > tNow ? "인사하기" : q.tag };
  if (q.shop) return { k: q, p: q, x, y, name: q.name, act: "구경하기" };
  return { f: q, p: q, x, y, name: q.name, act: "이야기하기" };
}

// ───────── 화면 그리기 ─────────
const cv = $("#cv"), cx = cv.getContext("2d");
let scale = 4, vw = 0, vh = 0, cam = { x: 0, y: 0 };
function resize() {
  const d = window.devicePixelRatio || 1, w = innerWidth * d, h = innerHeight * d;
  const tgt = inRoom() ? Math.max(150, Math.min(225, ROOMS[P.map].h * T + 44)) : 225; // 큰 방(유치원)은 한눈에 보이게 조금 멀리서, 아주 큰 집은 마을처럼 따라다니며
  scale = Math.max(2, (tgt > 150 ? Math.floor : Math.round)(Math.min(h / tgt, w / 180))); vw = Math.ceil(w / scale); vh = Math.ceil(h / scale);
  cv.width = vw; cv.height = vh; cv.style.width = vw * scale / d + "px"; cv.style.height = vh * scale / d + "px"; cx.imageSmoothingEnabled = false;
}
let hudB = 0; // 위쪽 정보창 아래 끝 (게임 화면 점 단위)
const measureHud = () => { const r = $("#hud").getBoundingClientRect(); hudB = r.height ? (r.bottom + 4) * (window.devicePixelRatio || 1) / scale : 0; };
addEventListener("resize", () => { resize(); measureHud(); }); resize();
const css = v => v * scale / (window.devicePixelRatio || 1);

const labels = [...HOUSES, { name: "🏰 호그와트 가는 길", x: 26, w: 2, y: 2 }].map(h => { const e = document.createElement("div"); e.className = "label hide"; $("#labels").append(e); return { h, e }; });
const peopleLabels = PEOPLE.map(q => { const e = document.createElement("div"); e.className = "label hide"; e.textContent = q.name; $("#labels").append(e); return { q, e }; });
const meLabel = document.createElement("div"); meLabel.className = "label me hide"; $("#labels").append(meLabel);
const meBub = document.createElement("div"); meBub.className = "bubble hide"; $("#labels").append(meBub);
const fieldLabel = document.createElement("div"); fieldLabel.className = "label hide"; $("#labels").append(fieldLabel);
function showNames() { labels.forEach(l => l.e.textContent = l.h.name); meLabel.textContent = ME.name; fieldLabel.textContent = `🌱 ${ME.nick} 텃밭`; }
const B_READY = bubbleSprite("?"), B_REST = bubbleSprite("z");

function draw() {
  const inTown = !inRoom(), m = map(), mw = m.w * T, mh = m.h * T;
  const px = P.px * T, py = P.py * T;
  let tx = px + 8 - vw / 2, ty = py + 4 - vh / 2;
  if (P.map === "title") { tx = (mw - vw) / 2 + Math.sin(tNow / 9) * (mw - vw) / 2.4; ty = (mh - vh) / 2 + Math.cos(tNow / 12) * (mh - vh) / 3; }
  cam.x = Math.round(mw <= vw ? (mw - vw) / 2 : Math.max(0, Math.min(mw - vw, tx)));
  cam.y = Math.round(mh <= vh ? -Math.min(vh - mh, Math.max((vh - mh) / 2, inRoom() ? hudB : 0)) : Math.max(0, Math.min(mh - vh, ty))); // 집 안은 위쪽 정보창에 가리지 않게
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = "#14181f"; cx.fillRect(0, 0, vw, vh); cx.translate(-cam.x, -cam.y);
  const ents = [], bounce = Math.floor(tNow * 2) % 2;
  const shadow = (x, y, w = 10) => { cx.fillStyle = "#00000030"; cx.fillRect(x + 8 - w / 2, y + 12, w, 3); cx.fillRect(x + 9 - w / 2, y + 11, w - 2, 5); };

  if (inTown) {
    cx.drawImage(ground, 0, 0);
    cx.fillStyle = "#ffffff";
    for (let y = 19; y <= 24; y++) for (let x = 34; x <= 40; x++) if (town.kind[at(x, y)] === "w" && (x * 7 + y * 5) % 5 === 0 && Math.sin(tNow * 2 + x * 3 + y) > .7) { cx.fillRect(x * T + 7, y * T + 5, 1, 3); cx.fillRect(x * T + 6, y * T + 6, 3, 1); }
    const f = iconSprite("🐟", 12), ft = tNow * .5; cx.globalAlpha = .3; cx.drawImage(f, Math.round(37 * T + Math.cos(ft) * 28), Math.round(21.6 * T + Math.sin(ft * 2) * 9)); cx.globalAlpha = 1;
    for (const p of town.props) if (p.x < cam.x + vw + 20 && p.x > cam.x - 130 && p.y < cam.y + vh + 80 && p.y > cam.y - 90) ents.push({ b: p.base, f: () => { const l = lift(p); if (l) { cx.save(); cx.translate(0, -l); }
      if (p.img) cx.drawImage(p.img, p.x, p.y);
      else if (p.icon) { shadow(p.x + 2, p.y + 4, 14); cx.drawImage(iconSprite(p.icon, 18), p.x, p.y); }
      else if (p.stand) stand(p);
      else if (p.crop !== undefined) cx.drawImage(iconSprite(["🥕", "🥬", "🌽"][p.crop], 16), p.x, p.y - 2);
      else if (p.bigTree) bigTree(p.x, p.y);
      else if (p.portal) hogPortal(p.x, p.y);
      else fountain(p.x, p.y);
      if (l) cx.restore();
    } });
    PLOTS.forEach(([x, y], i) => ents.push({ b: y * T + 12, f: () => drawPlot(i, x * T, y * T) }));
    if (!isNight()) for (const s of sparks) ents.push({ b: s.y * T, f: () => { const u = Math.floor(tNow * 4 + s.x) % 4; cx.drawImage(COINSPR, s.x * T + 4, s.y * T + 4 - (u % 2)); cx.fillStyle = "#fff"; const a = [[2, 3], [12, 2], [13, 10], [3, 11]][u]; cx.fillRect(s.x * T + a[0] - 1, s.y * T + a[1], 3, 1); cx.fillRect(s.x * T + a[0], s.y * T + a[1] - 1, 1, 3); } });
    for (const h of HOUSES) { // 퀴즈를 내는 주민이 있는 집은 문 위에 ? 를 띄운다
      const ns = NPCS.filter(n => n.room === h.id); if (!ns.length || P.map !== "town" || isNight()) continue;
      const b = (bounce + h.x) % 2, img = ns.some(n => n.rest <= tNow) ? B_READY : B_REST;
      ents.push({ b: (h.y + 4) * T - 1, f: () => cx.drawImage(img, h.door[0] * T + 2, (h.y + 4) * T - 38 - b) });
    }
  } else {
    cx.drawImage(m.bg, 0, 0);
    for (const t of m.things) if (t.img) ents.push({ b: (t.y + t.h) * T, f: () => cx.drawImage(t.img, t.x * T - 4, t.y * T - t.up - lift(t)) });
    if (P.map === "hogpath") hogDraw(ents);
    if (P.map === "home") for (const [k, id] of Object.entries(S.placed)) { const it = itemOf(id), [x, y] = k.split(",").map(Number); if (it) ents.push({ b: y * T + 14, f: () => { shadow(x * T, y * T, 14); cx.drawImage(iconSprite(it.icon, 20), x * T - 2, y * T - 5); } }); }
  }
  const here = inTown ? "town" : P.map;
  const night = isNight();
  for (const q of PEOPLE) if (q.room === here && !q.gone && !(night && !FAMILY.includes(q) && !q.hog)) ents.push({ b: (q.folk ? q.py : q.y) * T + 15, f: () => {
    const x = Math.round((q.folk ? q.px : q.x) * T), y = Math.round((q.folk ? q.py : q.y) * T) - lift(q), b = (bounce + q.x) % 2;
    if (q.icon) return drawAnimal(q, x, y, shadow);
    const fr = q.moving ? [1, 0, 2, 0][Math.floor(q.walk * 2.4) % 4] : 0;
    shadow(x, y); cx.drawImage(charSprite(q.look, q.dir, fr), x, y - 6 - HEADROOM - (fr ? 1 : 0));
    if (q.id === "fisher" && q.dir === 3) { cx.fillStyle = "#7a4a34"; for (let i = 0; i < 12; i++) cx.fillRect(x + 12 + i, y + 6 - i, 1, 2); cx.fillStyle = "#fff"; cx.fillRect(x + 24, y - 5, 1, 14 + b); cx.fillStyle = "#e0483e"; cx.fillRect(x + 23, y + 9 + b, 3, 3); }
    if (q.id === "Jack" && q.dir === 1) teachAtBoard(x, y);
    if (q.sub && P.map !== "title") cx.drawImage(q.rest > tNow ? B_REST : B_READY, x + 2, y - (q.look.hat ? 23 : 20) - b);
  } });
  if (P.map !== "title") {
    if (S.pet) { const it = itemOf(S.pet), x = pet.px * T, y = pet.py * T - lift(pet); if (it && Math.hypot(pet.px - P.px, pet.py - P.py) > .3) ents.push({ b: y + 13, f: () => {
      const hop = P.moving ? Math.abs(Math.sin(P.walk * Math.PI)) * 3 : bounce; shadow(Math.round(x), Math.round(y), 9);
      cx.save(); cx.translate(Math.round(x) + 8, Math.round(y - hop) - 3); if (pet.flip) cx.scale(-1, 1); cx.drawImage(iconSprite(it.icon, 18), -9, 0); cx.restore();
    } }); }
    if (bathAt && P.map === "home") ents.push({ b: bathAt.y + 30, f: () => drawBath(bathAt) }); else
    ents.push({ b: flying ? 1e7 : py + 14, f: () => { // 빗자루를 타면 집과 나무보다 위에 그린다
      if (flying) { const lift = 12 + Math.round(Math.sin(tNow * 3) * 2); shadow(Math.round(px), Math.round(py), 7); if (P.dir !== 0) drawBroom(Math.round(px), Math.round(py), lift); cx.drawImage(charSprite(myLook(), P.dir, 1), Math.round(px), Math.round(py) - 7 - HEADROOM - lift); if (P.dir === 0) drawBroom(Math.round(px), Math.round(py), lift); return; }
      const j = jumpH(), fr = j ? 1 : P.moving ? [1, 0, 2, 0][Math.floor(P.walk * 2.4) % 4] : 0; shadow(Math.round(px), Math.round(py), j > 6 ? 7 : 10);
      cx.drawImage(charSprite(myLook(), P.dir, fr), Math.round(px), Math.round(py) - 6 - HEADROOM - (fr ? 1 : 0) - j - lift(P));
    } });
  }
  for (const f of Object.values(friends)) if (f.m === here && P.map !== "title") ents.push({ b: f.ry * T + 14, f: () => drawFriend(f, shadow) });
  if (inTown) for (const d of doves) if (!d.gone) ents.push({ b: d.y * T + 8, f: () => drawDove(d, shadow) });
  ents.sort((a, b) => a.b - b.b).forEach(e => e.f());
  for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i], a = tNow - h.t; if (a < 0) continue; if (a > 1.2) { hearts.splice(i, 1); continue; } cx.globalAlpha = Math.min(1, 1.6 - a); cx.drawImage(iconSprite(h.c, 10), Math.round(h.x * T + 3 + Math.sin(a * 6 + h.k) * 3), Math.round(h.y * T - 10 - a * 18)); cx.globalAlpha = 1; }
  if (myEmote.t > tNow && P.map !== "title") emoteBubble(myEmote.c, Math.round(px), Math.round(py) - 30 - jumpH());
  if (boostUntil > tNow && P.moving && P.map !== "title") { cx.fillStyle = "#ffffffb0"; for (let i = 0; i < 3; i++) { const k = (tNow * 9 + i) % 3; cx.fillRect(Math.round(px + 8 - DX[P.dir] * (6 + k * 3)) + (i - 1) * 3, Math.round(py + 14 - DY[P.dir] * (4 + k * 3)), 2, 2); } }
  if (inTown) for (const b of flies) { cx.fillStyle = "#fff"; const sx = ((b.x + Math.sin(tNow * .8 + b.p) * 12 - cam.x * .3) % vw + vw) % vw, sy = ((b.y + tNow * b.v - cam.y * .3) % vh + vh) % vh; cx.globalAlpha = b.a; cx.fillRect(Math.round(cam.x + sx), Math.round(cam.y + sy), b.s, b.s); cx.globalAlpha = 1; }
  if (false) for (const b of flies) { cx.fillStyle = b.c; const o = Math.floor(tNow * 8 + b.p) % 2; const x = Math.round(b.x + Math.sin(tNow * .7 + b.p) * 30), y = Math.round(b.y + Math.sin(tNow * 1.3 + b.p) * 14); cx.fillRect(x - (o ? 2 : 1), y, o ? 2 : 1, 2); cx.fillRect(x + 1, y, o ? 2 : 1, 2); cx.fillStyle = "#3a2430"; cx.fillRect(x, y, 1, 2); }

  // 저녁에는 어둑어둑, 밤에는 깜깜. 밤에는 하늘이네 집 문과 거실등만 밝다
  if (P.map !== "title" && !byeOn && duskK() > 0) {
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0);
    const glow = (x, y, r0, r1, a, col) => { const gr = cx.createRadialGradient(x, y, r0, x, y, r1); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); cx.fillStyle = gr; cx.fillRect(0, 0, vw, vh); };
    if (!isNight()) { const k = .35 + .65 * duskK(); /* 저녁이 되자마자 살짝 어둑어둑 */ cx.fillStyle = `rgba(60,30,90,${(.3 * k).toFixed(3)})`; cx.fillRect(0, 0, vw, vh); cx.fillStyle = `rgba(255,120,40,${(.1 * k).toFixed(3)})`; cx.fillRect(0, 0, vw, vh); }
    else if (P.map === "home") { const [hx, hy] = ROOM_DEFS.home.light, lx = (hx + .5) * T - cam.x, ly = (hy + .5) * T - cam.y, gr = cx.createRadialGradient(lx, ly, 24, lx, ly, 125); gr.addColorStop(0, "rgba(8,10,30,0)"); gr.addColorStop(1, "rgba(8,10,30,.8)"); cx.fillStyle = gr; cx.fillRect(0, 0, vw, vh); glow(lx, ly, 0, 60, .14, "255,210,130"); }
    else { cx.fillStyle = inTown ? "rgba(10,16,52,.58)" : "rgba(8,10,30,.7)"; cx.fillRect(0, 0, vw, vh); if (inTown) { const h = HOUSES[0]; glow((h.door[0] + .5) * T - cam.x, (h.door[1] + .3) * T - cam.y, 4, 64, .5, "255,205,120"); } }
    cx.restore();
  }
  // DOM 이름표
  for (const { h, e } of labels) {
    const x = (h.x + h.w / 2) * T - cam.x, y = h.y * T - 12 - cam.y, show = P.map === "town" && x > -40 && x < vw + 40 && y > -20 && y < vh;
    e.classList.toggle("hide", !show); if (show) e.style.transform = `translate(${css(x)}px,${css(y)}px) translate(-50%,-100%)`;
  }
  { const x = 10.5 * T - cam.x, y = 39.4 * T - cam.y, show = P.map === "town" && x > -60 && x < vw + 60 && y > -20 && y < vh + 20; fieldLabel.classList.toggle("hide", !show); if (show) fieldLabel.style.transform = `translate(${css(x)}px,${css(y)}px) translate(-50%,-100%)`; }
  meLabel.classList.toggle("hide", P.map === "title" || !!bathAt); // 목욕 중에는 이름표를 숨긴다
  if (P.map !== "title") { const h = S.hat && itemOf(S.hat), up = h && h.sprite ? -HATS[h.sprite].y : 0; meLabel.style.transform = `translate(${css(Math.round(px) + 8 - cam.x)}px,${css(Math.round(py) - 8 - Math.max(0, up) - jumpH() - (flying ? 13 : 0) - cam.y)}px) translate(-50%,-100%)`; }
  backBtn.classList.toggle("hide", !(nav && nav.back));
  const t = !busy && P.map !== "title" && target(), hint = $("#hint");
  for (const { q, e } of peopleLabels) { // 집 안 사람들 이름표 (퀴즈 주민은 ? 말풍선 위에)
    const show = q.room === P.map && !(isNight() && !FAMILY.includes(q) && !q.hog) && !(t && t.p === q) && !(q.room === "town" && busy) && !q.hiding && !q.gone; e.classList.toggle("hide", !show);
    if (show) e.style.transform = `translate(${css((q.folk ? q.px : q.x) * T + 8 + (q.id === "Jack" && q.dir === 1 ? 16 : 0) - cam.x)}px,${css((q.folk ? q.py : q.y) * T - (q.sub ? 21 : q.icon ? 2 : 8) - (q.look && q.look.hat ? 4 : 0) - cam.y)}px) translate(-50%,-100%)`;
  }
  const tg = tagLive();
  for (const [id, f] of Object.entries(friends)) {
    const show = f.m === P.map && P.map !== "title", at = `translate(${css(Math.round(f.rx * T) + 8 - cam.x)}px,${css(Math.round(f.ry * T) - 8 - f.jh - cam.y)}px)`;
    f.el.classList.toggle("hide", !show); f.el.classList.toggle("it", !!tg && tg.it === id); if (show) f.el.style.transform = at + " translate(-50%,-100%)";
    const sb = show && f.sayT > tNow; f.bub.classList.toggle("hide", !sb); if (sb) f.bub.style.transform = at + " translate(-50%,calc(-100% - 1.6rem))";
  }
  meLabel.classList.toggle("it", !!tg && tg.it === myPid);
  { const sb = P.map !== "title" && myChat.t > tNow; meBub.classList.toggle("hide", !sb); if (sb) meBub.style.transform = meLabel.style.transform.replace("translate(-50%,-100%)", "translate(-50%,calc(-100% - 1.5rem))"); }
  hint.classList.toggle("hide", !t);
  if (t) { const s = `<b></b> · <span></span>`; if (hint.dataset.k !== t.name + t.act) { hint.innerHTML = s; hint.children[0].textContent = t.name; hint.children[1].textContent = `${ui("[Space] ", "")}${t.act}`; hint.dataset.k = t.name + t.act; }
    hint.style.left = css(Math.max(50, Math.min(vw - 50, t.x * T + 8 - cam.x))) + "px"; hint.style.top = css((t.hy ?? t.y) * T - (t.h ? 10 : 26) - cam.y) + "px"; }
}
function hogPortal(x, y) { // 마을 맨 위 마법 문: 돌기둥 두 개와 반짝이는 빛의 막
  const R = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(a, b, w, h); }, open = S.lv >= HOG_LV || OP();
  for (const a of [x - 2, x + 26]) { R(a, y, 8, 30, "#4a4860"); R(a + 1, y, 6, 29, "#8a88a0"); R(a + 1, y + 8, 6, 1, "#74728a"); R(a + 1, y + 18, 6, 1, "#74728a"); R(a, y + 28, 8, 3, "#3a3848"); }
  R(x + 6, y, 20, 4, "#4a4860"); R(x + 6, y + 1, 20, 2, "#8a88a0");
  for (let i = 0; i < 24; i++) { const k = (Math.sin(tNow * 3 + i * .7) + 1) / 2; cx.globalAlpha = open ? .35 + k * .35 : .25; R(x + 6 + (i % 4) * 5, y + 4 + Math.floor(i / 4) * 4, 5, 4, open ? (i % 3 ? "#9a7aff" : "#ffd84a") : "#6a6880"); }
  cx.globalAlpha = 1; for (let i = 0; i < 4; i++) { const a = tNow * 2 + i * 1.6; R(Math.round(x + 16 + Math.cos(a) * 9), Math.round(y + 16 + Math.sin(a * 1.3) * 9), 1, 1, "#fff"); }
  cx.drawImage(iconSprite(open ? "🏰" : "🔒", 12), x + 10, y + 10);
}
function bigTree(x, y) { // 위 광장의 커다란 크리스마스 트리 (2×2칸, 위로 높이 솟는다)
  const R = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(x + a, y + b, w, h); }, f = Math.floor(tNow * 2.5);
  R(-2, 38, 44, 3, "#00000022"); R(16, 28, 8, 11, "#7a4a2a"); R(17, 28, 3, 11, "#9a6238");
  const layers = [[-44, 9, 12], [-33, 14, 14], [-20, 19, 16], [-6, 24, 17], [9, 28, 20]]; // [윗변 y, 반폭, 높이]
  for (const [ty, hw, h] of layers) for (let i = 0; i < h; i++) { const w = Math.round(4 + (hw * 2 - 4) * (i / (h - 1))); R(20 - w / 2, ty + i, w, 1, i % 3 === 0 ? "#2f7a45" : "#3a8f52"); }
  for (const [ty, hw, h] of layers) { const w = hw * 2; R(20 - w / 2, ty + h - 1, w, 1, "#f4f8ff"); R(20 - w / 2 + 2, ty + h - 2, 4, 1, "#f4f8ff"); R(20 + w / 2 - 6, ty + h - 2, 4, 1, "#f4f8ff"); } // 눈
  const bulbs = [[18, -36, 0], [23, -30, 1], [13, -24, 2], [26, -18, 0], [10, -12, 1], [21, -14, 2], [30, -6, 1], [15, -2, 0], [25, 3, 2], [6, 6, 2], [34, 9, 0], [19, 11, 1], [11, 17, 0], [28, 19, 2], [1, 24, 1], [38, 25, 2], [20, 24, 0]], C = ["#ff5a5a", "#ffd84a", "#5ab4ff"];
  for (const [a, b, k] of bulbs) { const on = (k + f) % 3 !== 0; R(a, b, 2, 2, on ? C[k] : "#1f5a35"); if (on) R(a, b, 1, 1, "#fff"); }
  R(12, -27, 16, 1, "#e0483e"); R(7, -9, 26, 1, "#ffd84a"); R(3, 7, 34, 1, "#e0483e"); R(-2, 22, 44, 1, "#ffd84a"); // 리본 줄
  const s = f % 2; R(17, -53, 6, 8, "#ffd84a"); R(14, -50, 12, 3, "#ffd84a"); R(19, -56, 2, 3, s ? "#fff8c0" : "#ffd84a"); R(12, -49, 2, 1, "#ffd84a"); R(26, -49, 2, 1, "#ffd84a"); R(18, -51, 2, 2, s ? "#fff" : "#ffe88a"); // 꼭대기 별
  const cards = Net.room ? Net.cards : [], CC = ["#e0483e", "#3fae5a", "#5ab4ff", "#f0b830"]; // 같은 방 사람들이 단 카드
  [[9, -20], [27, -14], [5, -2], [33, 2], [14, 12], [26, 14], [2, 17], [36, 18]].slice(0, Math.min(8, cards.length)).forEach(([a, b], i) => { const c = cards[cards.length - 1 - i], sw = Math.round(Math.sin(tNow * 2 + i) * .6); R(a + 2 + sw, b - 2, 1, 2, "#8a6a4a"); R(a + sw, b, 5, 4, "#fff8ec"); R(a + sw, b, 5, 1, CC[c.d] || CC[0]); R(a + 2 + sw, b + 2, 1, 1, CC[c.d] || CC[0]); });
  for (const [a, w, h, c, r] of [[-2, 11, 8, "#e0483e", "#ffd84a"], [30, 12, 9, "#3a8ee0", "#fff"], [9, 8, 6, "#b48cf0", "#fff"], [24, 7, 6, "#3fae5a", "#e0483e"]]) { R(a, 39 - h, w, h, c); R(a + Math.floor(w / 2), 39 - h, 1, h, r); R(a, 39 - h + 1, w, 1, r); } // 선물 상자
}
function fountain(x, y) { // 겨울이라 꽁꽁 언 분수
  const R = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(x + a, y + b, w, h); }, f = Math.floor(tNow * 2) % 4;
  R(2, 24, 36, 3, "#6d7688"); R(0, 26, 40, 14, "#6d7688"); R(1, 25, 38, 14, "#c3cbd8"); R(3, 27, 34, 8, "#bfe6f6"); R(1, 37, 38, 3, "#98a2b4");
  R(5, 28, 8, 1, "#fff"); R(24, 31, 9, 1, "#fff"); R(1, 24, 38, 2, "#f4f8ff"); R(4, 23, 10, 1, "#f4f8ff"); R(26, 23, 9, 1, "#f4f8ff");
  R(17, 8, 6, 22, "#6d7688"); R(18, 8, 4, 22, "#dfe5ee"); R(11, 12, 18, 5, "#6d7688"); R(12, 12, 16, 3, "#dfe5ee"); R(11, 10, 18, 3, "#f4f8ff"); R(17, 6, 6, 3, "#f4f8ff");
  for (const [a, h] of [[12, 5], [15, 3], [24, 4], [27, 6]]) R(a, 17, 1, h, "#d8f3ff"); // 고드름
  R(13 + f * 4, 13, 1, 1, "#fff");
}
for (let i = 0; i < 70; i++) flies.push({ x: ri(0, 2000), y: ri(0, 2000), p: i * 1.7, v: 10 + Math.random() * 16, s: Math.random() < .3 ? 2 : 1, a: .55 + Math.random() * .45 }); // 내리는 눈송이

// ───────── 움직임 ─────────
const BOX = [.22, .35, .78, .95]; // 발밑의 부딪히는 범위
const roomy = (x, y) => [[0, 1], [2, 1], [0, 3], [2, 3]].every(([i, j]) => !blocked(Math.floor(x + BOX[i]), Math.floor(y + BOX[j])));
function update(dt) {
  if (P.map === "title") return;
  let vx = stick.x, vy = stick.y;
  if (!vx && !vy) {
    const k = held.length ? held : tap >= 0 ? [tap] : []; for (const d of k) { vx += DX[d]; vy += DY[d]; }
    const l = Math.hypot(vx, vy); if (l) { vx /= l; vy /= l; }
  }
  tap = -1; P.moving = false;
  if (busy || (!vx && !vy) || tagFrozen()) return;
  // 바라보는 방향: 대각선으로 갈 때는 지금 방향을 되도록 유지한다
  const ax = Math.abs(vx), ay = Math.abs(vy), side = P.dir % 2 === 1;
  P.dir = ax > ay * (side ? .8 : 1.25) ? (vx < 0 ? 1 : 3) : (vy < 0 ? 2 : 0);
  const tg = tagLive(), len = dt * (tg ? (tg.it === myPid ? 6.4 : 6) : (S.shoes ? 8 : 5) * (boostUntil > tNow ? 1.4 : 1) * (flying ? broomSpeed() : 1)), n = Math.ceil(len / .08), ox = P.px, oy = P.py; let hitUp = false;
  for (let i = 0; i < n; i++) { // 조금씩 움직여 벽에 딱 붙고, 막힌 쪽만 멈춰 미끄러진다
    const x = P.px + vx * len / n, y = P.py + vy * len / n;
    if (roomy(x, P.py)) P.px = x;
    if (roomy(P.px, y)) P.py = y; else if (vy < -.5) hitUp = true;
  }
  const moved = Math.hypot(P.px - ox, P.py - oy); P.moving = moved > .001; P.walk += moved;
  // 펫은 줄에 매인 것처럼 따라온다
  const gx = P.px - pet.px, gy = P.py - pet.py, g = Math.hypot(gx, gy), gap = .95;
  if (g > gap) { pet.px += gx * (1 - gap / g); pet.py += gy * (1 - gap / g); if (Math.abs(gx) > .15) pet.flip = gx > 0; }
  const tx = Math.floor(P.px + .5), ty = Math.floor(P.py + .65);
  if (tx !== P.x || ty !== P.y) { P.x = tx; P.y = ty; if (onStep()) return; }
  if (hitUp) { const t = lookAt(P.x, P.y - 1); if (t && t.h && Math.abs(P.px - t.x) < .4) run(() => enter(t.h)); else if (t && t.hog) run(hogEnter); else if (t && t.go) { Sound.fx("door"); run(() => fade(() => warp(t.go, ...ROOMS[t.go].enter))); } }
}
function onStep() {
  const r = room();
  if (P.map === "hogpath" && P.y <= 3) { Sound.fx("door"); run(() => fade(() => warp("hogwarts", 7, 10, 2))); return true; } // 성문
  if (r && P.map.startsWith("hog") && P.x === r.door[0] && P.y === r.door[1]) { Sound.fx("door"); run(() => fade(() => P.map === "hogwarts" ? warp("hogpath", 5, 4, 0) : P.map === "hogclass" ? warp("hogwarts", 1, 3, 0) : P.map === "hogalley" ? warp("hogwarts", 13, 3, 0) : warp("town", HOG_DOOR[0], 4, 0))); return true; }
  if (r && P.x === r.door[0] && P.y === r.door[1]) { const h = HOUSES.find(h => h.id === r.id); Sound.fx("door"); run(() => fade(() => warp("town", h.door[0], h.door[1] + 1, 0))); return true; }
  if (P.map === "town") {
    const i = sparks.findIndex(s => s.x === P.x && s.y === P.y);
    if (i >= 0) { sparks.splice(i, 1); const v = pick([10, 10, 20, 30, 50]); S.coin += v; Sound.fx("coin"); toast(`반짝! 길에서 ${won(v)}을 주웠다!`); hud(); save(); setTimeout(addSpark, 40000); }
  }
}
let last = 0;
function frame(ms) { const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; tNow += dt; update(dt); folkMove(dt); gardenTick(); netTick(dt); playTick(dt); Sound.play(bgm()); draw(); requestAnimationFrame(frame); }
// 지금 있는 곳에 맞는 배경음악 (연못가나 낚시 중에는 뱃노래)
function bgm() {
  if (byeOn) return "home";
  if (P.map === "title") return "title";
  if (!$("#fish").classList.contains("hide")) return "pond";
  if (inRoom()) return P.map === "cousin" ? "home" : P.map === "books" ? "library" : P.map === "hogpath" ? "observatory" : P.map === "hogwarts" ? "hall" : P.map === "hogclass" ? "library" : P.map === "hogalley" ? "toy" : P.map;
  return P.x >= 31 && P.y >= 17 && P.y <= 26 ? "pond" : "town";
}

// ───────── 창(UI) ─────────
let nav = null, navStack = [], advance = null;
// 뒤로가기 버튼: 취소할 수 있는 창(메뉴, 가게, 선택지, 시작 화면)이면 언제나 보인다
const backBtn = document.createElement("button");
Object.assign(backBtn, { className: "back hide", textContent: "◀ 뒤로", tabIndex: -1 });
backBtn.onmousedown = e => e.preventDefault();
backBtn.onclick = e => { e.stopPropagation(); if (nav && nav.cancel) nav.cancel(); };
function setNav(btns, cols, cancel, i = 0) {
  nav = { btns, cols, cancel, i };
  const host = cancel && btns[0] && btns[0].closest("#panel, #fish, #dlg, #title .box");
  if (host) { (host.id === "panel" || host.id === "fish" ? host.querySelector("h2") : host).prepend(backBtn); nav.back = true; }
  btns.forEach((b, k) => { b.tabIndex = -1; b.onmousedown = e => e.preventDefault(); b.onmouseenter = () => { if (nav && nav.btns === btns) focus(k); }; });
  if (btns.length) { while (nav.i < btns.length - 1 && btns[nav.i].disabled) nav.i++; focus(nav.i); }
}
function focus(i) { nav.i = i; nav.btns.forEach((b, k) => b.classList.toggle("on", k === i)); if (nav.btns[i]) nav.btns[i].scrollIntoView({ block: "nearest" }); if (nav.onfocus) nav.onfocus(i); }
function navKey(d) {
  const n = nav.btns.length; if (!n) return;
  let i = nav.i, st = [nav.cols, -1, -nav.cols, 1][d];
  do { i += st; } while (i >= 0 && i < n && nav.btns[i].disabled);
  if (i < 0 || i >= n) return;
  Sound.fx("move"); focus(i);
}
const hud = () => {
  $("#h-lv").textContent = `Lv.${S.lv} ${TITLES[Math.min(S.lv, TITLES.length) - 1]}`;
  $("#exp i").style.width = S.exp / need() * 100 + "%"; $("#h-coin").textContent = "💰 " + won(S.coin);
  $("#h-combo").textContent = S.combo > 1 ? `🔥 ${S.combo}연속` : "";
};
const need = () => 3 + S.lv * 2;
let toastT; function toast(s) { const e = $("#toast"); e.textContent = s; e.classList.remove("hide"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.add("hide"), 2000); }
async function fade(fn) { $("#fade").style.opacity = 1; await wait(270); fn(); await wait(60); $("#fade").style.opacity = 0; await wait(200); }
async function run(fn) {
  if (busy) return; busy = true; document.body.classList.add("busy"); held.length = 0; tap = -1; P.moving = false; dropStick();
  try { await fn(); } catch (e) { console.error(e); } finally { $("#dlg").classList.add("hide"); $("#quiz").classList.add("hide"); $("#panel").classList.add("hide"); $("#fish").classList.add("hide"); nav = null; advance = null; held.length = 0; busy = false; document.body.classList.remove("busy"); hud(); save(); }
}

function typeText(el, text) { // 한 글자씩 나오는 대사
  return new Promise(res => {
    const ch = [...text]; let i = 0, end = false;
    const fin = () => { if (end) return; end = true; clearInterval(iv); el.textContent = text; advance = null; res(); };
    const iv = setInterval(() => { i++; el.textContent = ch.slice(0, i).join(""); if (i % 3 === 0) Sound.fx("blip"); if (i >= ch.length) fin(); }, 28);
    el.textContent = ""; advance = fin;
  });
}
async function say(who, ...pages) {
  const d = $("#dlg"); d.classList.remove("hide"); nav = null;
  d.querySelector(".who").textContent = who; d.querySelector(".who").classList.toggle("hide", !who); d.querySelector(".opts").replaceChildren();
  for (const p of pages) {
    d.querySelector(".next").classList.add("hide"); await typeText(d.querySelector(".txt"), p); d.querySelector(".next").classList.remove("hide");
    await new Promise(r => advance = () => { advance = null; Sound.fx("ok"); r(); });
  }
  d.classList.add("hide");
}
async function ask(who, text, opts, cancel = opts.length - 1) {
  const d = $("#dlg"), box = d.querySelector(".opts"); d.classList.remove("hide"); nav = null;
  d.querySelector(".who").textContent = who; d.querySelector(".who").classList.toggle("hide", !who); d.querySelector(".next").classList.add("hide"); box.replaceChildren();
  await typeText(d.querySelector(".txt"), text);
  const r = await choose(box, opts, opts.length, cancel); d.classList.add("hide"); box.replaceChildren(); return r;
}
function choose(box, opts, cols, cancel) {
  return new Promise(res => {
    const done = i => { nav = null; Sound.fx(i === cancel ? "back" : "ok"); res(i); };
    const btns = opts.map((o, i) => { const b = document.createElement("button"); b.className = "arrow"; if (typeof o === "string") b.textContent = o; else b.append(...o); b.onclick = () => done(i); return b; });
    box.replaceChildren(...btns); setNav(btns, cols, cancel === null ? null : () => done(cancel));
  });
}

// 안드로이드 앱의 뒤로가기 버튼. 첫 화면에서는 false를 돌려주어 앱을 닫는다
window.appBack = () => {
  if (advance) advance(); else if (nav && nav.cancel) nav.cancel(); else if (P.map === "title") return false; else if (!nav) act(openMenu);
  return true;
};

// 이름 입력 칸. 취소하면 null을 돌려준다
function askName(box, cur, cancel, xButton = true) {
  return new Promise(res => {
    const t = document.createElement("input"), ok = document.createElement("button"), btns = [ok];
    Object.assign(t, { type: "text", maxLength: 8, value: cur || "", placeholder: CONFIG.name, autocomplete: "off", spellcheck: false, enterKeyHint: "done" });
    const done = v => { nav = null; t.blur(); Sound.fx("ok"); res(v); };
    ok.textContent = "좋아요!"; ok.onclick = () => done([...t.value.replace(/\s+/g, " ").trim()].slice(0, 8).join("") || cur || CONFIG.name);
    if (cancel && xButton) { const x = document.createElement("button"); x.textContent = "그만두기"; x.onclick = () => done(null); btns.push(x); }
    t.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); ok.click(); } });
    box.replaceChildren(t, ...btns); setNav(btns, 2, cancel ? () => done(null) : null); t.focus();
  });
}

const KEYDIR = { ArrowDown: 0, KeyS: 0, ArrowLeft: 1, KeyA: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3 };
addEventListener("keydown", e => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return; // 이름·편지를 쓰는 중
  Sound.init(); if (touch) setTouch(false);
  const d = KEYDIR[e.code], okKey = e.code === "Space" || e.code === "Enter" || e.code === "NumpadEnter" || e.code === "KeyZ", esc = e.code === "Escape" || e.code === "KeyX" || e.code === "Backspace";
  if (d !== undefined || okKey || esc) e.preventDefault();
  if (d !== undefined) { if (nav) navKey(d); else if (!busy && P.map !== "title" && !held.includes(d)) { held.push(d); tap = d; } return; }
  if (e.repeat) return;
  if (nav && nav.tab && (e.code === "Tab" || e.code === "KeyQ")) { e.preventDefault(); return nav.tab(); } // 가방 탭 바꾸기
  if (okKey) { if (advance) advance(); else if (nav && nav.btns[nav.i]) nav.btns[nav.i].click(); else if (!nav) act(interact); }
  else if (esc) { if (advance) advance(); else if (nav && nav.cancel) nav.cancel(); else if (!nav) act(openMenu); }
  else if ((e.code === "KeyC" || e.code === "KeyJ") && !nav && !advance) jump();
  else if (e.code === "KeyE" && Net.room) act(() => run(chatPanel));
  else if (e.code === "KeyR" && curQ) Sound.speak(curQ, curEn);
  else if (e.code === "KeyV" && !nav && !advance && S.spells.includes(SPELL.id)) act(castLevi);
  else if (e.code === "KeyB" && !nav && !advance && hasBroom()) act(toggleBroom);
  else if (e.code === "KeyM") { S.music = !S.music; Sound.set({ music: S.music }); toast(S.music ? "🎵 음악 켜기" : "🔇 음악 끄기"); }
  else if (nav && /^(Digit|Numpad)[1-9]$/.test(e.code)) { const b = nav.btns[+e.code.slice(-1) - 1]; if (b && !b.disabled && nav.num) b.click(); }
});
addEventListener("keyup", e => { const i = held.indexOf(KEYDIR[e.code]); if (i >= 0) held.splice(i, 1); });
addEventListener("blur", () => { held.length = 0; dropStick(); });
for (const ev of ["pointerdown", "pointerup", "click"]) addEventListener(ev, e => { Sound.init(); if (e.pointerType === "touch" && !touch) setTouch(true); }, true);
addEventListener("contextmenu", e => { if (touch && e.target.tagName !== "INPUT") e.preventDefault(); });
// 동그란 조이스틱: 원 안을 누른 채 밀면 그 방향으로 걷는다. 많이 밀수록 빨라진다
let dropStick = () => { };
(() => {
  const el = $("#stick"), knob = el.querySelector("i"); let id = null;
  dropStick = () => { id = null; stick.x = stick.y = 0; knob.style.transform = ""; el.classList.remove("on"); };
  const read = e => {
    const r = el.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left) / R - 1, y = (e.clientY - r.top) / R - 1;
    const m = Math.hypot(x, y) || 1, k = Math.min(1, m); x /= m; y /= m;
    knob.style.transform = `translate(${x * k * R * .62}px,${y * k * R * .62}px)`;
    const v = k < .18 ? 0 : .5 + .5 * Math.min(1, (k - .18) / .45); stick.x = x * v; stick.y = y * v;
  };
  el.addEventListener("pointerdown", e => { e.preventDefault(); if (id !== null || busy) return; id = e.pointerId; try { el.setPointerCapture(id); } catch (x) { } el.classList.add("on"); read(e); });
  el.addEventListener("pointermove", e => { if (e.pointerId === id) read(e); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(ev, e => { if (e.pointerId === id) dropStick(); });
  $("#b-talk").addEventListener("click", () => act(interact));
  $("#b-jump").addEventListener("pointerdown", e => { e.preventDefault(); jump(); });
  $("#b-emote").addEventListener("click", () => act(() => run(chatPanel)));
  $("#b-menu").addEventListener("click", () => act(openMenu));
})();
$("#dlg").addEventListener("click", e => { if (advance && e.target.tagName !== "BUTTON") advance(); });
$("#keys").addEventListener("click", () => act(openMenu));
// 가로 화면: 전체 화면에서는 화면 방향을 가로로 고정할 수 있다 (안드로이드 크롬)
if (document.fullscreenEnabled && screen.orientation && screen.orientation.lock) {
  $("#b-rot").classList.remove("hide");
  $("#b-rot").onclick = async () => { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); await screen.orientation.lock("landscape"); } catch (e) { } };
}
cv.addEventListener("pointerdown", () => { if (advance) advance(); });

// ───────── 마을 이웃 ─────────
const hearts = [];
const doves = [[20, 13], [23, 13], [19, 18], [24, 18], [23, 19]].map(([x, y], k) => ({ x: x + .4, y: y + .3, hx: x + .4, hy: y + .3, k, fly: 0, gone: false, back: 0 }));
let flapT = 0;
// 어슬렁거리는 동물이 갈 곳: 가로로 갔다가 세로로 갈 때 막힌 칸이 없는 곳
function pickSpot(f) {
  const [x0, y0, x1, y1] = f.box, sx = Math.round(f.px), sy = Math.round(f.py);
  for (let n = 0; n < 20; n++) {
    const tx = ri(x0, x1), ty = ri(y0, y1); let ok = true;
    for (let x = sx; x !== tx; x += Math.sign(tx - sx)) if (town.solid[at(x + Math.sign(tx - sx), sy)]) ok = false;
    for (let y = sy; y !== ty; y += Math.sign(ty - sy)) if (town.solid[at(tx, y + Math.sign(ty - sy))]) ok = false;
    if (ok && (tx !== sx || ty !== sy)) return [tx, ty];
  }
  return null;
}
function folkMove(dt) {
  if (P.map !== "town" && P.map !== "title") return;
  if (busy && P.map !== "title") { FOLK.forEach(f => f.moving = false); return; }
  const me = P.map === "town";
  for (const f of FOLK) {
    f.moving = false;
    if (f.room !== "town") continue;
    if (f.id === "kid") { kidTick(f); continue; }
    if (f.id === "mail" && postmanMove(f, dt)) continue;
    if (!f.route && !f.box) continue;
    if (me && Math.hypot(P.px - f.px, P.py - f.py) < 1.4) { // 가까이 가면 멈춰서 바라본다
      if (!f.icon) f.dir = Math.abs(P.px - f.px) > Math.abs(P.py - f.py) ? (P.px < f.px ? 1 : 3) : (P.py < f.py ? 2 : 0);
      else f.flip = P.px > f.px;
      continue;
    }
    if (f.wait > tNow || f.nap > tNow) continue;
    if (f.box && !f.goal) { f.goal = pickSpot(f); if (!f.goal) { f.wait = tNow + 1; continue; } }
    const g = f.route ? f.route[f.ti] : f.goal, dx = g[0] - f.px, dy = g[1] - f.py, st = f.speed * dt;
    if (Math.abs(dx) + Math.abs(dy) < .001) {
      if (f.route) { if (f.ti + f.leg < 0 || f.ti + f.leg >= f.route.length) { f.leg *= -1; f.wait = tNow + 1.5 + Math.random() * 2; } f.ti += f.leg; }
      else { f.goal = null; f.wait = tNow + 1 + Math.random() * 3; if (f.id === "cat" && Math.random() < .4) f.nap = tNow + 8 + Math.random() * 8; }
      continue;
    }
    if (Math.abs(dx) > .001) { f.px += Math.sign(dx) * Math.min(st, Math.abs(dx)); f.dir = dx < 0 ? 1 : 3; f.flip = dx > 0; }
    else { f.py += Math.sign(dy) * Math.min(st, Math.abs(dy)); f.dir = dy < 0 ? 2 : 0; }
    f.walk += st; f.moving = true; f.x = Math.round(f.px); f.y = Math.round(f.py);
  }
  const dog = FOLK.find(f => f.id === "dog");
  for (const d of doves) { // 비둘기: 가까이 가면 푸드덕 날아갔다가 한참 뒤에 돌아온다
    if (d.gone) { if (tNow > d.back && Math.hypot(P.px - d.hx, P.py - d.hy) > 5) Object.assign(d, { gone: false, fly: 0, x: d.hx, y: d.hy }); continue; }
    if (!d.fly) {
      const near = (me && Math.hypot(P.px + .5 - d.x, P.py + .6 - d.y) < 1.8) || Math.hypot(dog.px + .5 - d.x, dog.py + .5 - d.y) < 1;
      if (near) { d.fly = tNow; d.vx = d.x > P.px + .5 ? 1 : -1; if (me && tNow > flapT) { Sound.fx("flap"); flapT = tNow + .6; } }
    } else { d.x += d.vx * dt * 5; d.y -= dt * 4.5; if (tNow - d.fly > 2) { d.gone = true; d.back = tNow + 12; } }
  }
}
function drawAnimal(q, x, y, shadow) {
  const hop = q.moving ? Math.round(Math.abs(Math.sin(q.walk * Math.PI)) * 2) : 0;
  shadow(x, y, 11); cx.save(); cx.translate(x + 8, y - hop - 3); if (q.flip) cx.scale(-1, 1); cx.drawImage(iconSprite(q.icon, 17), -8, 0); cx.restore();
  if (q.nap > tNow) cx.drawImage(B_REST, x + 6, y - 20 - Math.floor(tNow * 2) % 2);
}
function drawDove(d, shadow) {
  const x = Math.round(d.x * T), y = Math.round(d.y * T), img = iconSprite("🕊️", 11);
  cx.save();
  if (!d.fly) { shadow(x - 5, y - 6, 7); cx.translate(x + 2, y + (Math.floor(tNow * 2 + d.k * 1.3) % 5 === 0 ? 1 : 0)); if (d.k % 2) cx.scale(-1, 1); }
  else { cx.translate(x + 2, y - Math.floor(tNow * 12) % 2); if (d.vx > 0) cx.scale(-1, 1); }
  cx.drawImage(img, -6, -6); cx.restore();
}
// 이웃 옆에 놓인 물건: 화가 언니의 이젤, 붕어빵 수레
function stand(p) {
  const R = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(p.x + a, p.y + b, w, h); }, o = "#3a2430";
  if (p.stand === "easel") {
    R(4, 13, 10, 3, "#00000030");
    R(3, -4, 2, 18, "#7a4a34"); R(11, -4, 2, 18, "#7a4a34"); R(7, -6, 2, 14, "#5e3826");
    R(0, -14, 16, 13, o); R(1, -13, 14, 11, "#fffaf0");
    R(1, -6, 14, 4, "#8ed36b"); R(1, -13, 14, 3, "#cdeefc"); R(3, -12, 3, 3, "#ffd84a"); R(8, -9, 5, 4, "#57b5e8"); R(10, -11, 1, 2, "#d8f3ff"); R(5, -5, 2, 2, "#ff7f9f"); R(12, -4, 2, 2, "#ffd84a");
    R(-1, -1, 18, 2, "#7a4a34");
    R(13, 10, 5, 3, o); R(14, 10, 3, 2, "#f2d6a8"); R(14, 10, 1, 1, "#e0483e"); R(16, 10, 1, 1, "#3f7fe0"); R(15, 11, 1, 1, "#ffd84a");
  } else if (p.stand === "mat") { // 소풍 돗자리 (5×2칸, 밟고 지나갈 수 있어요)
    R(0, 0, 80, 30, o); for (let y = 1; y < 29; y += 4) for (let x = 1; x < 79; x += 4) R(x, y, 4, 4, ((x + y - 2) / 4) % 2 ? "#e0483e" : "#fff6f0");
    for (const [e, x, y] of [["🍠", 52, 4], ["🍙", 64, 10], ["🍊", 44, 14], ["☕", 60, 2]]) cx.drawImage(iconSprite(e, 12), p.x + x, p.y + y);
  } else if (p.stand === "basket") {
    R(2, 13, 14, 3, "#00000030"); R(3, 0, 12, 1, o); R(2, 1, 1, 6, o); R(15, 1, 1, 6, o);
    R(1, 6, 16, 9, o); R(2, 7, 14, 7, "#c8904a"); for (let x = 3; x < 16; x += 3) R(x, 7, 1, 7, "#a8703a"); R(2, 9, 14, 1, "#a8703a"); R(4, 4, 4, 3, "#e0483e"); R(10, 4, 3, 3, "#ffd84a");
  } else if (p.stand === "rack") { // 할머니의 옷걸이
    R(1, 13, 14, 3, "#00000030"); R(1, -14, 14, 2, o); R(1, -14, 2, 28, o); R(13, -14, 2, 28, o); R(0, 12, 16, 2, o);
    for (const [x, c] of [[3, "#d8303a"], [7, "#3f9a55"], [11, "#ffd84a"]]) { R(x + 1, -12, 1, 2, o); R(x - 1, -10, 5, 12, o); R(x, -9, 3, 10, c); R(x, -9, 3, 1, shade(c, .3)); }
  } else if (p.stand === "omok") { // 오목 할아버지의 오목판
    R(0, 12, 16, 4, "#00000030"); R(2, 3, 2, 10, o); R(12, 3, 2, 10, o); R(-2, -4, 20, 9, o); R(-1, -3, 18, 7, "#e0b070");
    for (let i = 0; i < 5; i++) { R(1 + i * 4, -3, 1, 7, "#8a5c38"); R(-1, -2 + i * 1.5, 18, 1, "#8a5c38"); }
    R(4, -2, 3, 2, "#2a2a2a"); R(9, 0, 3, 2, "#fff"); R(12, -2, 3, 2, "#2a2a2a"); R(6, 1, 3, 2, "#fff");
  } else if (p.stand === "notice") { // 마을 게시판
    R(1, 13, 14, 3, "#00000030"); R(2, -2, 2, 16, "#7a4a34"); R(12, -2, 2, 16, "#7a4a34");
    R(-2, -16, 20, 15, o); R(-1, -15, 18, 13, "#c8905a"); R(0, -14, 16, 11, "#f4e8c8"); R(-3, -18, 22, 3, "#8a3a30");
    R(2, -12, 5, 1, "#e0483e"); R(2, -10, 8, 1, "#8a7a6a"); R(2, -8, 7, 1, "#8a7a6a"); R(2, -6, 9, 1, "#8a7a6a"); cx.drawImage(iconSprite("🏆", 7), p.x + 9, p.y - 14);
  } else if (p.stand === "board") { // 큰아빠의 보드게임 탁자
    R(0, 12, 16, 4, "#00000030"); R(2, 3, 2, 10, o); R(12, 3, 2, 10, o); R(-2, -3, 20, 7, o); R(-1, -2, 18, 5, "#b4713f");
    R(0, -5, 16, 4, o); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) R(1 + i * 4 - (j ? 0 : 0), -4 + j * 1, 3, 1, (i + j) % 2 ? "#fff" : "#3a2430");
    cx.drawImage(iconSprite("🎲", 8), p.x + 5, p.y - 12); R(2, -7, 2, 3, "#e0483e"); R(12, -7, 2, 3, "#3f7fe0");
  } else {
    R(-1, 13, 18, 3, "#00000030");
    R(-1, -18, 2, 18, "#6d7688"); R(15, -18, 2, 18, "#6d7688");
    for (let i = 0; i < 5; i++) R(-3 + i * 4, -22, 4, 5, i % 2 ? "#fff" : "#e0483e"); R(-3, -17, 20, 1, o);
    R(-2, -2, 20, 13, o); R(-1, -1, 18, 11, "#c84a3a"); R(-1, -1, 18, 3, "#9aa3b4"); R(0, 0, 16, 1, "#c3cbd8");
    R(2, 4, 12, 5, "#f4e4c4"); R(3, 5, 2, 3, "#e0483e"); R(6, 5, 4, 3, "#e0483e"); R(11, 5, 2, 3, "#e0483e");
    R(1, 10, 4, 4, o); R(11, 10, 4, 4, o); R(2, 11, 2, 2, "#9aa3b4"); R(12, 11, 2, 2, "#9aa3b4");
    const f = iconSprite("🌟🐟", 9); cx.drawImage(f, p.x, p.y - 9); cx.drawImage(f, p.x + 7, p.y - 9);
    cx.fillStyle = "#ffffffa0"; for (let i = 0; i < 2; i++) { const k = (tNow * 1.5 + i * .5) % 1; cx.fillRect(p.x + 4 + i * 7 + Math.round(Math.sin(k * 6 + i) * 1.5), p.y - 10 - Math.round(k * 10), 2, 2); }
  }
}
function folkAct(q) {
  return { mail: S.mail === new Date().toDateString() ? "인사하기" : "편지 받기", jog: "이야기하기", painter: "색깔 놀이", bungeo: "붕어빵 사기", kid: q.hiding ? "찾았다!" : "숨바꼭질", dog: "쓰다듬기", cat: "쓰다듬기",
    toby: "공 던지기", kang: "안기기", gu: "인사하기", bak: "인사하기", kim: S.gran === new Date().toDateString() ? "옷 갈아입기" : "인사하기", uncle: "보드게임", aunt: "인사하기", omok: "오목 두기",
    maxkid: "가위바위보", ruby: "이야기하기", lily: "노래 듣기", mia: "그림 보기" }[q.id] || "이야기하기";
}
function petAnimal(o) {
  if (busy) return;
  if (o.id === "toby") return run(tobyPlay);
  if (o.nap > tNow) { hearts.push({ x: o.px, y: o.py, t: tNow, c: "💤", k: 0 }); return toast("쿨쿨… 나비가 낮잠을 자요. 살금살금~"); }
  o.wait = tNow + 2.5;
  for (let i = 0; i < 3; i++) hearts.push({ x: o.px + (i - 1) * .35, y: o.py, t: tNow + i * .15, c: "❤️", k: i * 2 });
  Sound.fx(o.id === "dog" ? "bark" : "meow");
  toast(o.id === "dog" ? pick(["멍멍! 바둑이가 꼬리를 살랑살랑 흔들어요.", "바둑이가 손을 핥았어요. 간지러워!", "멍! 바둑이가 벌러덩 배를 보여 줘요."]) : pick(["야옹~ 나비가 골골골 노래해요.", "나비가 머리를 쓱쓱 비벼요. 보들보들!", "야옹! 나비가 꼬리로 인사해요."]));
}
const LETTERS = [
  { from: "할머니", text: () => `우리 ${ME.nick}, 잘 지내니?\n할머니네 밭에 당근이 쑥쑥 자랐단다. 놀러 오렴!` },
  { from: "Jack Teacher", text: () => `Dear ${ME.name},\nYou are doing a great job! See you at school. - Jack` },
  { from: "촌장님", text: () => `${ME.call}, 늘 마을을 밝게 해 줘서 고맙구나.\n허허, 다음 마을 잔치에도 꼭 오렴!` },
  { from: "별박사", text: () => "오늘 밤 하늘에서 별똥별이 떨어질지도 몰라!\n소원을 미리 생각해 두렴." },
  { from: "콩이", text: () => `${ME.call}! 숨바꼭질 하자!\n나는 분수 옆에서 기다릴게. 🐰` },
  { from: "바둑이", text: () => "멍멍! 멍멍멍! 왈!\n(같이 산책하자는 뜻인 것 같다.)" },
];
async function folk(f) {
  const day = new Date().toDateString(), F = f.name; f.dir = (P.dir + 2) % 4;
  try {
    if (f.id === "omok") return await omokGame(f);
    if (f.id === "mail") {
      if (S.mail === day) return await say(F, pick(["오늘 편지는 벌써 배달했어요!\n내일 또 올게요~", "따르릉! 비켜 주세요~ 아, 아니 자전거가 아니지. 하하!", `${ME.call}, 편지 쓰는 거 좋아해요?\n엄마 아빠께 써 보면 정말 좋아하실 거예요!`]));
      const L = pick(LETTERS); S.mail = day; Sound.fx("mail");
      await say(F, `${ME.call}! 편지 왔어요~ 📮\n${josa(L.from, "이/가")} 보낸 편지예요.`);
      await say("✉️ " + L.from, L.text());
      if (Math.random() < .6) { const v = pick([20, 30, 50]); S.coin += v; Sound.fx("coin"); hud(); await say("", `편지 봉투 안에 ${won(v)}이 들어 있었다!`); }
      else await say(F, "내일도 편지 배달 올게요. 안녕~!");
    } else if (f.id === "jog") {
      await say(F, pick([`하나 둘! 하나 둘! 할아버지는 매일 마을을 열 바퀴씩 돈단다!`, "헥헥… 아니 안 힘들어! 숨 고르는 중이야. 헥헥.", `우리 ${ME.nick}도 같이 뛸래? 운동하면 머리도 쑥쑥 똑똑해진단다!`, "어이쿠, 신발 끈이 풀렸네. 허허허.", "할아버지가 젊었을 땐 마을에서 제일 빨랐지!\n…지금도 빠르다고!", "물을 꿀꺽꿀꺽 마시면 힘이 펄펄 난단다!"]));
    } else if (f.id === "painter") {
      if (await ask(F, `${ME.call}, 안녕! 지금 분수를 그리고 있어.\n그림 그리다 궁금한 게 생겼는데, 색깔 놀이 할래?`, ["좋아요!", "다음에 할래요"]) !== 0) return await say(F, "그래! 언제든 구경 와~ 🎨");
      const MIX = [["빨강", "노랑", "주황"], ["파랑", "노랑", "초록"], ["빨강", "파랑", "보라"], ["빨강", "하양", "분홍"], ["검정", "하양", "회색"], ["파랑", "하양", "하늘색"]];
      const [a, b, c] = pick(MIX), opts = shuffle([c, ...shuffle(MIX.map(m => m[2]).filter(x => x !== c)).slice(0, 2)]);
      const i = await ask(F, `🎨 ${a} + ${b} = ?\n두 물감을 섞으면 무슨 색이 될까?`, opts, null);
      if (opts[i] === c) {
        Sound.fx("good"); let gift = "";
        if (!(f.rest > tNow)) { f.rest = tNow + 30; S.coin += 10; hud(); gift = `\n잘했어! 물감값 ${won(10)} 줄게!`; }
        await say(F, `딩동댕! ${josa(a, "이랑/랑")} ${josa(b, "을/를")} 섞으면 ${josa(c, "이/가")} 된단다!${gift}`);
      } else { Sound.fx("bad"); await say(F, `땡! 정답은 ${josa(c, "이에요/예요")}.\n${josa(a, "과/와")} ${josa(b, "을/를")} 섞으면 ${josa(c, "이/가")} 된단다!`); }
    } else if (f.id === "bungeo") {
      if (boostUntil > tNow) return await say(F, "벌써 힘이 불끈 났구나!\n신나게 달리다가 또 오렴. 허허.");
      if (await ask(F, "따끈따끈 붕어빵 하나에 100원!\n먹으면 힘이 불끈 나서 한동안 빨리 달릴 수 있단다.", ["사 먹을래요! (100원)", "다음에 할래요"]) !== 0) return await say(F, "그래, 출출하면 또 오렴!");
      if (S.coin >= 100) S.coin -= 100;
      else if (S.bun !== day) { S.bun = day; await say(F, "어이쿠, 돈이 조금 모자라는구나.\n오늘은 할아버지가 하나 그냥 줄게!"); }
      else return await say(F, "돈이 조금 모자라는구나.\n퀴즈를 풀어서 용돈을 모아 오렴!");
      hud(); Sound.fx("yum"); boostUntil = tNow + 30;
      await say("", "냠냠! 겉은 바삭, 속은 달콤한 팥!\n30초 동안 빨리 달릴 수 있어요! 💨");
    } else if (f.id === "kid") {
      if (f.hiding) {
        S.found++; S.coin += 30; Sound.fx("good"); hud();
        await say(F, `${pick(["앗, 들켰다!", "으악, 찾았다!", "히잉, 벌써 찾았어?"])} ${ME.call}, 진짜 잘 찾는다!\n찾은 상으로 ${won(30)} 줄게!`);
        await fade(() => kidBack(f));
        return;
      }
      if (await ask(F, `${ME.call}, 나랑 숨바꼭질 하자!\n내가 숨을 테니까 찾아봐! 🐰`, ["좋아요!", "다음에 할래요"]) !== 0) return await say(F, "치, 다음엔 꼭 같이 놀자!");
      const spot = hideSpot(); if (!spot) return await say(F, "어라, 숨을 곳이 없네. 다음에 하자!");
      await say(F, "눈 감고 열까지 세기!\n하나, 둘, 셋, 넷… 열! 이제 찾아봐!");
      await fade(() => { town.solid[at(...f.home)] = 0; Object.assign(f, { x: spot[0], y: spot[1], px: spot[0], py: spot[1], dir: 0, hiding: true, hideAt: tNow, hinted: false }); town.solid[at(...spot)] = 1; });
      toast("콩이가 숨었어요! 나무 뒤를 살펴보세요. 🐰");
    }
    else if (FAMILY_TALK[f.id]) await FAMILY_TALK[f.id](f);
  } finally { if (!f.route && !f.box && !f.hiding) f.dir = f.face; }
}
// 콩이가 숨을 곳: 아래 광장 분수 근처 나무 바로 뒤(위쪽) 칸
function hideSpot() {
  const ok = (x, y) => x > 1 && y > 1 && x < W - 2 && y < H - 2 && !town.solid[at(x, y)] && reach[at(x, y)];
  const c = town.trees.map(([x, y]) => [x, y - 1]).filter(([x, y]) => ok(x, y) && Math.hypot(x - 21, y - 28) < 11 && Math.hypot(x - P.x, y - P.y) > 4 && [[x - 1, y], [x + 1, y], [x, y - 1]].some(([a, b]) => ok(a, b)));
  return c.length ? pick(c) : null;
}
function kidBack(f) {
  town.solid[at(f.x, f.y)] = 0; Object.assign(f, { x: f.home[0], y: f.home[1], px: f.home[0], py: f.home[1], dir: 0, hiding: false }); town.solid[at(...f.home)] = 1;
}
function kidTick(f) {
  if (!f.hiding || busy || P.map !== "town") return;
  const t = tNow - f.hideAt;
  if (!f.hinted && t > 40) { f.hinted = true; const dx = f.x - P.x, dy = f.y - P.y; toast(`콩이 목소리: 히히, 나 ${Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "왼쪽" : "오른쪽") : (dy < 0 ? "위쪽" : "아래쪽")}에 있지롱~`); }
  if (t > 150 && Math.hypot(P.x - f.home[0], P.y - f.home[1]) > 2) { kidBack(f); toast("콩이: 못 찾았지롱~ 다음엔 꼭 찾아 봐!"); }
}

// ───────── 가족 공원 ─────────
const OUTFITS = [ // price: 옷가게 값 (할머니는 이 중에서 선물해 주신다)
  { id: "santa", name: "빨간 산타 옷", price: 1500, cloth: "#d8303a", pants: "#d8303a", hat: { sprite: "santa" } },
  { id: "elf", name: "초록 요정 옷", price: 800, cloth: "#3f9a55", pants: "#e0483e" },
  { id: "rain", name: "노란 비옷", price: 500, cloth: "#ffd84a", pants: "#3f7fe0" },
  { id: "sailor", name: "하얀 세일러복", price: 600, cloth: "#f4f6fa", pants: "#2f4f9a" },
  { id: "knit", name: "포근한 니트", price: 500, cloth: "#c88a5a", pants: "#5a4a3a" },
  { id: "dinopj", name: "공룡 잠옷", price: 1000, cloth: "#6ac05a", pants: "#6ac05a", hat: { sprite: "dino" } },
  { id: "night", name: "밤하늘 별무늬 옷", price: 800, cloth: "#4a3a9a", pants: "#2a2a4a" },
  { id: "pinky", name: "분홍 멜빵바지", price: 600, cloth: "#fff6f0", pants: "#ff8fbf" },
  { id: "hanbok", name: "색동 한복", price: 1000, cloth: "#ff8fbf", pants: "#5a8ad8", trim: "#ffd84a" },
  { id: "purple", name: "보라 원피스", price: 600, cloth: "#a45ad8", pants: "#a45ad8" },
  { id: "jacket", name: "멋쟁이 재킷", price: 800, cloth: "#2c5fb8", pants: "#3a4a6a", tee: "#fff" },
  { id: "fire", name: "소방관 옷", price: 1000, cloth: "#e0483e", pants: "#2a2a2a", trim: "#ffd84a" },
  { id: "chef", name: "꼬마 요리사 옷", price: 800, cloth: "#f4f6fa", pants: "#5a5a6a", apron: true, hat: { sprite: "chef" } },
  { id: "soccer", name: "축구 유니폼", price: 500, cloth: "#3a8ee0", pants: "#f4f6fa" },
  { id: "space", name: "우주비행사 옷", price: 1500, cloth: "#e8ecf2", pants: "#c0c8d2", trim: "#e0483e" },
];
const fly = (c, n = 3) => { for (let i = 0; i < n; i++) hearts.push({ x: P.px + (i - (n - 1) / 2) * .4, y: P.py, t: tNow + i * .15, c, k: i * 2 }); };
const flyAt = (q, c, n = 3) => { for (let i = 0; i < n; i++) hearts.push({ x: q.px + (i - (n - 1) / 2) * .4, y: q.py, t: tNow + i * .15, c, k: i * 2 }); };
let tobyBalls = 0;
async function tobyPlay() {
  const t = FOLK.find(q => q.id === "toby"); t.flip = P.px > t.px;
  flyAt(t, "❤️", 2); Sound.fx("bark");
  const r = await ask("토비", pick(["멍멍! 왈왈! (꼬리를 붕붕 흔들어요)", "멍! (공을 물고 와서 발 앞에 툭 내려놓아요)", "왈! 왈왈! (방석 위에서 폴짝폴짝 뛰어요)"]), ["공 던져 줄래요!", "쓰다듬을래요", "다음에 놀래요"]);
  if (r === 1) { flyAt(t, "💕", 3); Sound.fx("good"); return say("", pick(["토비가 벌러덩 누워서 배를 보여 줘요.\n복슬복슬 갈색 털이 정말 부드러워!", "토비가 손을 핥아요. 간지러워! 히히.", "토비가 눈을 스르르 감아요.\n쓰다듬어 주는 게 좋은가 봐요."])); }
  if (r !== 0) return say("토비", "끼잉… (조금 아쉬운 눈으로 쳐다봐요)");
  for (let k = 0; k < 5; k++) {
    Sound.fx("toss"); await wait(450); Sound.fx("bark"); tobyBalls++; flyAt(t, "🎾", 1);
    const msg = pick(["슝~ 토비가 쏜살같이 달려가서 공을 물어 왔어요!", "토비가 점프해서 공을 한 번에 탁! 잡았어요!", "공이 트리 밑으로 굴러갔는데\n토비가 코로 쏙 꺼내 왔어요!", "토비가 공을 물고 방을 한 바퀴 돌고 왔어요. 신났나 봐요!"]);
    if (await ask("토비", `${msg}\n(오늘 ${tobyBalls}번 물어 왔어요) 멍멍! 또, 또!`, ["한 번 더!", "이제 그만"]) !== 0) break;
  }
  flyAt(t, "❤️", 3);
  await say("토비", "헥헥… 멍! (공을 꼭 껴안고 방석에 누워요)\n토비는 공놀이가 세상에서 제일 좋대요!");
}
const BOARD_FACTS = [
  "문어는 심장이 세 개나 있대.\n파란 피가 흐른다는 것도 알고 있었니?",
  "꿀벌은 엉덩이춤으로 친구들에게\n꽃이 어디 있는지 알려 준단다.",
  "체스에서 '나이트'는 L자 모양으로만 움직여.\n말을 타고 껑충 뛰는 거지!",
  "바둑판에는 점이 361개나 있어.\n가로 19줄, 세로 19줄이거든.",
  "주사위 마주 보는 두 면을 더하면 언제나 7이야.\n1 뒤에는 6, 2 뒤에는 5! 한번 확인해 봐.",
  "달팽이는 이빨이 만 개도 넘는대.\n아주아주 작지만 말이야!",
  "기린은 목이 그렇게 긴데도\n목뼈 개수는 사람이랑 똑같이 일곱 개야.",
  "윷놀이에서 윷 네 개가 다 엎어지면 '모'!\n다섯 칸이나 갈 수 있지.",
  "빛은 1초에 지구를 일곱 바퀴 반이나 돌 수 있어.\n세상에서 제일 빠른 달리기 선수지!",
  "펭귄은 날지 못하지만\n물속에서는 날아다니듯 헤엄친단다.",
];
const FOODS = [["🍊", "새콤달콤 귤"], ["🍓", "빨간 딸기"], ["🍠", "따끈한 군고구마"], ["🌰", "고소한 군밤"], ["🍡", "쫀득한 떡"], ["🍌", "노란 바나나"], ["🍎", "아삭한 사과"], ["🍦", "시원한 아이스크림"], ["🌽", "찰옥수수"], ["🍪", "바삭한 쿠키"], ["🍙", "할아버지표 주먹밥"], ["🍇", "달콤한 포도"]];
// 가족과 반 친구들의 이야기 (이름 → 대화)
const FAMILY_TALK = {
  async kang(f) {
    flyAt(f, "❤️", 4); Sound.fx("good");
    await say(f.name, pick([
      `아이고, 우리 ${ME.nick} 왔어?\n할머니가 얼마나 보고 싶었는데~ 이리 와, 꼬옥 안아 줄게!`,
      `우리 ${ME.nick}는 어쩜 이렇게 예쁠까.\n눈도 예쁘고, 코도 예쁘고, 웃는 건 더 예쁘네!`,
      `${ME.call}, 밥은 잘 먹었어?\n우리 강아지 배고프면 할머니가 뭐든지 다 해 줄게.`,
      `할머니는 우리 ${ME.nick}가 세상에서 제일 소중해.\n사랑해, 사랑해, 아주아주 많이 사랑해!`,
      `퀴즈 푼다며? 틀려도 괜찮아.\n할머니한테는 우리 ${ME.nick}가 언제나 일등이야!`,
      `아이고 우리 ${ME.nick}, 그새 또 컸네!\n할머니 손 잡고 같이 산책할까?`,
    ]));
  },
  async gu(f) {
    if (S.veg.length) { // 텃밭 채소로 요리해 주신다
      const r = await ask(f.name, `오, 우리 ${ME.nick}가 채소를 직접 키웠어?\n할아버지가 맛있게 요리해 줄까?`, ["요리해 주세요!", "그냥 간식 주세요!"]);
      if (r === 0) return cook(f);
    }
    let [e, n] = pick(FOODS);
    await say(f.name, `오, 우리 ${ME.nick} 왔구나!\n자, 할아버지가 아껴 둔 ${josa(n, "이야/야")}. 이거 먹어 봐라!`);
    fly(e, 1); Sound.fx("yum"); await say("", `${josa(n, "을/를")} 받았다! 냠냠, 맛있다!`);
    for (let k = 0; k < 3; k++) {
      const r = await ask(f.name, pick(["맛있지? 또 줄까?\n할아버지 주머니엔 맛있는 게 많이 숨어 있지!", "한 입 더 먹어라~\n우리 손주 먹는 모습만 봐도 배가 부르다!", "아이고 잘 먹네! 이것도 먹어 볼래?"]), ["또 주세요!", "배불러요!"]);
      [e, n] = pick(FOODS);
      if (r !== 0) { await say(f.name, `허허, 그래도 ${josa(n, "은/는")} 하나만 더 먹어라!\n이건 꼭 먹어야 쑥쑥 크지!`); fly(e, 1); Sound.fx("yum"); return; }
      fly(e, 1); Sound.fx("yum"); await say("", `${josa(n, "을/를")} 또 받았다! 냠냠!`);
    }
    await say(f.name, "허허허, 오늘은 여기까지! 나중에 또 오너라.\n할아버지가 더 맛있는 거 구해 놓을게!");
  },
  async kim(f) {
    const day = new Date().toDateString(), left = OUTFITS.filter(o => !S.clothes.includes(o.id));
    if (S.gran !== day && left.length) {
      const o = pick(left); S.gran = day; S.clothes.push(o.id); Sound.fx("buy");
      const r = await ask(f.name, `어머, 우리 멋쟁이 ${ME.nick} 왔네!\n할머니가 시장 갔다가 ${josa(o.name, "을/를")} 사 왔지. 한번 입어 볼래?`, ["입어 볼래요!", "나중에 입을래요"]);
      if (r === 0) { await fade(() => { S.outfit = o.id; }); flyAt(f, "✨", 3); await say(f.name, pick([`어머머, 세상에! 우리 ${ME.nick} 어쩜 이렇게 멋있니!\n모델 같다, 모델!`, `딱 맞네! 역시 할머니 눈썰미가 최고지?\n우리 ${ME.nick}가 입으니까 옷이 더 예뻐 보인다!`])); }
      else await say(f.name, "그래그래, 옷장에 넣어 둘게.\n입고 싶을 때 할머니한테 오렴!");
      return;
    }
    if (!S.clothes.length) return say(f.name, "다음에 올 땐 할머니가 예쁜 옷 사 올게!");
    const cur = S.clothes.indexOf(S.outfit), next = OUTFITS.find(o => o.id === S.clothes[(cur + 1) % S.clothes.length]);
    const opts = [...(next.id !== S.outfit ? [`${next.name} 입을래요`] : []), "원래 옷 입을래요", "괜찮아요"], sh = 3 - opts.length;
    const r = sh + await ask(f.name, `${ME.call}, 옷 갈아입어 볼래?\n할머니가 사 준 옷이 ${S.clothes.length > 1 ? `벌써 ${S.clothes.length}벌이나` : "한 벌"} 있네!${left.length ? "" : "\n이제 옷장이 꽉 찼구나!"}`, opts);
    if (r === 0) { await fade(() => { S.outfit = next.id; }); await say(f.name, `${next.name}도 정말 잘 어울리는구나!\n할머니 눈에는 우리 ${ME.nick}가 제일 멋쟁이야.`); }
    else if (r === 1) { await fade(() => { S.outfit = null; }); await say(f.name, "원래 옷도 참 예쁘다!\n무얼 입어도 우리 손주는 최고야."); }
    else await say(f.name, "그래, 오늘도 멋지구나! 호호.");
  },
  async bak(f) {
    const k = rnd(5);
    if (k === 0) {
      const r = await ask(f.name, `${ME.call}, 할아버지 손가락 한번 당겨 볼래?\n아주 신기한 일이 일어난단다. 흐흐.`, ["당겨 볼래요!", "안 할래요"]);
      if (r !== 0) return say(f.name, "에이, 눈치챘구나? 으하하하!");
      Sound.fx("fart"); await say(f.name, "뿌우우웅~!\n으하하하! 할아버지가 방귀 대장이지롱!");
    } else if (k === 1) {
      await say(f.name, `어? ${ME.call}, 귀 뒤에 뭐가 붙어 있는데?\n가만있어 봐…`); Sound.fx("coin"); S.coin += 10; hud(); fly("🪙", 1);
      await say(f.name, "짜잔! 동전이 나왔네!\n할아버지는 사실 마술사였지롱. 이건 너 가져라!");
    } else if (k === 2) {
      await say(f.name, `${ME.call}, 저기 하늘 좀 봐! 코끼리가 날아간다!`); P.dir = 2; await wait(500);
      await say(f.name, "…속았지? 으하하하!\n코끼리가 어떻게 날아, 이 녀석아. 허허!");
    } else if (k === 3) {
      Sound.fx("boing"); await say(f.name, `코 잡았다! ${ME.nick} 코가 여기 있네~\n…돌려받고 싶으면 할아버지한테 뽀뽀!`); flyAt(f, "😘", 1);
    } else await say(f.name, "할아버지랑 웃음 참기 대결!\n먼저 웃는 사람이 지는 거다… 메롱~ 히히, 웃었지? 할아버지가 이겼다!");
  },
  async uncle(f) {
    const r = await ask(f.name, `오, ${ME.call}! 보드게임 박사 큰아빠야.\n오늘은 뭘 해 볼까?`, ["주사위 대결 할래요!", "재미있는 이야기 해 주세요!", "다음에 할래요"]);
    if (r === 1) return say(f.name, "큰아빠가 재미있는 거 알려 줄까?\n" + pick(BOARD_FACTS));
    if (r !== 0) return say(f.name, "그래! 큰아빠는 늘 여기 있을게.\n새 보드게임도 잔뜩 사 놨단다.");
    await say(f.name, "규칙은 간단해! 둘이 주사위를 하나씩 굴려서\n더 큰 숫자가 나온 사람이 이기는 거야.");
    for (let k = 0; k < 5; k++) {
      const a = ri(1, 6), b = ri(1, 6), D = "⚀⚁⚂⚃⚄⚅"; Sound.fx("dice"); await wait(350);
      let msg = `${ME.nick}: ${D[a - 1]} ${a}   큰아빠: ${D[b - 1]} ${b}\n`;
      if (a > b) { msg += "와, 이겼다! 큰아빠가 졌네. 운도 실력이지!"; if (!(f.rest > tNow)) { f.rest = tNow + 20; S.coin += 20; hud(); msg += " 상금 20원!"; } Sound.fx("good"); }
      else if (a < b) { msg += "이번엔 큰아빠가 이겼다! 하하, 다시 해 볼까?"; }
      else msg += "똑같다! 비겼네. 이런 걸 무승부라고 해.";
      if (await ask(f.name, msg, ["한 판 더 할래요!", "그만할래요"]) !== 0) break;
    }
    await say(f.name, "재미있었다! 보드게임은 이기는 것보다\n같이 웃는 게 더 중요하단다.");
  },
  async aunt(f) {
    const caught = Object.values(S.fish).reduce((a, b) => a + b, 0), lines = [
      `${ME.call}, 왔구나! 인사도 어쩜 이렇게 잘하니.\n큰엄마는 우리 ${ME.nick}가 정말 기특해!`,
      `사촌 언니랑 사이좋게 놀아 줘서 고마워.\n${ME.nick} 덕분에 언니가 매일 신나 한단다.`,
      `벌써 레벨 ${josa(S.lv, "이구나/구나")}! 열심히 공부했나 보네.\n우리 ${ME.nick} 정말 멋지다~`,
      "힘들면 언제든지 큰엄마한테 와서 쉬어.\n큰엄마가 시원한 보리차 줄게!",
    ];
    if (caught) lines.push(`연못에서 물고기를 ${caught}마리나 낚았다며?\n세상에, 우리 ${ME.nick} 낚시왕이네!`);
    if (S.found) lines.push(`콩이를 ${S.found}번이나 찾았다고?\n눈이 반짝반짝 정말 밝구나!`);
    if (S.outfit) lines.push(`어머, 옷 새로 입었네? 너무 잘 어울린다!\n할머니가 사 주셨구나?`);
    flyAt(f, "💛", 2); await say(f.name, pick(lines));
  },
  // ── A반 친구들 ──
  async leo(f) { Sound.fx("roar"); await say(f.name, pick([`크아앙! 나는 티라노사우루스다!\n${ME.call}, 너는 무슨 공룡 할래?`, "내 자동차 봐! 부릉부릉~ 제일 빨라!\n크리스마스에 경찰차 받고 싶어!", "공룡 박물관 가 봤어?\n거기 진짜 큰 뼈 있대! 다음에 같이 가자!"])); },
  async mia(f) { await say(f.name, pick([`${ME.call}, 이거 봐! 내가 루돌프 그렸어.\n코는 빨간 크레파스로 칠했어!`, `가만있어 봐, 너 그려 줄게… 짜잔!\n${ME.nick} 얼굴이야! 닮았지?`, "하늘색이랑 하얀색 섞으면 눈 오는 하늘이 돼.\n화가 언니가 알려 줬어!"])); flyAt(f, "🎨", 1); },
  async lily(f) { Sound.fx("level"); flyAt(f, "🎵", 3); await say(f.name, pick(["징글벨~ 징글벨~ 방울 소리 울려라~ 🎵\n나 노래 잘하지?", "눈이 펑펑 오면 좋겠다!\n눈사람 만들고 눈싸움도 하자!", `${ME.call}, 크리스마스 발표회 때 같이 노래하자!\n내가 율동도 알려 줄게.`])); },
  async noah(f) { await say(f.name, pick(["블록으로 성 쌓는 중이야. 엄청 높지?\n…와르르! 아, 무너졌다. 히히, 다시 하면 돼!", `${ME.call}, 레고로 산타 썰매 만들었어!\n루돌프가 아홉 마리야.`, "나 어제 블록 백 개로 탑 쌓았다?\n선생님이 최고래!"])); },
  async maxkid(f) {
    const H = ["✌️ 가위", "✊ 바위", "🖐️ 보"];
    let r = await ask(f.name, `${ME.call}, 가위바위보 하자!\n내가 A반 가위바위보 챔피언이야!`, [...H, "다음에 할래요"]);
    for (let k = 0; k < 5 && r < 3; k++) {
      const j = rnd(3), res = (r - j + 3) % 3; Sound.fx("dice"); await wait(300);
      const msg = `${ME.nick}: ${H[r]}   Max: ${H[j]}\n` + (res === 0 ? "비겼다! 다시 하자!" : res === 1 ? (Sound.fx("good"), "으악, 졌다! 너 진짜 잘한다!") : "내가 이겼다! 챔피언은 나야~ 히히.");
      r = await ask(f.name, msg + "\n한 번 더?", [...H, "그만할래요"]);
    }
    if (r >= 3) await say(f.name, "다음에 또 하자! 그땐 내가 이길 거야!");
  },
  async zoe(f) { await say(f.name, pick(["나 '산타 할아버지의 선물 썰매' 책 다 읽었다!\n산타 할아버지는 굴뚝으로 들어온대.", `${ME.call}, 이 리본 예쁘지? 엄마가 묶어 줬어.\n크리스마스 리본이야!`, "책 읽어 줄까?\n'옛날 옛날에, 눈이 펑펑 오는 마을에…'"])); },
  async ruby(f) {
    const r = await ask(f.name, `${ME.call}! 나 산타 할아버지께 편지 쓰는 중이야.\n너는 무슨 선물 받고 싶어?`, ["공룡 장난감이요!", "레고요!", "강아지 인형이요!"], null);
    await say(f.name, [`공룡! 멋지다!\n산타 할아버지가 꼭 가져다주실 거야.`, "레고 좋아! 같이 만들자!\n내가 편지에 너 것도 써 줄게.", "강아지 인형 귀엽다!\n나도 토비 같은 강아지 갖고 싶어!"][r]);
  },
};

// ───────── 하늘이 텃밭 ─────────
// min: 물을 줄 때 다 자라는 데 걸리는 시간(분). 물을 안 주면 절반 빠르기로 자라요 (시들지는 않아요)
const CROPS = [
  { id: "lettuce", name: "상추", icon: "🥬", min: 3, price: 10, sell: 25, dish: ["🥗", "상추 비빔밥"], fact: "상추는 잎을 먹는 채소예요.\n바깥 잎을 따 주면 또 새 잎이 나요!" },
  { id: "carrot", name: "당근", icon: "🥕", min: 4, price: 15, sell: 35, dish: ["🧃", "당근 주스"], fact: "당근은 땅속에서 자라는 뿌리예요.\n토끼가 정말 좋아하지요!" },
  { id: "tomato", name: "토마토", icon: "🍅", min: 5, price: 20, sell: 45, dish: ["🍝", "토마토 스파게티"], fact: "토마토는 처음엔 초록색이다가\n햇볕을 듬뿍 받으면 빨갛게 익어요." },
  { id: "strawberry", name: "딸기", icon: "🍓", min: 6, price: 25, sell: 55, dish: ["🥛", "딸기 우유"], fact: "딸기 겉에 콕콕 박힌 작은 점들이\n사실은 전부 씨앗이에요!" },
  { id: "corn", name: "옥수수", icon: "🌽", min: 7, price: 30, sell: 65, dish: ["🌽", "버터 군옥수수"], fact: "옥수수 수염 한 가닥 한 가닥이\n알갱이 하나하나와 이어져 있어요." },
  { id: "sunflower", name: "해바라기", icon: "🌻", min: 8, price: 30, sell: 60, dish: ["🍪", "해바라기씨 쿠키"], fact: "해바라기는 어릴 때 해를 따라\n고개를 빙글빙글 돌려요.\n꽃에서 씨앗을 얻을 수 있어요!" },
  { id: "watermelon", name: "수박", icon: "🍉", min: 10, price: 40, sell: 90, dish: ["🍧", "시원한 수박 화채"], fact: "수박은 거의 다 물로 되어 있어서\n먹으면 시원하고 달콤해요." },
  { id: "pumpkin", name: "호박", icon: "🎃", min: 10, price: 40, sell: 90, dish: ["🥣", "달콤한 호박죽"], fact: "세상에서 가장 큰 호박은\n자동차보다도 무거웠대요!" },
];
const cropOf = id => CROPS.find(c => c.id === id);
const STAGES = [0, .2, .45, .75, 1], STAGE_NAME = ["씨앗", "새싹", "잎", "꽃", "다 자람"];
const stageOf = pl => { const f = pl.prog / (cropOf(pl.c).min * 60); return f >= 1 ? 4 : f >= .75 ? 3 : f >= .45 ? 2 : f >= .2 ? 1 : 0; };
// 지난번부터 흐른 실제 시간만큼 키운다 (앱을 꺼 둔 동안에도 자라요). 물은 한 단계 자랄 때까지 효과가 있어요
function grow(pl, now) {
  if (!pl.c) return; const full = cropOf(pl.c).min * 60; let el = Math.max(0, (now - (pl.t || now)) / 1000); pl.t = now;
  while (el > 0 && pl.prog < full) {
    const next = STAGES[stageOf(pl) + 1] * full, rate = pl.wet ? 1 : .5, need = (next - pl.prog) / rate;
    if (el >= need) { pl.prog = next; el -= need; pl.wet = false; } else { pl.prog += el * rate; el = 0; }
  }
}
// 다음 단계까지 남은 시간(초)
const leftSec = pl => { const full = cropOf(pl.c).min * 60, next = STAGES[stageOf(pl) + 1] * full; return (next - pl.prog) / (pl.wet ? 1 : .5); };
let gardenT = 0;
function gardenTick() {
  if (tNow - gardenT < 1) return; gardenT = tNow; const now = Date.now();
  S.plots.forEach(pl => {
    if (!pl.c) return; grow(pl, now);
    if (stageOf(pl) === 4 && !pl.told) { pl.told = true; if (P.map !== "title") { toast(`${cropOf(pl.c).icon} ${josa(cropOf(pl.c).name, "이/가")} 다 자랐어요! 텃밭에서 수확해요.`); Sound.fx("coin"); } }
  });
}
const goldCache = {};
function cropIcon(c, size, kind) {
  if (kind !== "gold") return iconSprite(c.icon, size);
  const k = c.id + size; return goldCache[k] || (goldCache[k] = recolor(iconSprite(c.icon, size), l => rgb(l > 170 ? "#fff4b0" : l > 110 ? "#ffd84a" : "#e0a52c")));
}
const vegName = v => (v.kind === "gold" ? "황금 " : v.kind === "big" ? "왕 " : "") + cropOf(v.id).name;
function drawPlot(i, X, Y) {
  const pl = S.plots[i], R = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(X + a, Y + b, w, h); }, o = "#3a2430";
  R(0, 2, 16, 13, o); R(1, 3, 14, 11, pl.c && pl.wet ? "#5e3a24" : "#9a6a42"); R(1, 3, 14, 2, pl.c && pl.wet ? "#74482c" : "#b4804f");
  for (let k = 0; k < 3; k++) R(3 + k * 4, 8 + (k % 2), 2, 1, pl.c && pl.wet ? "#4a2c1a" : "#845a36");
  if (!pl.c) return;
  const st = stageOf(pl), G = "#4fae4a", g2 = "#7fd06a", sway = Math.round(Math.sin(tNow * 2 + i) * .6);
  if (st === 0) { R(5, 6, 2, 2, "#f2e6c8"); R(9, 7, 2, 2, "#f2e6c8"); R(7, 9, 2, 1, "#f2e6c8"); }
  if (st >= 1 && st < 4) { R(7 + sway, 9 - st * 2, 2, 2 + st * 2, G); }
  if (st === 1) { R(5 + sway, 5, 2, 2, g2); R(9 + sway, 5, 2, 2, g2); }
  if (st >= 2 && st < 4) { R(3 + sway, 5 - st, 4, 3, o); R(4 + sway, 5 - st, 3, 2, G); R(9 + sway, 4 - st, 4, 3, o); R(9 + sway, 4 - st, 3, 2, g2); R(4 + sway, 8 - st, 3, 2, g2); R(9 + sway, 7 - st, 3, 2, G); }
  if (st === 3) { const fc = { tomato: "#ffd84a", strawberry: "#fff", corn: "#e8d080", sunflower: "#ffd84a", watermelon: "#ffd84a", pumpkin: "#ffb84a" }[pl.c] || "#fff"; R(6 + sway, -2, 4, 4, o); R(7 + sway, -1, 2, 2, fc); R(5 + sway, -1, 1, 2, fc); R(10 + sway, -1, 1, 2, fc); }
  if (st === 4) { // 다 자란 작물: 통통 튄다
    const c = cropOf(pl.c), big = pl.big, sz = big ? 22 : 15, b = Math.floor(tNow * 3 + i) % 2;
    cx.drawImage(cropIcon(c, sz, pl.gold ? "gold" : ""), X + 8 - sz / 2, Y + 11 - sz - b);
    if (Math.floor(tNow * 4 + i) % 4 === 0) { R(13, -2 - (big ? 6 : 0), 1, 3, "#fff"); R(12, -1 - (big ? 6 : 0), 3, 1, "#fff"); }
  } else if (!pl.wet) cx.drawImage(iconSprite("💧", 9), X + 11, Y - 12 - Math.floor(tNow * 2) % 2); // 목말라요
}
function plotTarget(i, x, y) {
  const pl = S.plots[i];
  if (!pl.c) return { plot: i, x, y, name: "빈 밭", act: "씨앗 심기" };
  const c = cropOf(pl.c), st = stageOf(pl);
  return { plot: i, x, y, name: `${c.name} (${STAGE_NAME[st]})`, act: st === 4 ? "수확하기" : pl.wet ? "자라는 중" : "물 주기" };
}
function usePlot(i) {
  if (busy) return; const pl = S.plots[i];
  if (!pl.c) return run(() => plant(i));
  grow(pl, Date.now()); const c = cropOf(pl.c), st = stageOf(pl);
  if (st === 4) return run(() => harvest(i));
  if (!pl.wet) { // 물 주기는 창 없이 바로
    pl.wet = true; Sound.fx("water"); for (let k = 0; k < 3; k++) hearts.push({ x: PLOTS[i][0] + (k - 1) * .3, y: PLOTS[i][1] + .3, t: tNow + k * .1, c: "💧", k });
    toast(pick([`촉촉! ${josa(c.name, "이/가")} 물을 꿀꺽꿀꺽 마셔요.`, `💧 물을 줬어요! 이제 ${josa(c.name, "이/가")} 두 배로 빨리 자라요.`, "쏴아~ 시원하다! 쑥쑥 자라라~"])); save(); return;
  }
  const m = Math.max(1, Math.ceil(leftSec(pl) / 60));
  toast(`${c.icon} ${STAGE_NAME[st]}! 다음 단계까지 ${m}분쯤 남았어요. 물은 충분해요!`);
}
async function plant(i) {
  const pick0 = await grid("씨앗 심기", "💰 " + won(S.coin), CROPS.map(c => { const n = S.seeds[c.id] || 0; return {
    icon: itemIcon({ icon: c.icon }), name: c.name, sub: n ? `씨앗 ${n}개` : `${won(c.price)} · ${c.min}분`, cls: !n && !canPay(c.price) ? "poor" : "",
    desc: `${c.name} 씨앗: ${n ? `가지고 있는 씨앗을 심어요 (${n}개)` : won(c.price)} · 물을 주면 ${c.min}분이면 다 자라요` }; }), 4, 0, "어떤 씨앗을 심을까요?");
  if (pick0 < 0) return;
  const c = CROPS[pick0];
  if (S.seeds[c.id]) S.seeds[c.id]--;
  else if (!canPay(c.price)) { Sound.fx("bad"); return say("", `${c.name} 씨앗을 사려면 ${won(c.price - S.coin)}이 더 필요해요.\n퀴즈를 풀어서 용돈을 모아 봐요!`); }
  else spend(c.price);
  hud(); Sound.fx("buy");
  S.plots[i] = { c: c.id, prog: 0, wet: false, t: Date.now(), told: false, gold: Math.random() < .05, big: c.id === "pumpkin" && Math.random() < .3 };
  await say("", `${c.name} 씨앗을 콕콕 심었어요! 🌱\n물을 주면 두 배로 빨리 자라요. 💧 표시가 보이면 또 물을 줘요!`);
}
async function harvest(i) {
  const pl = S.plots[i], c = cropOf(pl.c), kind = pl.gold ? "gold" : pl.big ? "big" : "", first = !S.cropBook[c.id];
  S.plots[i] = { c: null }; S.veg.push({ id: c.id, kind }); S.cropBook[c.id] = (S.cropBook[c.id] || 0) + 1; if (kind === "gold") S.cropGold[c.id] = true;
  Sound.fx(kind ? "level" : "good"); hearts.push({ x: PLOTS[i][0], y: PLOTS[i][1], t: tNow, c: c.icon, k: 0 });
  const name = vegName({ id: c.id, kind });
  let msg = kind === "gold" ? `번쩍번쩍! ✨ 황금 ${josa(c.name, "이/가")} 나왔어요!\n아주아주 귀한 거예요!` : kind === "big" ? `우와아! 엄청 커다란 왕 호박이에요! 🎃\n혼자 들기 힘들 만큼 무거워요!` : `영차! ${josa(name, "을/를")} 수확했어요!`;
  if (c.id === "sunflower") { const a = pick(CROPS), b = pick(CROPS); S.seeds[a.id] = (S.seeds[a.id] || 0) + 1; S.seeds[b.id] = (S.seeds[b.id] || 0) + 1; msg += `\n해바라기 꽃에서 ${a.name} 씨앗과 ${b.name} 씨앗이 나왔어요!`; }
  await say("", msg);
  if (first) await say("", `🆕 작물 도감에 ${josa(c.name, "을/를")} 올렸어요!\n${c.fact}`);
  await say("", pick(["할머니네 농가의 농부 할머니께 팔면 용돈을 받을 수 있어요.", "외할아버지께 가져가면 요리를 해 주세요!", "빈 밭에 또 씨앗을 심어 볼까요?"]));
  if (CROPS.every(k => S.cropBook[k.id]) && !S.cropDone) { S.cropDone = true; Sound.fx("level"); await say("", `🌻 작물 도감 완성! 🌻\n${ME.nick}는 이제 진짜 농부예요! 농부 할머니도 깜짝 놀라실 거예요.`); }
}
async function sellVeg(n) {
  const price = v => cropOf(v.id).sell * (v.kind === "gold" ? 5 : v.kind === "big" ? 3 : 1), sum = S.veg.reduce((a, v) => a + price(v), 0);
  const cnt = {}; S.veg.forEach(v => cnt[vegName(v)] = (cnt[vegName(v)] || 0) + 1);
  const list = Object.entries(cnt).map(([k, v]) => `${k} ${v}개`).join(", ");
  if (await ask(n.name, `${list}…\n전부 ${won(sum)}에 사도 될까?`, ["팔래요!", "다음에 팔래요"]) !== 0) return say(n.name, "그래, 언제든지 가져오렴!");
  const berry = S.veg.some(v => v.id === "strawberry"); S.veg = []; S.coin += sum; hud(); Sound.fx("coin");
  await say(n.name, `아이고, 싱싱하기도 하지! 장터에 가져가면 인기 만점이겠구나.\n여기 ${won(sum)}!`);
  if (berry && !S.cake) { S.cake = true; flyAt(n, "🍰", 2); Sound.fx("yum"); await say(n.name, `${ME.nick}가 키운 딸기로 할머니가 딸기 케이크를 만들었단다!\n첫 조각은 우리 강아지 거! 🍰`); }
}
async function cook(f) {
  const i = rnd(S.veg.length), v = S.veg[i], c = cropOf(v.id), [e, dish] = c.dish; S.veg.splice(i, 1);
  await say(f.name, `${josa(vegName(v), "으로/로")} 뭘 만들까… 옳지!\n할아버지 특제 ${dish}! 조금만 기다려라~`);
  await fade(() => { }); fly(e, 2); Sound.fx("yum"); boostUntil = tNow + 30;
  await say(f.name, `짜잔! ${dish} 완성! ${e}\n우리 손주가 키운 거라 세상에서 제일 맛있구나!`, "냠냠! 힘이 펄펄 나요!\n30초 동안 빨리 달릴 수 있어요! 💨");
}
async function cropBookPanel() {
  const have = v => S.veg.filter(x => x.id === v).length;
  await grid("🌱 작물 도감", `${CROPS.filter(c => S.cropBook[c.id]).length} / ${CROPS.length}`, CROPS.map(c => { const n = S.cropBook[c.id] || 0; return {
    icon: itemIcon({ icon: c.icon }), name: n ? c.name + (S.cropGold[c.id] ? " ✨" : "") : "? ? ?", sub: n ? `${n}번 수확${have(c.id) ? ` · ${have(c.id)}개 있음` : ""}` : "", cls: n ? "" : "unknown",
    desc: n ? c.fact.replace(/\n/g, " ") : "텃밭에 씨앗을 심어 키워 봐요!" }; }), 4);
}

// ───────── 하루 놀이 시간 ─────────
// 하루에 30분 놀 수 있어요. 20분이 지나면 저녁, 30분이 되면 밤이 돼서 집에 가서 잠을 자요. 남은 시간은 메뉴에서 봐요.
// 놀이 시간은 저장(이어하기)과 따로 기억해서, 새로 시작해도 그날 놀이 시간은 그대로예요.
const PLAY_KEY = "quiz-village-play", PLAY_LIMIT = 30 * 60, DUSK = 10 * 60;
const today = () => new Date().toDateString();
let play = (() => { let v = null; try { v = JSON.parse(localStorage.getItem(PLAY_KEY)); } catch (e) { } return v && v.day === today() && typeof v.sec === "number" ? { extra: 0, ...v } : { day: today(), sec: 0, extra: 0 }; })();
let playSaveT = 0, clockT = -9, duskShown = false, nightShown = false, byeOn = false;
function savePlay() { try { localStorage.setItem(PLAY_KEY, JSON.stringify(play)); } catch (e) { } }
function playLeft() { if (play.day !== today()) { play = { day: today(), sec: 0, extra: 0 }; duskShown = nightShown = false; savePlay(); } return PLAY_LIMIT + play.extra - play.sec; }
const isNight = () => P.map !== "title" && !byeOn && playLeft() <= 0;
const duskK = () => { const l = playLeft(); return l >= DUSK ? 0 : Math.min(1, 1 - l / DUSK); };
function clockText() {
  const l = Math.max(0, playLeft()), m = Math.ceil(l / 60);
  return l <= 0 ? "🌙 밤이에요" : l < 60 ? `⏰ ${Math.ceil(l)}초 남았어요` : `${l <= DUSK ? "🌇" : "🕐"} ${m}분 남았어요`;
}
function playTick(dt) {
  if (P.map === "title" || byeOn || document.hidden) return;
  play.sec += dt;
  if (tNow - playSaveT > 5) { playSaveT = tNow; savePlay(); }
  if (tNow - clockT > .5) { clockT = tNow; const c = $("#clock"); c.textContent = clockText(); c.classList.toggle("dusk", playLeft() <= DUSK); }
  const l = playLeft();
  if (l <= DUSK && l > 0 && !duskShown) { duskShown = true; toast("🌇 해가 지고 있어요!\n10분 뒤에는 밤이 돼요."); }
  if (l <= 0 && !nightShown && !busy) { nightShown = true; savePlay(); run(nightfall); }
}
async function nightfall() {
  Sound.fx("door");
  if (inRoom() && P.map !== "home") {
    await say("", "🌙 깜깜한 밤이 됐어요!\n가게도 집들도 모두 문을 닫을 시간이에요.");
    const h = HOUSES.find(h => h.id === P.map); await fade(() => warp("town", h.door[0], h.door[1] + 1, 0));
  }
  if (P.map === "home") return say("", "🌙 깜깜한 밤이 됐어요!\n엄마 아빠한테 가서 인사해 볼까요?");
  await say("", `🌙 깜깜한 밤이 됐어요!\n마을 친구들은 모두 집에 가서 잠들었어요.`, `${ME.nick}도 이제 집으로 가요! 🏠\n불이 켜진 ${ME.nick}네 집 문으로 들어가요.`);
}
async function sleepNight() {
  if (await ask("포근한 침대", `${ME.call}, 오늘도 정말 신나게 놀았지?\n이제 코~ 잘까?`, ["잘래요! 🌙", "조금만 이따가요"]) !== 0) return;
  await fade(() => { }); $("#fade").style.opacity = 1; savePlay(); save(); await wait(700);
  goodbye(false); $("#fade").style.opacity = 0;
}
// 마을 사람들이 다 같이 모여 "잘 자!" 인사하는 마지막 장면
function goodbye(locked) {
  return new Promise(done => {
    byeOn = true; if (Net.room) Net.stop(); Sound.hush();
    P.map = "title"; resize(); ["#hud", "#keys", "#pad", "#clock", "#b-emote", "#hint"].forEach(s => $(s).classList.add("hide"));
    const el = $("#title"); el.classList.remove("hide", "typing"); el.classList.add("bye");
    el.innerHTML = `<h1></h1><canvas></canvas><p class="win"></p><div class="opts"></div>`;
    const h1 = el.querySelector("h1"), p = el.querySelector("p"), box = el.querySelector(".opts"), c = el.querySelector("canvas"), g = c.getContext("2d");
    h1.textContent = locked ? "쿨쿨… 💤" : `잘 자, ${ME.call}! 🌙`;
    p.textContent = locked ? "퀴즈마을은 지금 모두 잠자는 시간이에요.\n내일 또 만나요! 🌙" : "퀴즈마을 친구들이 모두 모여 인사해요.\n오늘도 같이 놀아 줘서 고마워! 내일 또 만나~ 👋";
    const W = 320, H = 150; c.width = W; c.height = H;
    const cast = [{ look: myLook(), me: 1 }, ...FAMILY, ...FOLK.filter(f => f.room === "cousin"), ...FOLK.filter(f => f.box && f.box[1] >= 39 || ["kang", "gu", "bak", "kim"].includes(f.id)),
      ...NPCS, ...KEEPERS, ...FOLK.filter(f => f.room !== "cousin" && !["kang", "gu", "bak", "kim"].includes(f.id))].filter((q, i, a) => a.indexOf(q) === i);
    const fam = cast.slice(1, 12), rest = cast.slice(12), half = Math.ceil(rest.length / 2); // 맨 앞줄 가운데에 나, 그 옆에 가족
    const rows = [rest.slice(0, half), rest.slice(half), [...fam.slice(0, Math.ceil(fam.length / 2)), cast[0], ...fam.slice(Math.ceil(fam.length / 2))]], stars = [...Array(40)].map(() => [rnd(W), rnd(70), Math.random() * 6]);
    const t0 = performance.now(); let end = false;
    const tick = now => {
      if (!byeOn) return; const t = (now - t0) / 1000, sleepy = locked || t > 10;
      g.fillStyle = "#101a44"; g.fillRect(0, 0, W, H); g.fillStyle = "#1a2a5e"; g.fillRect(0, 60, W, 30);
      for (const [x, y, k] of stars) { g.fillStyle = Math.sin(t * 2 + k) > .3 ? "#fff" : "#8a9ad8"; g.fillRect(x, y, 1, 1); }
      g.fillStyle = "#fff6c8"; g.beginPath(); g.arc(282, 22, 11, 0, 7); g.fill(); g.fillStyle = "#101a44"; g.beginPath(); g.arc(288, 18, 10, 0, 7); g.fill();
      g.fillStyle = "#e8f0fa"; g.fillRect(0, 88, W, H - 88); g.fillStyle = "#cfdcef"; for (let x = 0; x < W; x += 23) g.fillRect(x, 92 + (x % 3), 9, 1);
      rows.slice().reverse().forEach((row, ri) => { const r = rows.length - 1 - ri, y = 68 + r * 26, gap = Math.min(23, (W - 20) / Math.max(1, row.length));
        row.forEach((q, i) => {
          const x = Math.round(W / 2 + (i - (row.length - 1) / 2) * gap - 8), ph = i * .9 + r * 1.7, hop = sleepy ? 0 : Math.round(Math.max(0, Math.sin(t * 5 + ph)) * 3);
          g.fillStyle = "#00000025"; g.fillRect(x + 3, y + 13, 10, 3);
          if (q.icon) g.drawImage(iconSprite(q.icon, 15), x, y - hop);
          else { try { g.drawImage(charSprite(q.look, 0, 0), x, y - 6 - HEADROOM - hop); } catch (e) { } }
          if (!sleepy && Math.sin(t * 3 + ph) > .2) g.drawImage(iconSprite("👋", 8), x + (Math.sin(t * 9 + ph) > 0 ? 11 : 9), y - 14 - hop);
          if (q.me) { g.fillStyle = "#ffd84a"; g.fillRect(x + 7, y - 23 - hop, 2, 2); }
        }); });
      if (sleepy) { g.globalAlpha = .4; g.fillStyle = "#000a20"; g.fillRect(0, 0, W, H); g.globalAlpha = 1; for (let i = 0; i < 3; i++) g.drawImage(iconSprite("💤", 12), 140 + i * 18, 40 - ((t * 10 + i * 9) % 26)); }
      if (!end && t > 10 && !locked) { end = true; h1.textContent = "오늘 놀이 끝! 💤"; p.textContent = `${ME.call}, 잘 자~ 좋은 꿈 꿔!\n내일 또 퀴즈마을에서 만나요. 🌙`; setTimeout(() => { if (byeOn && window.AndroidApp && AndroidApp.quit) AndroidApp.quit(); }, 4000); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // 어른은 30분 더 놀게 해 줄 수 있어요 (곱셈 문제로 확인)
    const adult = document.createElement("button"); adult.className = "adult"; adult.textContent = "어른 확인"; box.append(adult);
    adult.onclick = () => {
      const a = ri(12, 19), b = ri(6, 9), t = document.createElement("input"), ok = document.createElement("button"), x = document.createElement("button");
      Object.assign(t, { type: "text", inputMode: "numeric", maxLength: 4, placeholder: `${a} × ${b} = ?`, autocomplete: "off" }); ok.textContent = "30분 더 놀기"; x.textContent = "닫기";
      box.className = "opts naming"; box.replaceChildren(t, ok, x); t.focus();
      x.onclick = () => { box.className = "opts"; box.replaceChildren(adult); };
      ok.onclick = () => {
        if (+t.value !== a * b) { Sound.fx("bad"); t.value = ""; t.focus(); return; }
        play.extra += 30 * 60; savePlay(); duskShown = nightShown = false; byeOn = false; Sound.fx("level");
        el.classList.remove("bye"); el.classList.add("hide"); done();
      };
      t.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) ok.click(); });
    };
  }).then(() => { if (!locked) title(); });
}

// ───────── 같이 놀기 ─────────
const PID_KEY = "quiz-village-pid";
const myPid = (() => { let v = ""; try { v = localStorage.getItem(PID_KEY) || ""; } catch (e) { } if (!/^[a-z0-9]{10}$/.test(v)) { v = [...Array(10)].map(() => "abcdefghijklmnopqrstuvwxyz0123456789"[rnd(36)]).join(""); try { localStorage.setItem(PID_KEY, v); } catch (e) { } } return v; })();
const friends = {}, myEmote = { c: "", k: 0, t: 0 }, myChat = { c: "", k: 0, t: 0 }, chatLog = [];
let chatView = null; // 채팅 창이 열려 있으면 새 말을 바로 보여 준다
const EMOTES = [["👋", "안녕!"], ["❤️", "사랑해!"], ["😂", "하하하!"], ["👍", "최고야!"], ["🏃", "같이 놀자!"], ["🎁", "선물 줄게!"], ["😮", "우와!"], ["🙏", "고마워!"], ["😴", "졸려…"]];
function myState() {
  if (P.map === "title") return null; const pt = S.pet && itemOf(S.pet);
  return { n: ME.name.slice(0, 12), m: P.map, x: Math.round(P.px * 100) / 100, y: Math.round(P.py * 100) / 100, d: P.dir, w: P.moving ? 1 : 0, lk: JSON.stringify(myLook()), pt: pt ? pt.icon : "", j: jumps, e: myEmote.c ? myEmote.c + myEmote.k : "", c: myChat.c, ci: myChat.k, tr: tagMe.round, tc: tagMe.tc };
}
function joinRoom(code) { S.room = code; Net.start(ONLINE_URL, code, myPid, myState); updateEmoteBtn(); save(); if (OP()) setTimeout(() => toast("🛠️ 운영자 모드: 레벨·날짜·밤 제한 없이 어디든 갈 수 있어요"), 600); }
// 운영자 모드 (버그 시험용): 운영자 방 코드로 들어온 운영자 이름이면 레벨·하루 한 번·밤 제한 없이 모든 곳에 갈 수 있다
// 이름은 그대로 적지 않고 짧은 지문(FNV-1a)만 비교한다
const OP_ROOM = "9999", OP_KEY = "hhethd";
const nameKey = t => { let x = 2166136261; for (const c of String(t).trim()) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619) >>> 0; } return x.toString(36); };
const OP = () => Net.room === OP_ROOM && nameKey(ME.name) === OP_KEY;
// 물건값: 운영자는 돈과 상관없이 무엇이든 살 수 있고, 돈이 줄지 않는다
const canPay = n => OP() || S.coin >= n;
function spend(n) { if (OP()) { toast("🛠️ 운영자 모드: 돈을 내지 않았어요"); return; } S.coin -= n; }
function leaveRoom() { Net.stop(); S.room = ""; for (const id in friends) { friends[id].el.remove(); friends[id].bub.remove(); delete friends[id]; } updateEmoteBtn(); save(); }
function updateEmoteBtn() {
  $("#b-emote").classList.toggle("hide", !Net.room); const g = tagLive();
  $("#h-net").textContent = !Net.room ? "" : g ? `⏱ ${Math.max(0, Math.ceil((g.s + g.d * 1000 - Net.now()) / 1000))}초 👫 ${Object.keys(friends).length + 1}` : `👫 ${Object.keys(friends).length + 1}`;
}
let netT = 0;
function netTick(dt) {
  if (!Net.room) return;
  const list = Net.list(), seen = new Set();
  for (const d of list) {
    let f = friends[d.id];
    if (!f && Date.now() - d._seen > 3000) continue; // 처음 받은 목록에만 있고 소식이 없는 사람(예전에 꺼진 기기)은 나타내지 않는다
    seen.add(d.id);
    if (!f) {
      const el = document.createElement("div"); el.className = "label friend hide"; $("#labels").append(el);
      const bub = document.createElement("div"); bub.className = "bubble hide"; $("#labels").append(bub);
      f = friends[d.id] = { el, bub, rx: d.x, ry: d.y, walk: 0, jt: -9, j: d.j, e: d.e, et: 0, jh: 0, ci: d.ci, sayT: 0 };
      if (P.map !== "title" && tNow > 3) toast(`🙋 ${josa(String(d.n || "친구"), "이/가")} 마을에 왔어요!`);
    }
    let look; try { look = JSON.parse(d.lk); if (look.hat && !HATS[look.hat.sprite]) delete look.hat; } catch (e) { look = LOOKS[1]; }
    Object.assign(f, { n: String(d.n || "친구").slice(0, 12), m: d.m, x: d.x, y: d.y, dir: d.d | 0, mv: !!d.w, look, pt: typeof d.pt === "string" ? d.pt : "", tr: +d.tr || 0, tc: +d.tc || 0 });
    if (f.el.textContent !== f.n) f.el.textContent = f.n;
    if (d.j !== f.j) { f.j = d.j; f.jt = tNow; }
    if (d.c && d.ci !== f.ci) { // 새 채팅
      f.ci = d.ci; const c = cleanChat(d.c); if (c) { f.bub.textContent = c; f.sayT = tNow + 6; chatLog.push({ n: f.n, c }); if (chatLog.length > 30) chatLog.shift(); if (chatView) chatView();
        if (f.m === P.map) Sound.fx("blip"); else if (!chatView && P.map !== "title") toast(`💬 ${f.n}: ${c}`); }
    }
    if (d.e && d.e !== f.e) { f.e = d.e; f.ec = EMOTES.map(e => e[0]).find(e => d.e.startsWith(e)) || ""; f.et = tNow + 4; if (f.m === P.map) Sound.fx("blip"); }
    // 받은 위치로 부드럽게 따라간다 (너무 멀면 순간이동)
    const dx = f.x - f.rx, dy = f.y - f.ry, dist = Math.hypot(dx, dy);
    if (dist > 4) { f.rx = f.x; f.ry = f.y; } else { const k = Math.min(1, dt * 10); f.rx += dx * k; f.ry += dy * k; f.walk += dist * k; }
    f.moving = f.mv || dist > .05;
    const jt = tNow - f.jt; f.jh = jt >= 0 && jt < .5 ? Math.round(Math.sin(jt / .5 * Math.PI) * 12) : 0;
  }
  for (const id in friends) if (!seen.has(id)) { if (P.map !== "title") toast(`👋 ${josa(String(friends[id].n), "이/가")} 집에 갔어요.`); friends[id].el.remove(); friends[id].bub.remove(); delete friends[id]; }
  tagTick();
  if (tNow - netT > .5) { netT = tNow; updateEmoteBtn(); }
}
// Jack 선생님: 칠판 오른쪽에 오늘 배우는 낱말 그림을 그려 두고 지휘봉으로 콕콕 가리키며 설명한다
const LESSON = ["🍎", "🐶", "⭐", "🎄", "❄️", "🐱"];
function teachAtBoard(x, y) {
  const e = LESSON[Math.floor(tNow / 3) % LESSON.length], ix = x - 27, iy = y - 27;
  cx.globalAlpha = .92; cx.drawImage(iconSprite(e, 12), ix, iy); cx.globalAlpha = 1;
  cx.fillStyle = "#f4f6f0"; cx.fillRect(ix, iy + 13, 12, 1); // 분필 밑줄
  const tap = Math.abs(Math.sin(tNow * 3)), hx = x + 3, hy = y + 4, tx = ix + 6 + Math.round(Math.sin(tNow * .9) * 4), ty = iy + 15 - Math.round(tap * 3), n = 30;
  for (let i = 0; i <= n; i++) { const px = Math.round(hx + (tx - hx) * i / n), py = Math.round(hy + (ty - hy) * i / n); cx.fillStyle = "#3a2430"; cx.fillRect(px - 1, py, 3, 2); cx.fillStyle = "#c98a55"; cx.fillRect(px, py, 1, 1); }
  cx.fillStyle = "#fff"; cx.fillRect(tx - 1, ty - 1, 2, 2);
}
function emoteBubble(c, x, y) {
  cx.fillStyle = "#3a2430"; cx.fillRect(x - 1, y - 1, 18, 17); cx.fillStyle = "#fff"; cx.fillRect(x, y, 16, 15); cx.fillStyle = "#3a2430"; cx.fillRect(x + 6, y + 15, 4, 2); cx.fillStyle = "#fff"; cx.fillRect(x + 7, y + 15, 2, 1);
  cx.drawImage(iconSprite(c, 12), x + 2, y + 2);
}
function drawFriend(f, shadow) {
  const x = Math.round(f.rx * T), y = Math.round(f.ry * T), fr = f.jh ? 1 : f.moving ? [1, 0, 2, 0][Math.floor(f.walk * 2.4) % 4] : 0;
  if (f.pt) { const bx = x - DX[f.dir] * 13, by = y - DY[f.dir] * 10; shadow(bx, by, 9); cx.drawImage(iconSprite(f.pt, 18), bx - 1, by - 3); }
  shadow(x, y, f.jh > 6 ? 7 : 10);
  try { cx.drawImage(charSprite(f.look, f.dir, fr), x, y - 6 - HEADROOM - (fr ? 1 : 0) - f.jh); } catch (e) { }
  if (f.et > tNow && f.ec) emoteBubble(f.ec, x, y - 30 - f.jh);
}
function sendEmote(e) { myEmote.c = e; myEmote.k = (myEmote.k + 1) % 100; myEmote.t = tNow + 4; Net.push(true); }
// 아이들끼리 쓰는 채팅: 40자까지, 나쁜 말은 하트로 가린다
const QUICK = ["안녕!", "같이 놀자!", "여기로 와!", "잡아 봐라~", "기다려 줘!", "고마워!", "사랑해!", "잘 가!"];
const BAD_WORDS = /씨\s*발|시\s*발|ㅅ\s*ㅂ|ㅆ\s*ㅂ|병\s*신|ㅂ\s*ㅅ|개\s*새|새\s*끼|미친|ㅁ\s*ㅊ|존\s*나|ㅈ\s*ㄴ|닥\s*쳐|꺼\s*져|fuck|shit|bitch/gi;
function cleanChat(t) { return String(t || "").replace(/\s+/g, " ").trim().slice(0, 40).replace(BAD_WORDS, m => "♡".repeat(m.replace(/\s/g, "").length)); }
function sendChat(t) {
  const c = cleanChat(t); if (!c) return false;
  myChat.c = c; myChat.k = (myChat.k + 1) % 100; myChat.t = tNow + 6; meBub.textContent = c;
  chatLog.push({ n: ME.name, c, me: 1 }); if (chatLog.length > 30) chatLog.shift(); Net.push(true); Sound.fx("ok"); return true;
}
function chatPanel() {
  return new Promise(res => {
    const p = $("#panel"), cols = portrait() ? 3 : 6; p.classList.remove("hide"); p.classList.add("chat"); // 화면 아래에 작게 띄워서 마을이 보이게
    p.innerHTML = `<h2><div>💬 채팅</div><span></span></h2><div class="chatlog"></div><div class="naming chatrow"></div><div class="grid quick"></div><div class="foot"></div>`;
    p.querySelector("h2 span").textContent = `방 ${Net.room}`; p.querySelector(".foot").textContent = ui("글자를 쓰고 Enter, 또는 아래에서 골라요", "글자를 쓰거나 아래 말을 톡 눌러요");
    const log = p.querySelector(".chatlog");
    const draw = () => {
      if (!chatLog.length) { log.textContent = "아직 이야기가 없어요. 먼저 인사해 볼까요? 👋"; return; }
      log.replaceChildren(...chatLog.slice(-8).map(m => { const d = document.createElement("div"), b = document.createElement("b"); b.textContent = m.n + " "; d.append(b, m.c); if (m.me) d.className = "me"; return d; }));
      log.scrollTop = log.scrollHeight;
    };
    chatView = draw; draw();
    const t = document.createElement("input"), send = document.createElement("button");
    Object.assign(t, { type: "text", maxLength: 40, placeholder: "하고 싶은 말", autocomplete: "off", spellcheck: false, enterKeyHint: "send" }); send.textContent = "보내기";
    const done = () => { nav = null; chatView = null; t.blur(); p.classList.add("hide"); p.classList.remove("chat"); Sound.fx("back"); res(); };
    const go = v => { const magic = saySpell(v); if (sendChat(v)) { t.value = ""; draw(); } if (magic) done(); }; // 주문 이름을 쓰면 마법도 나간다
    send.onclick = () => go(t.value);
    t.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); go(t.value); } else if (e.key === "Escape") done(); });
    p.querySelector(".chatrow").append(t, send);
    const g = p.querySelector(".quick"); g.style.gridTemplateColumns = `repeat(${cols},1fr)`;
    const card = (txt, fn, cls) => { const b = document.createElement("button"); b.className = "card " + (cls || ""); b.textContent = txt; b.onclick = fn; g.append(b); return b; };
    const spells = S.spells.includes(SPELL.id) ? [card("🪄 " + SPELL.name, () => go(SPELL.name), "spell")] : []; // 배운 주문은 단추 하나로 외운다
    const btns = [...spells, ...QUICK.map(q => card(q, () => go(q))), ...EMOTES.map(([e]) => card(e, () => { sendEmote(e); Sound.fx("ok"); done(); }, "emo")), card("닫기", done)];
    setNav(btns, btns.length, done, 0); // 단추는 한 줄로 (옆으로 밀어서 봐요)
  });
}
// ───────── 편지함 (하늘이 방) ─────────
// 같이 놀기에서 같은 방 코드로 들어온 사람끼리 편지를 남기고 읽어요. 편지는 그 방 코드에만 저장돼요
const SEEN_KEY = "quiz-village-letters", LETTER_MAX = 100, LETTER_KEEP = 30;
const LETTER_STICKERS = ["💌", "❤️", "🌟", "🎄", "🌈", "🐶", "🍰", "🎁"];
const LETTER_QUICK = ["사랑해요!", "보고 싶어요!", "같이 놀자!", "오늘도 고마워!", "최고야! 👍", "잘 자~ 🌙"];
const seenLetters = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || []; } catch (e) { return []; } };
function markSeen(id) { const s = seenLetters(); if (s.includes(id)) return; s.push(id); try { localStorage.setItem(SEEN_KEY, JSON.stringify(s.slice(-200))); } catch (e) { } }
const unreadLetters = () => { const s = seenLetters(); return Net.letters.filter(l => l.p !== myPid && !s.includes(l.id)); };
const unreadOthers = () => unreadLetters().filter(l => !toMe(l));
function cleanLetter(t) {
  return String(t || "").replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, LETTER_MAX).replace(BAD_WORDS, m => "♡".repeat(m.replace(/\s/g, "").length));
}
// ───────── 호그와트 가는 길 ─────────
// 마을 맨 위 마법 문(레벨 10부터) → 관문 다섯 개(한 문제씩, 틀리면 마을로) → 호그와트 성(해리 포터의 마지막 퀴즈, 덤블도어 교수님의 선물)
// 도전은 하루에 한 번. 한 번 모두 통과하면 그다음부터는 언제든지 성에 놀러 갈 수 있다
const HOG_LV = 10, HOG_DOOR = [26, 27], HOG_NAMES = "론, 헤르미온느, 해그리드, 맥고나걸 교수님, 스네이프 교수님";
const hogRun = { open: 0, harry: false, asked: new Set() };
const hogS = () => S.hog = S.hog && typeof S.hog === "object" ? S.hog : { day: "", done: false };
const hogOpen = () => hogS().done ? HOG_GATES.length : hogRun.open; // 열린 관문 수
function hogSync() { const r = ROOMS.hogpath; HOG_GATES.forEach((gy, g) => { for (let x = 3; x <= 7; x++) r.solid[gy * r.w + x] = g < hogOpen() ? 0 : 1; }); }
function hogDraw(ents) { // 관문: 닫히면 빛나는 마법 창살, 열리면 양쪽 기둥만
  HOG_GATES.forEach((gy, g) => ents.push({ b: gy * T + 15, f: () => {
    const y = gy * T, open = g < hogOpen(), R = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(a, b, w, h); };
    for (const x of [3 * T - 6, 8 * T - 2]) { R(x, y - 14, 8, 28, "#4a4860"); R(x + 1, y - 13, 6, 26, "#8a88a0"); R(x - 1, y - 18, 10, 5, "#4a4860"); R(x + 2, y - 22, 4, 4, open ? "#8a88a0" : ["#ffd84a", "#ff9a3a"][Math.floor(tNow * 4 + g) % 2]); }
    if (open) return;
    const glow = .55 + Math.sin(tNow * 3 + g) * .2;
    R(3 * T, y - 10, 5 * T, 2, "#3a3848"); R(3 * T, y + 11, 5 * T, 2, "#3a3848");
    for (let x = 3 * T + 3; x < 8 * T; x += 7) { R(x, y - 10, 2, 23, "#3a3848"); R(x + 2, y - 9, 1, 21, "#6a6880"); }
    cx.globalAlpha = glow * .5; R(3 * T, y - 8, 5 * T, 19, ["#b8302a", "#8a5a32", "#6a4a30", "#2f6a45", "#4a3a6a"][g]); cx.globalAlpha = 1;
    cx.drawImage(iconSprite(["♟️", "📚", "🐉", "🐈", "🧪"][g], 14), 5 * T + 1, y - 4 - Math.round(Math.sin(tNow * 2 + g) * 2));
  } }));
}
async function hogEnter() {
  const T0 = "🏰 호그와트 가는 길", h = hogS();
  if (OP()) { // 운영자: 관문을 다 열고 가거나, 날짜 제한 없이 퀴즈를 시험한다
    const r = await ask(T0, "🛠️ 운영자 모드예요.\n어떻게 갈까요?", ["🛠️ 관문 다 열고 가기", "🪄 관문 퀴즈 시험하기", "그만두기"]);
    if (r === 2 || r < 0) return;
    Object.assign(hogRun, { open: r === 0 ? HOG_GATES.length : 0, harry: false }); hogRun.asked.clear();
    hogSync(); Sound.fx("level"); return fade(() => warp("hogpath", 5, 38, 2));
  }
  if (S.lv < HOG_LV) { Sound.fx("bad"); return say(T0, `반짝이는 마법 문이 꼭 닫혀 있어요.\n문에 이렇게 쓰여 있어요.\n'레벨 ${HOG_LV} 이상인 어린 마법사만 지나갈 수 있어요.'`, `지금 ${ME.nick}는 Lv.${S.lv}예요.\n퀴즈를 더 풀어서 레벨 ${HOG_LV}이 되면 다시 와요! 🪄`); }
  if (isNight()) return say(T0, "밤이라 마법 문이 잠들었어요. 쿨쿨…\n아침에 다시 와요!");
  if (tagLive()) { Sound.fx("bad"); return toast("술래잡기 중에는 갈 수 없어요! 🏃"); }
  if (h.done) { if (await ask(T0, "마법 문이 반갑게 반짝여요! ✨\n호그와트 성에 놀러 갈까요?", ["갈래요!", "다음에"]) !== 0) return; }
  else {
    const day = new Date().toDateString();
    if (h.day === day) return say(T0, "오늘 도전은 벌써 했어요.\n마법 문은 하루에 한 번만 열려요.\n내일 다시 도전해요! 🌙");
    if (await ask(T0, `호그와트 성까지 가는 길에는 마법 관문이 5개 있어요!\n${HOG_NAMES}의 퀴즈를 모두 맞혀야 지나갈 수 있어요.\n한 문제라도 틀리면 마을로 돌아오고, 도전은 하루에 한 번뿐이에요.`, ["도전할래요!", "다음에 할래요"]) !== 0) return;
    h.day = day; Object.assign(hogRun, { open: 0, harry: false }); hogRun.asked.clear(); save();
  }
  hogSync(); Sound.fx("level"); await fade(() => warp("hogpath", 5, 38, 2));
  if (!h.done) toast("🪄 첫 번째 관문에서 론이 기다려요!");
}
async function hogFail(q) { // 퀴즈를 틀리면 마을로
  await say(q.name, q.no || "아쉽지만 오늘은 여기까지야.\n내일 다시 도전해!");
  Sound.fx("door"); await fade(() => warp("town", HOG_DOOR[0], 4, 0)); toast("🌙 내일 다시 도전해요!");
}
// 한 번에 맞혀야 하는 퀴즈 (힌트·두 번째 기회 없음). 맞히면 참
async function hogAsk(q, head, count, item) {
  const order = shuffle(item.a.map((_, i) => i)), box = $("#quiz"); box.classList.remove("hide");
  box.innerHTML = `<div class="top"><div class="n"></div></div><div class="q"></div><div class="a"></div><div class="fb"></div>`;
  box.querySelector(".top").prepend(face(q.look)); box.querySelector(".n").textContent = head + "\n";
  const sp = document.createElement("div"); sp.style.color = "#fff"; sp.textContent = count; box.querySelector(".n").append(sp);
  const rd = document.createElement("button"); rd.textContent = ui("🔊 읽어주기 (R)", "🔊 읽어주기"); rd.tabIndex = -1; rd.onmousedown = e => e.preventDefault(); rd.onclick = () => Sound.speak(curQ, false);
  const bs = document.createElement("div"); bs.className = "btns"; bs.append(rd); box.querySelector(".top").append(bs);
  box.querySelector(".q").textContent = item.q; const fb = box.querySelector(".fb");
  curQ = (item.voice || item.q) + ". " + order.map((o, i) => `${i + 1}번, ${item.a[o]}`).join(". "); curEn = false;
  const btns = order.map((o, i) => { const b = document.createElement("button"), t = document.createElement("i"); t.textContent = i + 1; b.append(t, item.a[o]); box.querySelector(".a").append(b); return b; });
  box.okIdx = order.indexOf(0); // 시험용
  const c = await new Promise(r => { setNav(btns, 2, null); nav.num = true; btns.forEach((b, i) => b.onclick = () => r(i)); });
  nav = null; Sound.hush(); btns.forEach(b => { b.disabled = true; b.classList.remove("on"); });
  const good = order[c] === 0;
  if (good) { btns[c].classList.add("ok"); Sound.fx("good"); S.coin += 30; S.exp++; setTimeout(() => Sound.fx("coin"), 380); if (item.done) item.done(); feedback(fb, "딩동댕! 관문 퀴즈 성공! 30원을 벌었어!", item.ex); hud(); }
  else { Sound.fx("bad"); btns[c].classList.add("no"); btns.forEach((b, i) => { if (order[i] === 0) b.classList.add("ok"); }); feedback(fb, "앗, 틀렸어요!", `정답은 '${item.a[0]}'. ${item.ex}`); }
  await wait(450); const b = document.createElement("button"); b.textContent = ui("다음 (Space)", "다음 ▶"); b.style.marginTop = ".6rem"; fb.append(document.createElement("br"), b);
  await new Promise(r => { b.onclick = r; setNav([b], 1, r); }); nav = null; Sound.hush(); curQ = null; box.classList.add("hide");
  if (good) await levelUp();
  return good;
}
function hogItem(q) { // 관문 문제: 반은 그 친구 이야기, 반은 그 친구가 맡은 과목의 어려운 문제
  const L = HOG_QUIZ[q.id].filter(x => !hogRun.asked.has(x[0]));
  if (q.hsub && (Math.random() < .5 || !L.length)) { const n = nextQuiz(q.hsub, 2, hogRun.asked); return { q: n.q, a: n.a, ex: n.ex, voice: n.voice, done: n.done }; }
  const x = pick(L.length ? L : HOG_QUIZ[q.id]); hogRun.asked.add(x[0]); return { q: x[0], a: x[1], ex: x[2] };
}
async function hogTalk(q) {
  q.dir = (P.dir + 2) % 4;
  try {
    const h = hogS();
    if (q.gate !== undefined) {
      if (q.gate < hogOpen()) return await say(q.name, h.done ? pick(q.later) : q.after);
      await say(q.name, q.hi.replace("{call}", ME.call));
      if (!await hogAsk(q, `${q.name}의 관문 퀴즈`, `관문 ${q.gate + 1} / ${HOG_GATES.length}  ★★★`, hogItem(q))) return await hogFail(q);
      hogRun.open = q.gate + 1; hogSync(); Sound.fx("level");
      await say(q.name, q.ok);
      toast(q.gate + 1 < HOG_GATES.length ? `✨ 관문 ${q.gate + 1}이 열렸어요!` : "🏰 모든 관문이 열렸어요! 호그와트 성으로!");
      return;
    }
    if (q.id === "harry") {
      if (h.done) return await say(q.name, pick([`${ME.call}! 빗자루 타는 건 재미있지?\n나도 하늘을 날 때가 제일 좋아!`, "퀴디치 경기 보러 올래?\n골든 스니치는 정말 빨라!", "헤드위그가 편지를 잘 배달하고 있대.\n너희 마을 우체부 아저씨처럼!"]));
      if (hogRun.harry) return await say(q.name, "덤블도어 교수님께 가 봐!\n교수님 식탁 앞에서 기다리고 계셔.");
      await say(q.name, `우와, 관문 다섯 개를 모두 통과했구나!\n나는 해리 포터야. 반가워, ${ME.call}!`, "마지막으로 내 퀴즈를 두 개 맞히면\n덤블도어 교수님께 데려다줄게. 준비됐지?");
      const L = shuffle(HOG_QUIZ.harry.slice());
      for (let k = 0; k < 2; k++) if (!await hogAsk(q, "해리 포터의 마지막 퀴즈", `마지막 퀴즈 ${k + 1} / 2  ★★★`, { q: L[k][0], a: L[k][1], ex: L[k][2] })) return await hogFail(q);
      hogRun.harry = true; Sound.fx("level");
      return await say(q.name, "해냈어! 정말 훌륭한 마법사야! ⚡\n덤블도어 교수님께 가 봐.\n교수님이 너에게 줄 게 있으시대!");
    }
    if (q.id === "flitwick") return await flitwick(q);
    if (q.id === "dumbledore") {
      if (h.done) return await say(q.name, pick([`어서 오렴, ${ME.call}.\n빗자루는 잘 타고 있니?\n높이 날 때는 조심하렴. 허허.`, "지혜로운 마법사는 모르는 것을\n부끄러워하지 않고 배운단다.\n오늘도 퀴즈를 많이 풀었니?", "호그와트의 문은 언제나 열려 있단다.\n또 놀러 오렴."]));
      if (!hogRun.harry) return await say(q.name, "허허, 여기까지 오다니 대단하구나.\n해리의 마지막 퀴즈를 풀고 다시 오렴.");
      h.done = true; S.broom = true; S.coin += 300; save(); hud(); Sound.fx("level");
      await say(q.name, `${ME.call}, 다섯 관문과 해리의 퀴즈까지\n모두 통과한 걸 축하한다.\n너는 정말 지혜롭고 용감한 어린 마법사구나.`,
        "그 상으로 이것을 주마.\n🧹 하늘을 나는 마법 빗자루!\n그리고 용돈 300원도 함께 주마. 허허.",
        `메뉴의 ⚔️ 장비에서 빗자루를 끼면${ui("\n(또는 B 키)", "")}\n마을 하늘을 날 수 있단다. 빼면 내리지.\n집과 나무 위로도 날아갈 수 있지!`,
        "이제 호그와트의 문은 언제나 열려 있단다.\n언제든지 놀러 오렴.");
      toast("🧹 마법 빗자루를 받았어요!");
      return;
    }
  } finally { q.dir = q.face || 0; }
}

// ───────── 다이애건 앨리와 마법 교실 ─────────
// 지팡이 가게(올리밴더)와 퀴디치 용품점에서 지팡이·빗자루를 사고, 지팡이가 있으면 마법 교실에서 주문을 배운다
const myBroom = () => ownedBrooms().find(b => b.id === S.broomSel) || null; // 장비에서 낀 빗자루 (끼면 마을에서 타고 날고, 빼면 내린다)
const broomSpeed = () => (myBroom() || BROOM0).speed;
const hasBroom = () => ownedBrooms().length > 0;
async function magicShop(k) {
  const list = MAGIC.filter(m => m.shop === k.shop), who = k.name, title = k.shop === "wand" ? "🪄 올리밴더 지팡이 가게" : "🧹 퀴디치 용품점"; let i = 0;
  k.dir = (P.dir + 2) % 4; await say(who, k.hi); k.dir = k.face;
  for (;;) {
    i = await grid(title, "💰 " + won(S.coin), list.map(it => ({ icon: itemIcon(it), name: it.name, sub: S.magic.includes(it.id) ? "가지고 있어요" : won(it.price), cls: S.magic.includes(it.id) ? "have" : !canPay(it.price) ? "poor" : "", desc: it.desc })), 2, i);
    if (i < 0) break;
    const it = list[i];
    if (S.magic.includes(it.id)) { await say(who, `${josa(it.name, "은/는")} 벌써 ${ME.nick} 거란다!`); continue; }
    if (!canPay(it.price)) { Sound.fx("bad"); await say(who, `${josa(it.name, "은/는")} ${won(it.price)}이란다.\n${won(it.price - S.coin)}이 더 필요하구나.\n퀴즈를 풀고 다시 오렴!`); continue; }
    if (await ask(who, `${it.name}, ${won(it.price)}이란다.\n${ME.call}, 이걸로 할래?`, ["살래요!", "더 볼래요"]) !== 0) continue;
    spend(it.price); S.magic.push(it.id); if (it.speed) S.broomSel = it.id; if (it.id === "wand") S.hand = "wand"; Sound.fx("buy"); hud(); save(); // 새로 산 건 바로 낀다
    if (it.id === "wand") await say(who, "오호… 지팡이가 너를 골랐구나! ✨\n소중히 다루렴.", "이제 마법 교실에 가면\n플리트윅 교수님께 주문을 배울 수 있단다.");
    else await say(who, `${josa(it.name, "을/를")} 손에 넣었다!\n장비에 바로 끼웠어요. 마을에 나가면 타고 날아요. 슈웅~`);
  }
}
async function flitwick(q) {
  if (S.spells.includes(SPELL.id)) return say(q.name, pick([`'윙가르디움 레비오우사'는 잘 쓰고 있니?\n메뉴의 🪄${ui(" 또는 V 키", "")}로 주문을 외우면\n바로 앞의 친구나 물건이 둥둥 떠오른단다!`, "휙, 톡! 지팡이를 흔드는 것 잊지 말고!\n'레비오-우-사'란다. 허허."]));
  await say(q.name, `반갑구나, ${ME.call}! 나는 주문을 가르치는 플리트윅 교수란다.\n오늘 배울 주문은 물건을 둥둥 띄우는\n'윙가르디움 레비오우사'야!`);
  if (!S.magic.includes("wand") && !OP()) return say(q.name, "그런데 마법 지팡이가 없구나!\n지팡이가 있어야 마법을 배울 수 있단다.", "연회장 오른쪽 문으로 나가면 다이애건 앨리가 있어.\n올리밴더 가게에서 지팡이를 사 오렴!");
  if (await ask(q.name, `수업료는 ${won(SPELL.price)}이란다.\n배워 볼래?`, ["배울래요!", "다음에 할래요"]) !== 0) return say(q.name, "그래, 준비되면 언제든 오렴!");
  if (!canPay(SPELL.price)) { Sound.fx("bad"); return say(q.name, `${won(SPELL.price - S.coin)}이 더 필요하구나.\n퀴즈를 풀고 다시 오렴!`); }
  spend(SPELL.price); Sound.fx("buy"); hud(); save();
  await say(q.name, "좋아! 먼저 지팡이를 휙, 톡! 흔들고…\n주문을 또박또박 말해야 한단다.");
  const OK = "윙가르디움 레비오우사";
  for (;;) {
    const o = shuffle([OK, "윙가르디움 레비오사", "윙가디움 레비오우사", "레비오우사 윙가르디움"]);
    const r = await ask(q.name, "자, 따라 해 보렴! 어느 게 맞는 주문일까?", o, -1);
    if (o[r] === OK) break;
    Sound.fx("bad"); await say(q.name, "아니, 아니! 깃털이 꿈쩍도 안 하는구나.\n'윙가르디움 레비-오-우-사'란다. 다시!");
  }
  S.spells.push(SPELL.id); save(); Sound.speak(OK, false);
  const desk = thingAt(ROOMS.hogclass, 1, 5); if (P.map === "hogclass" && desk) startLevi(desk, 2, 5);
  await wait(900); Sound.fx("level");
  await say(q.name, "훌륭해! 깃털이 둥둥 떠올랐어! ✨\n이제 너도 '윙가르디움 레비오우사'를 쓸 수 있단다.", `메뉴의 🪄 '${OK}'${ui("\n(또는 V 키)", "")}를 누르면 주문을 외워.\n바로 앞에 있는 친구나 물건이 둥둥 떠오를 거야!`);
  toast("🪶 윙가르디움 레비오우사를 배웠어요!");
}
// 주문 이름을 글자로 써서 외우기 (띄어쓰기·느낌표는 상관없어요). 맞으면 참, 비슷하게 틀리면 알려 준다
const SPELL_KEYS = ["윙가르디움레비오우사", "wingardiumleviosa"];
const spellText = v => String(v || "").toLowerCase().replace(/[\s!.~,?'"]/g, "");
function saySpell(v) {
  const k = spellText(v);
  if (SPELL_KEYS.includes(k)) {
    if (!S.spells.includes(SPELL.id)) { Sound.fx("bad"); toast("아직 배우지 않은 주문이에요. 호그와트 마법 교실에서 배워요!"); return false; }
    setTimeout(() => act(castLevi), 150); return true;
  }
  if (S.spells.includes(SPELL.id) && /윙가|레비오|leviosa|wingard/.test(k)) { Sound.fx("bad"); toast("주문이 조금 달라요! '윙가르디움 레비-오-우-사'"); }
  return false;
}
// 메뉴 → 🪄 마법책: 쓸 수 있는 마법 보기, 바로 외우기, 주문을 글자로 써서 외우기
function spellBook() {
  return new Promise(res => {
    const p = $("#panel"), has = S.spells.includes(SPELL.id), wand = S.magic.includes("wand"); p.classList.remove("hide");
    p.innerHTML = `<h2><div>🪄 마법책</div><span></span></h2><div class="spells"></div><div class="naming chatrow"></div><div class="grid quick"></div><div class="foot"></div>`;
    p.querySelector("h2 span").textContent = wand ? "🪄 마법 지팡이 있음" : "지팡이 없음";
    const sp = p.querySelector(".spells"), row = document.createElement("div"), ic = itemIcon({ icon: SPELL.icon }), tx = document.createElement("div");
    row.className = "spell" + (has ? "" : " locked"); tx.innerHTML = "<b></b><br><span></span>";
    tx.querySelector("b").textContent = `${SPELL.name}${has ? "  ✅ 쓸 수 있어요" : "  🔒 아직 못 써요"}`;
    tx.querySelector("span").textContent = has ? "바로 앞의 친구나 물건을 5초 동안 둥둥 띄워요." : `호그와트 마법 교실의 플리트윅 교수님께 ${won(SPELL.price)}에 배워요.${wand ? "" : " (마법 지팡이가 있어야 해요)"}`;
    row.append(ic, tx); sp.append(row);
    p.querySelector(".foot").textContent = has ? `마법 쓰는 법: ${ui("V 키를 누르거나, ", "")}위 칸이나 채팅창에 주문 이름을 쓰면 마법이 나가요!` : "주문을 배우면 여기에서 마법을 쓸 수 있어요.";
    const done = v => { nav = null; t.blur(); p.classList.add("hide"); res(v); };
    const t = document.createElement("input"), go = document.createElement("button");
    Object.assign(t, { type: "text", maxLength: 30, placeholder: "주문을 써 보세요", autocomplete: "off", spellcheck: false, enterKeyHint: "go" }); go.textContent = "외우기";
    const cast = () => { if (saySpell(t.value)) done(true); else if (!S.spells.includes(SPELL.id) || !/윙가|레비오|leviosa|wingard/.test(spellText(t.value))) { Sound.fx("bad"); toast(t.value.trim() ? "그런 주문은 마법책에 없어요!" : "주문 이름을 써 주세요"); } };
    go.onclick = cast; t.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); cast(); } else if (e.key === "Escape") done(false); });
    if (has) p.querySelector(".chatrow").append(t, go);
    const g = p.querySelector(".quick"), btns = [], card = (txt, fn) => { const b = document.createElement("button"); b.className = "card"; b.textContent = txt; b.onclick = fn; g.append(b); btns.push(b); return b; };
    if (has) card("🪄 지금 외우기", () => { done(true); setTimeout(() => act(castLevi), 150); });
    card("닫기", () => { Sound.fx("back"); done(false); });
    g.style.gridTemplateColumns = `repeat(${btns.length},1fr)`; setNav(btns, btns.length, () => { Sound.fx("back"); done(false); }, 0);
  });
}
// 둥둥 띄우기: 한 번에 하나, 5초 동안
const levi = { o: null, t: -9 };
function lift(o) {
  if (!o || o !== levi.o) return 0; const a = tNow - levi.t; if (a < 0 || a > 5) return 0;
  const e = a < .6 ? a / .6 : a > 4.4 ? (5 - a) / .6 : 1; return Math.round(e * (14 + Math.sin(a * 4) * 2));
}
function startLevi(o, x, y) { Object.assign(levi, { o, t: tNow }); for (let i = 0; i < 8; i++) hearts.push({ x: x + Math.sin(i * 2.3) * .5, y: y - .2, t: tNow + i * .45, c: "✨", k: i }); }
function leviPick() { // 바로 앞 친구나 물건 → 없으면 펫 → 없으면 나
  const t = target();
  if (t && t.p) { const q = t.p; return [q, q.folk ? q.px : q.x, q.folk ? q.py : q.y, q.name]; }
  if (t && P.map === "town" && !t.h) { let best = null, bd = 24; for (const p of town.props) { const w = p.bigTree || p.fountain || p.portal ? 16 : 8, d = Math.hypot(p.x + w - (t.x * T + 8), p.base - 8 - (t.y * T + 8)); if (d < bd) { bd = d; best = p; } } if (best) return [best, t.x, t.y, t.name]; }
  if (t && inRoom()) { const th = thingAt(room(), t.x, t.y); if (th && th.img) return [th, t.x, t.y, t.name]; }
  if (S.pet && itemOf(S.pet)) return [pet, pet.px, pet.py, itemOf(S.pet).name];
  return [P, P.px, P.py, ME.name];
}
function castLevi() {
  if (!S.spells.includes(SPELL.id)) return;
  if (!S.magic.includes("wand") && !OP()) { Sound.fx("bad"); return toast("마법 지팡이가 있어야 주문을 쓸 수 있어요!"); }
  if (S.hand !== "wand" && !OP()) { Sound.fx("bad"); return toast("마법 지팡이를 손에 들어야 해요! 메뉴의 ⚔️ 장비에서 들어요"); }
  if (tNow - levi.t < 1.2) return; // 연달아 누르면 잠깐 기다렸다가, 새로 외우면 새 대상이 떠오른다
  const [o, x, y, name] = leviPick(); startLevi(o, x, y);
  Sound.fx("ok"); Sound.speak("윙가르디움 레비오우사", false); toast(`🪄 윙가르디움 레비오우사! ${josa(name || "물건", "이/가")} 둥둥~`);
}

// ───────── 장비 (RPG처럼 칸마다 골라 끼기) ─────────
// 모자·옷·신발(왼쪽), 손·마법 장비·펫(오른쪽). 가방의 '장비' 탭에서도 바로 끼고 뺄 수 있다
const BROOM0 = { id: "oldbroom", name: "덤블도어의 빗자루", icon: "🧹", speed: 1.5, color: "#8a5a32", desc: "호그와트 관문을 모두 통과하고 덤블도어 교수님께 받은 빗자루." };
const GEAR = [
  { id: "hat", icon: "🎩", name: "모자", where: "모자·옷 가게", list: () => ALL.filter(it => it.type === "hat" && !it.shoes && S.own.includes(it.id)), cur: () => S.hat, set: v => { S.hat = v; } },
  { id: "hand", icon: "🪄", name: "손", where: "다이애건 앨리의 올리밴더 가게", list: () => MAGIC.filter(m => m.shop === "wand" && S.magic.includes(m.id)), cur: () => S.hand && S.magic.includes(S.hand) ? S.hand : null, set: v => { S.hand = v || ""; } },
  { id: "cloth", icon: "👕", name: "옷", where: "모자·옷 가게", list: () => S.clothes.map(id => OUTFITS.find(o => o.id === id)).filter(Boolean), cur: () => S.outfit || null, set: v => { S.outfit = v; }, none: "원래 옷" },
  { id: "magic", icon: "🧹", name: "마법 장비", where: "덤블도어 교수님의 선물이나 다이애건 앨리의 퀴디치 용품점", list: () => ownedBrooms(), cur: () => (myBroom() || {}).id || null, set: v => { if (S.broomSel) S.lastBroom = S.broomSel; S.broomSel = v || ""; } },
  { id: "feet", icon: "👟", name: "신발", where: "모자·옷 가게의 번개 운동화", list: () => ALL.filter(it => it.shoes && S.own.includes(it.id)), cur: () => S.shoes && S.own.includes("shoes") ? "shoes" : null, set: v => { S.shoes = !!v; } },
  { id: "pet", icon: "🐾", name: "펫", where: "펫 가게", list: () => ALL.filter(it => it.type === "pet" && S.own.includes(it.id)), cur: () => S.pet, set: v => { S.pet = v; Object.assign(pet, { px: P.px, py: P.py }); } },
];
const ownedBrooms = () => [...(S.broom ? [BROOM0] : []), ...MAGIC.filter(m => m.speed && S.magic.includes(m.id))];
const gearPic = (g, it) => g.id === "cloth" ? outfitPic(it.id) : itemIcon(it);
const gearOf = it => GEAR.find(g => g.list().some(x => x.id === it.id));
function setGear(g, v) {
  const prev = g.cur();
  if (g.id === "magic" && !v && flying) { flying = false; const ok = roomy(P.px, P.py); flying = true; if (!ok) { Sound.fx("bad"); toast("여기는 내릴 수 없어요. 빈 땅 위에서 빗자루를 빼요!"); return false; } } // 집·나무 위에서는 못 내린다
  g.set(v); save(); if (Net.room) Net.push(true);
  if (g.id === "magic" && prev !== v) return syncBroom(true), "quiet";
  return true;
}
function gearDoll() { // 가운데 내 모습: 장비를 낀 그대로
  const [c, g] = mk(40, 40), b = myBroom(), pt = S.pet && itemOf(S.pet);
  if (b && GEAR[3].cur()) { for (let i = 0; i < 26; i++) { g.fillStyle = b.color || "#8a5a32"; g.fillRect(6 + i, 34 - Math.round(i * .5), 1, 2); } for (let j = 0; j < 6; j++) { g.fillStyle = j % 2 ? "#e0b050" : "#c8903a"; g.fillRect(1 + j, 34 + (j % 3) - 1, 1, 4); } }
  g.drawImage(charSprite(myLook(), 0, 0), 12, 11 - HEADROOM + 2);
  if (pt) g.drawImage(iconSprite(pt.icon, 11), 28, 28);
  c.className = "doll"; return c;
}
async function equipPanel() {
  let i = 0;
  for (;;) {
    const picked = await new Promise(res => {
      const p = $("#panel"); p.classList.remove("hide");
      p.innerHTML = `<h2><div>⚔️ 장비</div><span></span></h2><div class="gear"><div class="gcol L"></div><div class="gmid"></div><div class="gcol R"></div></div><div class="grid quick"></div><div class="foot"></div>`;
      p.querySelector("h2 span").textContent = `낀 장비 ${GEAR.filter(g => g.cur()).length} / ${GEAR.length}`;
      const mid = p.querySelector(".gmid"), st = document.createElement("div"), b = myBroom(); mid.append(gearDoll(), st); st.className = "gstat";
      st.textContent = [`👟 달리기: ${S.shoes && S.own.includes("shoes") ? "번개처럼 빨라요" : "보통"}`, `🧹 날기: ${b ? b.speed + "배 빠르기" : "못 해요"}`, `🪄 마법: ${GEAR[1].cur() ? S.spells.length ? "주문 " + S.spells.length + "개" : "아직 안 배웠어요" : "지팡이를 안 들었어요"}`].join("\n");
      const btns = [], done = v => { nav = null; res(v); };
      GEAR.forEach((g, k) => {
        const it = g.list().find(x => x.id === g.cur()), bt = document.createElement("button"), s = document.createElement("small");
        bt.className = "card slot" + (it ? " have" : ""); bt.append(it ? gearPic(g, it) : itemIcon({ icon: g.icon }));
        const nm = document.createElement("span"); nm.textContent = it ? it.name : g.id === "cloth" ? "원래 옷" : "비어 있어요"; s.textContent = g.name;
        bt.append(s, nm); if (!it && g.id !== "cloth") bt.classList.add("empty"); bt.onclick = () => done(k);
        p.querySelector(k % 2 ? ".gcol.R" : ".gcol.L").append(bt); btns.push(bt);
      });
      const q = p.querySelector(".quick"), x = document.createElement("button"); x.className = "card"; x.textContent = "닫기"; x.onclick = () => done(-1); q.append(x); btns.push(x);
      p.querySelector(".foot").textContent = ui("칸을 고르고 Space, X 키를 누르면 닫혀요", "칸을 눌러서 장비를 골라 껴요");
      setNav(btns, 2, () => done(-1), i); nav.onfocus = k => { const g = GEAR[k]; p.querySelector(".foot").textContent = g ? `${g.icon} ${g.name}: ${g.list().length ? `가진 것 ${g.list().length}개 중에서 골라요` : `아직 없어요. ${g.where}에서 구할 수 있어요`}` : "장비 창을 닫아요"; };
    });
    if (picked < 0) { Sound.fx("back"); $("#panel").classList.add("hide"); return; }
    i = picked; const g = GEAR[picked], L = g.list();
    if (!L.length) { Sound.fx("bad"); $("#panel").classList.add("hide"); await say("⚔️ 장비", `아직 ${g.name} 칸에 낄 장비가 없어요.\n${g.where}에서 구할 수 있어요!`); continue; }
    const opts = [null, ...L], cur = g.cur();
    const k = await grid(`${g.icon} ${g.name}`, `${L.length}개`, opts.map(it => ({ icon: it ? gearPic(g, it) : itemIcon({ icon: g.id === "cloth" ? "👕" : "✖️" }), name: it ? it.name : g.none || "빼기", sub: (it ? it.id : null) === cur ? "끼고 있어요" : "", cls: (it ? it.id : null) === cur ? "have" : "", desc: it ? it.desc || "" : g.id === "cloth" ? "처음 입던 옷으로 갈아입어요." : "이 칸을 비워요." })), 4, Math.max(0, opts.findIndex(it => (it ? it.id : null) === cur)));
    if (k < 0) continue;
    const v = opts[k] ? opts[k].id : null; if (v === cur) continue;
    const r = setGear(g, v); if (!r) continue; if (r === "quiet") continue; Sound.fx("buy"); toast(v ? `${g.icon} ${josa(opts[k].name, "을/를")} 꼈어요!` : `${g.icon} ${g.name} 칸을 비웠어요`);
  }
}
// ───────── 도감 (물건·작물·물고기) ─────────
async function dexMenu() {
  let i = 0;
  for (;;) {
    const D = [["📦", "물건 도감", `${S.own.length} / ${ALL.length}`, "가게에서 모은 물건을 봐요"], ["🌱", "작물 도감", `${CROPS.filter(c => S.cropBook[c.id]).length} / ${CROPS.length}`, "텃밭에서 키운 작물을 봐요"], ["🐟", "물고기 도감", `${FISH.filter(f => S.fish[f.id]).length} / ${FISH.length}`, "연못에서 낚은 물고기를 봐요"]];
    i = await grid("📖 도감", "", D.map(([e, n, c, d]) => ({ icon: itemIcon({ icon: e }), name: n, sub: c, desc: d })), 3, i);
    if (i < 0) return;
    if (i === 0) await itemDex(); else if (i === 1) await cropBookPanel(); else await fishDex();
  }
}

function itemDex() { return grid("📦 물건 도감", `${S.own.length} / ${ALL.length}`, ALL.map(it => { const o = S.own.includes(it.id); return { icon: itemIcon(it), name: o ? it.name : "? ? ?", cls: o ? "" : "unknown", desc: o ? it.desc : "아직 만나지 못했어요." }; }), 7); }
function fishDex() { return grid("🐟 물고기 도감", `${FISH.filter(f => S.fish[f.id]).length} / ${FISH.length}`, FISH.map(f => { const n = S.fish[f.id] || 0; return { icon: itemIcon({ icon: f.icon }), name: n ? f.name : "? ? ?", sub: n ? `${n}번 낚음` : "", cls: n ? "" : "unknown", desc: n ? f.say : "연못에서 낚시를 해 봐요!" }; }), 5); }
// ───────── 마법 빗자루 ─────────
// 마을에서만 탈 수 있다. 타고 있으면 집·나무·연못 위로도 날아가고 조금 더 빠르다. 내릴 때는 빈 땅 위에서
let flying = false;
function syncBroom(say) { // 빗자루를 끼고 있으면 마을에서는 타고, 아니면 내린다
  const want = !!myBroom() && P.map === "town" && !tagLive();
  if (want && !flying) { flying = true; if (say) { Sound.fx("level"); toast(`🧹 ${josa(myBroom().name, "을/를")} 타고 슝~ 하늘을 날아요!`); } }
  else if (!want && flying) { flying = false; if (say) { Sound.fx("jump"); toast("🧹 사뿐히 내렸어요"); } }
  else if (say && myBroom() && P.map !== "town") { Sound.fx("buy"); toast(`🧹 ${josa(myBroom().name, "을/를")} 꼈어요! 마을에 나가면 타고 날아요`); }
  else if (say && myBroom() && tagLive()) { Sound.fx("bad"); toast("술래잡기 중에는 빗자루를 탈 수 없어요! 🏃"); }
  else if (say && myBroom() && flying) { Sound.fx("buy"); toast(`🧹 ${josa(myBroom().name, "으로/로")} 바꿔 탔어요!`); }
}
function toggleBroom() { // B 키: 빗자루 끼기(타기)·빼기(내리기)
  if (!hasBroom()) return;
  const g = GEAR.find(g => g.id === "magic");
  if (myBroom()) setGear(g, null); else setGear(g, (S.lastBroom && ownedBrooms().find(b => b.id === S.lastBroom) || ownedBrooms().sort((a, b) => b.speed - a.speed)[0]).id);
}
function drawBroom(x, y, lift) { // 발밑의 빗자루
  const R = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(a, b, w, h); }, by = y + 11 - lift, s = P.dir === 1 ? -1 : 1, bx = x + 8;
  const m = myBroom() || {};
  for (let i = -10; i <= 7; i++) R(bx + i * s, by + (i > 4 ? -1 : 0), 1, 2, m.color || "#8a5a32");
  if (m.gold) R(bx + 5 * s, by - 2, 1, 4, "#ffd84a");
  for (let j = 0; j < 7; j++) R(bx + (-11 - j) * s, by - 2 + (j % 3), 1, 5 - (j % 2), j % 2 ? (m.gold ? "#ffb030" : "#e0b050") : (m.gold ? "#e06020" : "#c8903a"));
}

// ───────── 광장 트리 쪽지 (크리스마스 카드) ─────────
// 같이 놀기 방에 들어온 사람끼리 트리에 카드를 달고, 서로 읽어요. 카드는 그 방 코드에만 저장돼요
const CARD_MAX = 60, CARD_KEEP = 40;
const CARD_LOOKS = [ // [이름, 그림, 종류]
  ["빨간 산타 카드", "🎅", "red"], ["초록 트리 카드", "🎄", "green"], ["파란 눈꽃 카드", "❄️", "blue"], ["금빛 별 카드", "⭐", "gold"]];
const CARD_QUICK = ["메리 크리스마스! 🎄", "새해 복 많이 받으세요!", "사랑해요! ❤️", "올해도 고마워요!", "소원: ", "같이 또 놀자!"];
function cardEl(l) { // 카드 한 장 (읽기·미리보기 같이 쓴다)
  const [, pic, k] = CARD_LOOKS[l.d] || CARD_LOOKS[0], d = l.t ? new Date(l.t) : null;
  const e = document.createElement("div"); e.className = "xcard " + k;
  e.innerHTML = `<div class="corner a"></div><div class="corner b"></div><div class="ttl">Merry Christmas</div><div class="pic"></div><div class="msg"></div><div class="who"></div>`;
  e.querySelector(".corner.a").textContent = e.querySelector(".corner.b").textContent = k === "blue" ? "❄️" : k === "gold" ? "✨" : "🎀";
  e.querySelector(".pic").textContent = pic; e.querySelector(".msg").textContent = l.c || "";
  e.querySelector(".who").textContent = `— ${l.n || "누군가"}${d ? ` · ${d.getMonth() + 1}월 ${d.getDate()}일` : ""}`;
  return e;
}
async function treeCards() {
  const T0 = "🎄 크리스마스 트리";
  if (!Net.room) return say(T0, pick(["우와, 마을에서 제일 큰 크리스마스 트리!\n꼭대기 별이 반짝반짝 빛나요. ⭐", "알록달록 전구가 깜빡깜빡!\n트리 아래 선물 상자에는 뭐가 들었을까?"]), "같이 놀기에서 방 코드로 들어가면\n트리에 크리스마스 카드를 달 수 있어요!\n같은 방 사람들은 모두 카드를 읽을 수 있어요.");
  if (!await netReady()) return say(T0, NET_HELP());
  for (;;) {
    const L = Net.cards;
    const r = await ask(T0, L.length ? `트리에 크리스마스 카드가 ${L.length}장 달려 있어요! 🎁` : "트리에 아직 카드가 없어요.\n첫 크리스마스 카드를 달아 볼까요?", ["📖 카드 읽기", "✏️ 카드 달기", "닫기"]);
    if (r === 0) { if (L.length) await readCards(); else await say(T0, "아직 달린 카드가 없어요.\n같은 방 친구가 카드를 달면 여기서 읽을 수 있어요!"); }
    else if (r === 1) await writeCard();
    else return;
  }
}
function readCards() {
  return new Promise(res => {
    const p = $("#panel"); let i = 0;
    const show = () => {
      const L = Net.cards.slice().reverse(); if (!L.length) return close();
      i = Math.max(0, Math.min(i, L.length - 1)); const l = L[i];
      p.classList.remove("hide");
      p.innerHTML = `<h2><div>🎄 트리 카드</div><span></span></h2><div class="cardwrap"></div><div class="grid quick"></div>`;
      p.querySelector("h2 span").textContent = `${L.length}장 중 ${i + 1}번째`;
      p.querySelector(".cardwrap").append(cardEl(l));
      const g = p.querySelector(".quick"), btns = [], card = (t, fn) => { const b = document.createElement("button"); b.className = "card"; b.textContent = t; b.onclick = fn; g.append(b); btns.push(b); return b; };
      card("◀ 새 카드", () => { Sound.fx("move"); i--; show(); }).disabled = i === 0;
      card("옛 카드 ▶", () => { Sound.fx("move"); i++; show(); }).disabled = i >= L.length - 1;
      card("🔊 읽어 줘", () => Sound.speak(`${l.n}의 카드. ${l.c}`));
      card("🗑️ 떼기", async () => {
        nav = null; p.classList.add("hide");
        if (await ask("🗑️ 카드 떼기", "이 카드를 트리에서 뗄까요?\n같은 방 사람들 모두에게서 사라져요.", ["뗄래요", "그냥 둘래요"], 1) === 0) { if (await Net.delCard(l.id)) { Sound.fx("toss"); toast("카드를 뗐어요"); } else toast("인터넷 연결을 확인해 주세요"); }
        show();
      });
      card("닫기", close);
      const cols = portrait() ? 3 : 5; g.style.gridTemplateColumns = `repeat(${cols},1fr)`;
      setNav(btns, cols, close, btns.findIndex(b => !b.disabled));
    };
    const close = () => { nav = null; p.classList.add("hide"); Sound.fx("back"); res(); };
    show();
  });
}
function writeCard() {
  return new Promise(res => {
    const p = $("#panel"); p.classList.remove("hide"); let d = 0;
    p.innerHTML = `<h2><div>✏️ 크리스마스 카드 쓰기</div><span></span></h2><div class="cardrow"><div class="cardwrap"></div><div class="side"><textarea></textarea><div class="grid quick looks"></div><div class="grid quick words"></div></div></div><div class="grid quick acts"></div><div class="foot"></div>`;
    p.querySelector("h2 span").textContent = `방 ${Net.room}`;
    p.querySelector(".foot").textContent = `트리에 달면 같은 방 사람들이 모두 읽을 수 있어요. (${CARD_MAX}자까지)`;
    const t = p.querySelector("textarea"), wrap = p.querySelector(".cardwrap"), btns = [];
    Object.assign(t, { maxLength: CARD_MAX, placeholder: "카드에 쓸 말", spellcheck: false, rows: 2 });
    const preview = () => wrap.replaceChildren(cardEl({ n: ME.name, c: t.value || "…", d, t: Net.now() }));
    t.addEventListener("input", preview); t.addEventListener("keydown", e => e.stopPropagation());
    const card = (box, txt, fn, cls) => { const b = document.createElement("button"); b.className = "card " + (cls || ""); b.textContent = txt; b.onclick = fn; p.querySelector(box).append(b); btns.push(b); return b; };
    CARD_LOOKS.forEach(([nm, pic], k) => card(".looks", pic, () => { d = k; Sound.fx("ok"); preview(); }, "emo").title = nm);
    CARD_QUICK.forEach(w => card(".words", w, () => { t.value = (t.value ? t.value.replace(/\s*$/, " ") + w : w).slice(0, CARD_MAX); Sound.fx("ok"); preview(); if (w === "소원: ") t.focus(); }));
    const done = v => { nav = null; t.blur(); p.classList.add("hide"); res(v); };
    let sending = false;
    const send = card(".acts", "🎄 트리에 달기", async () => {
      const c = cleanLetter(t.value).slice(0, CARD_MAX); if (!c || c === "소원:") { Sound.fx("bad"); toast("카드에 쓸 말을 써 주세요"); t.focus(); return; }
      if (sending) return; sending = true; send.textContent = "다는 중…";
      const ok = await Net.sendCard({ n: ME.name.slice(0, 12), c, d });
      sending = false; send.textContent = "🎄 트리에 달기";
      if (!ok) { Sound.fx("bad"); p.querySelector(".foot").textContent = Net.status !== "on" ? "카드를 달지 못했어요. " + NET_HELP().replace(/\n/g, " ") : "카드를 달지 못했어요. 조금 있다가 다시 해 봐요."; return; }
      Sound.fx("mail"); toast("🎄 트리에 크리스마스 카드를 달았어요!");
      const L = Net.cards; for (const old of L.slice(0, Math.max(0, L.length - CARD_KEEP))) Net.delCard(old.id); // 너무 많으면 오래된 것부터 뗀다
      done(true);
    });
    card(".acts", "그만두기", () => { Sound.fx("back"); done(false); });
    p.querySelector(".looks").style.gridTemplateColumns = "repeat(4,1fr)";
    p.querySelector(".words").style.gridTemplateColumns = "repeat(3,1fr)";
    p.querySelector(".acts").style.gridTemplateColumns = "repeat(2,1fr)";
    preview(); setNav(btns, 4, () => done(false), btns.indexOf(send)); t.focus();
  });
}
// 같은 방에서 새 카드가 달리면 알려 준다
let cardRoom = "", cardN = -1;
setInterval(() => {
  if (!Net.room || Net.status !== "on" || P.map === "title") { if (!Net.room) cardRoom = ""; return; }
  const L = Net.cards, n = L.length;
  if (cardRoom !== Net.room) { cardRoom = Net.room; cardN = n; return; }
  if (n > cardN && L[n - 1].p !== myPid) toast(`🎄 ${josa(L[n - 1].n || "누군가", "이/가")} 광장 트리에 크리스마스 카드를 달았어요!`);
  cardN = n;
}, 1500);
async function letterBox() {
  if (!Net.room) return say("💌 편지함", "같이 놀기에서 방 코드로 들어가면\n가족과 친구가 여기에 편지를 남길 수 있어요!", "메뉴 → 👫 같이 놀기에서 방 코드를 넣어 보세요.\n같은 방 코드로 들어온 사람은 모두 편지를 읽을 수 있어요.");
  if (!await netReady()) return say("💌 편지함", NET_HELP());
  for (;;) {
    const L = Net.letters, nNew = unreadLetters().length;
    const r = await ask("💌 편지함", L.length ? `${Net.room} 방 편지함에 편지가 ${L.length}통 있어요.${nNew ? `\n읽지 않은 편지가 ${nNew}통 있어요! 💌` : ""}` : `${Net.room} 방 편지함이 비어 있어요.\n첫 편지를 써 볼까요?`, ["📖 편지 읽기", "✏️ 편지 쓰기", "닫기"]);
    if (r === 0) { if (L.length) await readLetters(); else await say("💌 편지함", "아직 편지가 없어요.\n같은 방 친구가 편지를 쓰면 여기에 와요!"); }
    else if (r === 1) await writeLetter();
    else return;
  }
}
function readLetters() {
  return new Promise(res => {
    const p = $("#panel"); let i = -1;
    const show = () => {
      const L = Net.letters.slice().reverse(); // 새 편지부터
      if (!L.length) return close();
      if (i < 0) { const un = unreadLetters(); i = un.length ? L.findIndex(l => l.id === un[un.length - 1].id) : 0; } // 읽지 않은 편지가 있으면 그것부터
      i = Math.max(0, Math.min(i, L.length - 1));
      const l = L[i], fresh = !seenLetters().includes(l.id) && l.p !== myPid; markSeen(l.id);
      const d = l.t ? new Date(l.t) : null, when = d ? `${d.getMonth() + 1}월 ${d.getDate()}일` : "";
      p.classList.remove("hide");
      p.innerHTML = `<h2><div>💌 편지</div><span></span></h2><div class="letter"><div class="stk"></div><div class="body"></div><div class="from"></div></div><div class="grid quick"></div>`;
      p.querySelector("h2 span").textContent = `${L.length}통 중 ${i + 1}번째${fresh ? " · 새 편지!" : ""}`;
      p.querySelector(".stk").textContent = l.s || "💌"; p.querySelector(".body").textContent = l.c;
      p.querySelector(".from").textContent = `${l.to ? `${l.to}에게 · ` : ""}— ${l.n || "누군가"}${l.p === myPid ? " (내가 쓴 편지)" : ""}${when ? " · " + when : ""}`;
      const g = p.querySelector(".quick"), btns = [], card = (t, fn) => { const b = document.createElement("button"); b.className = "card"; b.textContent = t; b.onclick = fn; g.append(b); btns.push(b); return b; };
      card("◀ 새 편지", () => { Sound.fx("move"); i--; show(); }).disabled = i === 0;
      card("옛 편지 ▶", () => { Sound.fx("move"); i++; show(); }).disabled = i >= L.length - 1;
      card("🔊 읽어 줘", () => Sound.speak(`${l.n}의 편지. ${l.c}`));
      if (l.p !== myPid && l.n) card("✏️ 답장", async () => { nav = null; p.classList.add("hide"); await writeLetter(l.n); show(); });
      card("🗑️ 버리기", async () => {
        nav = null; p.classList.add("hide");
        if (await ask("🗑️ 편지 버리기", "이 편지를 버릴까요?\n같은 방 사람들 모두에게서 사라져요.", ["버릴래요", "그냥 둘래요"], 1) === 0) {
          if (await Net.delLetter(l.id)) { Sound.fx("toss"); toast("편지를 버렸어요"); } else toast("인터넷 연결을 확인해 주세요");
        }
        show();
      });
      card("닫기", close);
      const cols = portrait() ? 3 : btns.length; g.style.gridTemplateColumns = `repeat(${cols},1fr)`;
      setNav(btns, cols, close, btns.findIndex(b => !b.disabled));
      if (fresh) Sound.speak(`${l.n}의 편지. ${l.c}`);
    };
    const close = () => { nav = null; p.classList.add("hide"); Sound.fx("back"); res(); };
    show();
  });
}
function writeLetter(pre) {
  return new Promise(res => {
    const p = $("#panel"); p.classList.remove("hide"); let stk = LETTER_STICKERS[0];
    p.innerHTML = `<h2><div>✏️ 편지 쓰기</div><span></span></h2><div class="letter write"><div class="stk"></div><textarea></textarea></div><div class="tobox"><span>받는 사람</span><input class="to"></div><div class="grid quick tos"></div><div class="grid quick stks"></div><div class="grid quick words"></div><div class="grid quick acts"></div><div class="foot"></div>`;
    p.querySelector("h2 span").textContent = `방 ${Net.room}`;
    p.querySelector(".foot").textContent = `같은 방 코드로 들어온 사람은 모두 읽을 수 있어요. (${LETTER_MAX}자까지)`;
    const t = p.querySelector("textarea"), sk = p.querySelector(".stk"), to = p.querySelector("input.to"), btns = [];
    Object.assign(to, { maxLength: 12, placeholder: "비워 두면 모두에게", autocomplete: "off", spellcheck: false, value: pre || "" });
    Object.assign(t, { maxLength: LETTER_MAX, placeholder: "하고 싶은 말을 써 보세요", spellcheck: false, rows: 3 }); sk.textContent = stk;
    const card = (box, txt, fn, cls) => { const b = document.createElement("button"); b.className = "card " + (cls || ""); b.textContent = txt; b.onclick = fn; p.querySelector(box).append(b); btns.push(b); return b; };
    LETTER_STICKERS.forEach(e => card(".stks", e, () => { stk = e; sk.textContent = e; Sound.fx("ok"); }, "emo"));
    const names = [...new Set([...Net.list().map(q => q.n), ...Net.letters.map(l => l.n)].filter(n => n && n !== ME.name))].slice(0, 5);
    card(".tos", "👫 모두에게", () => { to.value = ""; Sound.fx("ok"); });
    names.forEach(n => card(".tos", "💌 " + n, () => { to.value = n; Sound.fx("ok"); }));
    to.addEventListener("keydown", e => e.stopPropagation());
    LETTER_QUICK.forEach(w => card(".words", w, () => { const v = t.value ? t.value.replace(/\s*$/, " ") + w : w; t.value = v.slice(0, LETTER_MAX); Sound.fx("ok"); }));
    const done = v => { nav = null; t.blur(); p.classList.add("hide"); res(v); };
    let sending = false;
    const send = card(".acts", "💌 보내기", async () => {
      const c = cleanLetter(t.value); if (!c) { Sound.fx("bad"); toast("편지 내용을 써 주세요"); t.focus(); return; }
      if (sending) return; sending = true; send.textContent = "보내는 중…";
      const who = to.value.replace(/\s+/g, " ").trim().slice(0, 12), ok = await Net.sendLetter({ n: ME.name.slice(0, 12), c, s: stk, ...(who ? { to: who } : {}) });
      sending = false; send.textContent = "💌 보내기";
      if (!ok) { Sound.fx("bad"); p.querySelector(".foot").textContent = Net.status !== "on" ? "편지를 보내지 못했어요. " + NET_HELP().replace(/\n/g, " ") : "편지를 보내지 못했어요. 조금 있다가 다시 보내 봐요."; return; }
      Sound.fx("mail"); toast(who ? `💌 ${who}에게 편지를 보냈어요! 우체부 아저씨가 전해 줄 거예요` : "💌 편지를 보냈어요!");
      const L = Net.letters; for (const old of L.slice(0, Math.max(0, L.length - LETTER_KEEP))) Net.delLetter(old.id); // 너무 많으면 오래된 편지부터 정리
      done(true);
    });
    card(".acts", "그만두기", () => { Sound.fx("back"); done(false); });
    p.querySelector(".stks").style.gridTemplateColumns = "repeat(8,1fr)";
    p.querySelector(".tos").style.gridTemplateColumns = `repeat(${Math.min(6, names.length + 1)},1fr)`;
    p.querySelector(".words").style.gridTemplateColumns = `repeat(${portrait() ? 3 : 6},1fr)`;
    p.querySelector(".acts").style.gridTemplateColumns = "repeat(2,1fr)";
    setNav(btns, 8, () => done(false), btns.indexOf(send)); t.focus();
  });
}
// 같은 방에서 새 편지가 오면 알려 준다
let letterRoom = "", letterSeenN = -1;
setInterval(() => {
  if (!Net.room || Net.status !== "on" || P.map === "title") { if (!Net.room) letterRoom = ""; return; }
  const n = unreadOthers().length;
  if (letterRoom !== Net.room) { letterRoom = Net.room; letterSeenN = n; if (n) toast(`💌 읽지 않은 편지가 ${n}통 있어요! 내 방 편지함을 열어 봐요`); return; }
  if (n > letterSeenN) toast("💌 새 편지가 왔어요! 내 방 편지함을 열어 봐요");
  letterSeenN = n;
}, 1500);
function askCode(box, cur) {
  return new Promise(res => {
    const t = document.createElement("input"), ok = document.createElement("button"), x = document.createElement("button");
    Object.assign(t, { type: "text", maxLength: 12, value: cur || "", placeholder: "예: IAN123", autocomplete: "off", spellcheck: false, enterKeyHint: "done", autocapitalize: "characters" });
    const done = v => { nav = null; t.blur(); Sound.fx(v ? "ok" : "back"); res(v); };
    ok.textContent = "들어가기"; x.textContent = "그만두기";
    ok.onclick = () => { const v = t.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (v.length < 4) { Sound.fx("bad"); toast("영어와 숫자로 4글자 이상 써 주세요"); t.focus(); return; } done(v); };
    x.onclick = () => done(null);
    t.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); ok.click(); } });
    box.replaceChildren(t, ok, x); setNav([ok, x], 2, () => done(null)); t.focus();
  });
}
// Claude 안(아티팩트)처럼 다른 페이지 속에서 열리면 인터넷 서버(Firebase)에 연결할 수 없다
const SANDBOXED = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
const NET_HELP = () => SANDBOXED
  ? "지금은 Claude 앱 안에서 게임을 열어서\n같이 놀기 서버에 연결할 수 없어요. 😢\n같이 놀기·채팅·편지는 공개 웹페이지나 안드로이드 앱에서\n같은 방 코드로 들어가면 돼요!"
  : "같이 놀기 서버에 연결하지 못했어요.\n와이파이나 인터넷 연결을 확인하고 다시 해 봐요.";
async function netReady() { for (let i = 0; i < 30 && Net.status === "connecting"; i++) await wait(100); return Net.status === "on"; } // 연결 중이면 3초까지 기다려 본다
async function onlineMenu() {
  $("#panel").classList.add("hide");
  if (!Net.ready) return say("", "같이 놀기는 아직 준비 중이에요.\n어른이 게임에 Firebase 주소를 넣어 주면 친구와 한 마을에서 놀 수 있어요!");
  if (Net.room) {
    const n = Net.list().length, st = Net.status === "error" ? (SANDBOXED ? "\n(여기서는 서버에 연결할 수 없어요. 공개 웹페이지나 앱에서 해 주세요)" : "\n(인터넷 연결을 확인하고 있어요…)") : "";
    const g = tagLive(), r = await ask("", `👫 ${Net.room} 방에서 놀고 있어요.\n지금 친구 ${n}명이 같은 마을에 있어요.${st}`, ["계속 놀래요", "💬 채팅", g ? "🏃 술래잡기 중!" : "🏃 같이 술래잡기", "방에서 나가기"]);
    if (r === 1) return chatPanel();
    if (r === 2) {
      if (g) return say("", `지금 술래잡기 중이에요! 👹 술래는 ${tagName(g.it)}.\n${Math.ceil((g.s + g.d * 1000 - Net.now()) / 1000)}초 남았어요. 힘내요!`);
      if (!n) return say("", "같은 방에 친구가 들어오면 같이 술래잡기를 할 수 있어요!");
      if (await ask("", `같이 술래잡기를 할까요?\n모두 마을 광장으로 모여요. ${TAG_LEN}초 동안 술래가 친구를 잡으면\n잡힌 친구가 새 술래가 돼요!`, ["시작할래요!", "다음에 할래요"]) !== 0) return;
      const ids = [myPid, ...Net.list().map(q => q.id)];
      if (!await Net.setTag({ it: pick(ids), s: true, d: TAG_LEN, at: true })) return say("", "앗, 인터넷이 잘 안 돼요.\n조금 있다가 다시 해 봐요.");
      return;
    }
    if (r === 3) { leaveRoom(); toast("방에서 나왔어요. 이제 혼자 놀아요."); }
    return;
  }
  const p = $("#panel"); p.classList.remove("hide"); p.innerHTML = `<h2><div>👫 같이 놀기</div></h2><p class="foot" style="margin:.2rem 0 .6rem">가족끼리 정한 방 코드를 똑같이 쓰면 같은 마을에서 만나요!</p><div class="naming"></div>`;
  const v = await askCode(p.querySelector(".naming"), S.room); p.classList.add("hide");
  if (!v) return;
  joinRoom(v);
  if (!await netReady() && SANDBOXED) { leaveRoom(); Sound.fx("bad"); return say("", NET_HELP()); }
  Sound.fx("level");
  await say("", `👫 ${v} 방에 들어왔어요!\n같은 방 코드를 쓴 가족이 오면 마을에 나타나요.\n💬 버튼으로 채팅과 이모티콘을 보낼 수 있어요.\n메뉴의 👫 같이 놀기에서 술래잡기도 할 수 있어요!`);
}

// ───────── 같이 술래잡기 ─────────
// 방 안의 모두가 같은 판(/rooms/방/tag)을 본다. 술래가 친구에게 닿으면 그 친구가 새 술래가 되고, 3초 동안 멈췄다가 출발한다
const TAG_LEN = 60, TAG_START = 5000, TAG_FREEZE = 3000;
const tagMe = { round: 0, tc: 0, it: "", ended: 0, lock: 0, miss: 0, sec: -1 };
const tagName = id => id === myPid ? ME.name : (friends[id] && friends[id].n) || "친구";
function tagLive() { const g = Net.room && Net.tag; if (!g || typeof g.s !== "number" || typeof g.d !== "number" || tagMe.round !== g.s) return null; return Net.now() < g.s + g.d * 1000 ? g : null; }
function tagFrozen() { const g = tagLive(); return !!g && g.it === myPid && Net.now() < g.at + (g.at <= g.s ? TAG_START : TAG_FREEZE); }
function tagTick() {
  const g = Net.room && Net.tag; if (!g || typeof g.s !== "number" || typeof g.d !== "number" || P.map === "title") return;
  const now = Net.now(), end = g.s + g.d * 1000;
  if (now >= end) { if (tagMe.round === g.s && tagMe.ended !== g.s) tagEnd(g); return; }
  if (tagMe.round !== g.s) { // 새 판: 광장으로 모인다
    if (now > end - 5000) return;
    Object.assign(tagMe, { round: g.s, tc: 0, it: g.it, miss: 0, sec: -1 });
    warp("town", 21, 20, 0); const spots = [[21, 20], [19, 20], [23, 20], [20, 21], [22, 21], [18, 21], [24, 21], [21, 22]];
    const sp = spots[rnd(spots.length)]; if (roomy(sp[0], sp[1])) { Object.assign(P, { x: sp[0], y: sp[1], px: sp[0], py: sp[1] }); Object.assign(pet, { px: sp[0], py: sp[1] }); }
    Sound.fx("level"); Net.push(true);
    toast(g.it === myPid ? "🏃 술래잡기 시작! 👹 내가 술래예요!\n5초 뒤에 출발해요" : `🏃 술래잡기 시작! 👹 ${tagName(g.it)} 술래예요.\n얼른 도망가요!`);
    return;
  }
  if (g.it !== tagMe.it) { // 술래가 바뀌었다
    if (g.it === myPid) { toast("앗, 잡혔다! 👹 이제 내가 술래!\n3초 뒤에 출발해요"); Sound.fx("bad"); }
    else if (tagMe.it !== myPid) toast(`👹 이제 ${tagName(g.it)} 술래예요!`);
    tagMe.it = g.it;
  }
  const sec = Math.ceil((end - now) / 1000);
  if (sec !== tagMe.sec) {
    tagMe.sec = sec;
    if (sec <= 5) { toast(`⏱ ${sec}초!`); Sound.fx("blip"); }
    else if (tagFrozen()) toast(`👹 ${Math.ceil((g.at + (g.at <= g.s ? TAG_START : TAG_FREEZE) - now) / 1000)}초 뒤에 출발!`);
  }
  // 술래가 사라졌으면 남은 사람 중 한 명이 술래를 맡는다
  if (g.it !== myPid && !friends[g.it]) {
    tagMe.miss = tagMe.miss || now;
    if (now - tagMe.miss > 2500 && now > tagMe.lock && [myPid, ...Object.keys(friends)].sort()[0] === myPid) { tagMe.lock = now + 3000; Net.setTag({ it: myPid, s: g.s, d: g.d, at: true }); }
  } else tagMe.miss = 0;
  // 내가 술래면 닿은 친구를 잡는다
  if (g.it === myPid && !tagFrozen() && P.map === "town" && now > tagMe.lock) {
    for (const [id, f] of Object.entries(friends)) if (f.m === "town" && f.tr === g.s && Math.hypot(f.rx - P.px, f.ry - P.py) < .95) {
      tagMe.lock = now + 1500; tagMe.tc++; tagMe.it = id; Net.push(true); Net.setTag({ it: id, s: g.s, d: g.d, at: true });
      toast(`잡았다! 🙌 이제 ${f.n} 술래예요!`); Sound.fx("good"); fly("🙌", 1); break;
    }
  }
}
function tagEnd(g) {
  tagMe.ended = g.s;
  const rows = [{ n: ME.name, tc: tagMe.tc }, ...Object.values(friends).filter(f => f.tr === g.s).map(f => ({ n: f.n, tc: f.tc }))].sort((a, b) => b.tc - a.tc);
  const best = tagMe.tc > 0 && tagMe.tc === rows[0].tc, prize = 10 + (best ? 90 : 0); // 1등이면 100원
  { const tr = rec("tag", { n: 0, best: 0, most: 0 }); tr.n++; if (best) tr.best++; tr.most = Math.max(tr.most, tagMe.tc); }
  S.coin += prize; hud(); save(); Sound.fx("level");
  const board = rows.slice(0, 4).map((r, i) => `${["🥇", "🥈", "🥉"][i] || "🏅"} ${r.n} ${r.tc}번 잡았어요`).join("\n");
  const msg = `마지막 술래는 ${tagName(g.it)}!\n같이 놀아서 ${won(prize)}을 받았어요!${best ? "\n제일 많이 잡아서 1등! 🏆" : ""}`;
  if (busy) toast(`🏁 술래잡기 끝! +${won(prize)}`); else run(() => say("🏁 술래잡기 끝!", board, msg));
}

// ───────── 만나기 ─────────
function interact() {
  const t = target(); if (!t) return;
  const dx = t.x - P.px, dy = t.y - P.py; P.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 3) : (dy < 0 ? 2 : 0);
  if (t.say) run(() => say(t.name, pick([].concat(t.say)))); // 대사가 여러 개면 그중 하나
  else if (t.n) run(() => talk(t.n));
  else if (t.o) { if (t.o.icon) petAnimal(t.o); else run(() => folk(t.o)); }
  else if (t.plot !== undefined) usePlot(t.plot);
  else if (t.f) run(() => family(t.f));
  else if (t.k) run(() => shop(t.k));
  else if (t.h) run(() => enter(t.h));
  else if (t.hog) run(hogEnter);
  else if (t.go) { Sound.fx("door"); run(() => fade(() => warp(t.go, ...ROOMS[t.go].enter))); }
  else if (t.quid) run(quidEnter);
  else if (t.hg) run(() => hogTalk(t.hg));
  else if (t.item) run(async () => {
    const r = await ask(t.item.name, t.item.desc, ["그대로 두기", "가방에 넣기"], 0);
    if (r === 1) { delete S.placed[t.x + "," + t.y]; toast(`${josa(t.item.name, "을/를")} 가방에 넣었다!`); }
  });
  else if (t.bed) run(async () => {
    if (isNight()) return sleepNight();
    if (await ask("포근한 침대", "한숨 잘까?\n자고 나면 마을 친구들이 새 퀴즈를 준비해 줄 거야.", ["잘래요!", "안 졸려요"]) === 0) {
      await fade(() => { }); $("#fade").style.opacity = 1; await wait(900); NPCS.forEach(n => n.rest = n.fishRest = 0); $("#fade").style.opacity = 0; Sound.fx("level");
      await say("", "쿨쿨… 아, 잘 잤다!\n마을 친구들이 다시 퀴즈를 준비했어!");
    }
  });
  else if (t.race) run(sledRace);
  else if (t.notice) run(noticeBoard);
  else if (t.xtree) run(treeCards);
  else if (t.letter) run(letterBox);
  else if (t.closet) run(closet);
  else if (t.bath) run(bath);
  else if (t.pig) run(async () => {
    const day = new Date().toDateString();
    if (S.gift === day) return say("돼지저금통", "꿀꿀! 오늘 용돈은 벌써 꺼냈어.\n내일 또 만나자!");
    S.gift = day; S.coin += CONFIG.dailyGift; Sound.fx("coin"); hud(); await say("돼지저금통", `꿀꿀! ${ME.call}, 오늘도 와 줬구나!\n오늘의 용돈 ${won(CONFIG.dailyGift)}을 받았다!`);
  });
}
// 욕조: 풍덩 들어가서 몇 초 동안 보글보글 씻고 나온다
let bathAt = null;
async function bath() {
  if (await ask("욕조", "따뜻한 물이 찰랑찰랑~\n목욕할까?", ["풍덩! 씻을래요", "나중에 할래요"]) !== 0) return;
  const t = room().things.find(t => t.bath);
  await fade(() => { bathAt = { x: t.x * T + t.w * T / 2 - 8, y: t.y * T + t.h * T / 2 - 4, t: tNow }; });
  Sound.fx("water");
  for (let i = 0; i < 4; i++) { await wait(1000); if (i === 1) Sound.fx("water"); }
  await fade(() => { bathAt = null; });
  fly("✨", 3); Sound.fx("good");
  await say("", pick(["뽀득뽀득~ 깨끗해졌다! ✨\n머리부터 발끝까지 반짝반짝!", "아, 개운하다!\n따뜻한 물에 씻으니까 몸이 노곤노곤해~"]));
}
function drawBath(b) { // 물 위로 머리만 보이고 거품이 보글보글
  const sp = charSprite(myLook(), 0, 0), bob = Math.round(Math.sin((tNow - b.t) * 4)), hy = b.y - 6 - HEADROOM + 4 + bob;
  cx.drawImage(sp, 0, 0, 16, HEADROOM + 13, b.x, hy, 16, HEADROOM + 13);
  cx.fillStyle = "#bfe3f2"; cx.fillRect(b.x - 6, hy + HEADROOM + 12, 28, 3); cx.fillStyle = "#e0f3fb"; cx.fillRect(b.x - 4, hy + HEADROOM + 12, 24, 1);
  for (let i = 0; i < 6; i++) { const ph = ((tNow - b.t) * .7 + i / 6) % 1, bx = b.x + 8 + Math.round(Math.sin(i * 2.3 + ph * 6) * 12), by = hy + HEADROOM + 12 - Math.round(ph * 26);
    cx.globalAlpha = 1 - ph; cx.drawImage(iconSprite("🫧", i % 2 ? 8 : 6), bx, by); cx.globalAlpha = 1; }
}
async function closet() { // 옷방 붙박이장: 가진 옷으로 갈아입기
  if (!S.clothes.length) return say("붙박이장", "옷장 안에 내 옷이 차곡차곡 걸려 있어.\n옷가게에서 옷을 사거나 할머니가 사 주시면 여기서 갈아입을 수 있어!");
  await wardrobe("붙박이장");
}
function outfitPic(id) { const [c, g] = mk(16, 26); g.drawImage(charSprite(myLook(id), 0, 0), 0, -3); c.style.width = "2.6rem"; c.style.height = "4.2rem"; return c; } // 온몸이 보이는 옷 그림
// 가진 옷 중에서 골라 입기 (메뉴·붙박이장). 갈아입으면 true
async function wardrobe(title = "옷 갈아입기") {
  const list = [null, ...S.clothes.map(id => OUTFITS.find(o => o.id === id)).filter(Boolean)];
  const pv = o => outfitPic(o ? o.id : null);
  const i = await grid(title, `가진 옷 ${list.length - 1}벌`, list.map(o => ({ icon: pv(o), name: o ? o.name : "원래 옷", sub: (o ? o.id : null) === (S.outfit || null) ? "입고 있어요" : "", cls: (o ? o.id : null) === (S.outfit || null) ? "have" : "", desc: o ? "톡 누르면 갈아입어요" : "처음 입던 옷이에요" })), 4, Math.max(0, list.findIndex(o => (o ? o.id : null) === (S.outfit || null))),
    list.length > 1 ? ui("옷을 고르고 Space, X 키를 누르면 닫혀요", "입고 싶은 옷을 톡 눌러요") : "옷가게에서 새 옷을 살 수 있어요!");
  if (i < 0 || (list[i] ? list[i].id : null) === (S.outfit || null)) return false;
  $("#panel").classList.add("hide"); await fade(() => { S.outfit = list[i] ? list[i].id : null; }); Sound.fx("buy"); save(); if (Net.room) Net.push(true);
  toast(pick(["짜잔! 옷을 갈아입었어요 ✨", "딱 맞아요! 오늘은 이 옷으로 놀러 가자!"])); return true;
}
async function family(f) { // 엄마는 퀴즈 이야기, 아빠는 용돈과 아이템 이야기를 해 준다
  f.dir = (P.dir + 2) % 4;
  if (isNight()) { // 밤에는 잘 시간!
    try { await say(f.name, f.id === "mom" ? `이제 코코할 시간이네~ 🌙\n우리 ${ME.nick}, 오늘도 정말 재미있게 놀았지?` : `이제 코코할 시간이네~ 🌙\n${ME.call}, 아빠가 이불 덮어 줄게!`, "침대에 가서 코~ 자자.\n내일 또 신나게 놀자! 사랑해 💕"); } finally { f.dir = f.face; }
    return;
  }
  const st = Object.entries(S.stat).filter(([, v]) => v.all), best = [...st].sort((a, b) => b[1].ok - a[1].ok)[0], pt = S.pet && itemOf(S.pet), lines = [];
  if (f.id === "mom") {
    lines.push(`우리 ${ME.nick} 왔구나! 밖에서 재미있게 놀았어?`, `${ME.call}, 틀려도 괜찮아.\n열심히 생각하는 네 모습이 엄마는 제일 자랑스러워.`, "집에 왔으면 손부터 씻자! 뽀득뽀득~", "졸리면 침대에서 한숨 자렴.\n친구들이 새 퀴즈를 준비해 줄 거야.", `엄마는 ${ME.nick}를 세상에서 제일 사랑해!`);
    if (best && best[1].ok) lines.push(`${josa(SUBNAME[best[0]], "을/를")} 벌써 ${best[1].ok}문제나 한 번에 맞혔다며?\n정말 멋지다!`);
    if (pt) lines.push(`${josa(pt.name, "이/가")} 널 정말 좋아하나 봐.\n졸졸 따라다니는 게 귀엽네!`);
  } else {
    lines.push( // 아빠가 실제로 자주 하는 말
      "우리 공쥬~ 손은 씻었어?",
      "오늘 아침은 잠깨 음식 뭘로 줄까~~",
      "오늘 저녁은 아빠가 괴물 파스타 해줄까?",
      "큰물친구는 주말에 한번만인거 알지?",
      `${ME.call}, 치카치카 잘해야지~ 구석구석 꼼꼼히!`,
      `${ME.call}! 아빠 시간없어, 빨리 옷갈아입고 준비해!`,
      "아빠가 제일 중요한게 뭐라고 했지? 건강! 옳지~~");
  }
  let i; do { i = rnd(lines.length); } while (lines.length > 1 && lines[i] === f.last); f.last = lines[i];
  try { await say(f.name, lines[i]); } finally { f.dir = f.face; }
}
async function enter(h) {
  if (isNight() && h.id !== "home" && !OP()) return;
  if (tagLive()) { Sound.fx("bad"); return toast("술래잡기 중에는 집에 들어갈 수 없어요! 🏃"); }
  Sound.fx("door");
  const r = ROOMS[h.id]; await fade(() => warp(h.id, ...r.enter));
}

// ───────── 퀴즈 ─────────
function opts4(ans, make, max = Infinity) { const s = new Set([ans]); let g = 0; while (s.size < 4 && g++ < 300) { const v = make(); if (v >= 0 && v <= max) s.add(v); } let k = 1; while (s.size < 4) s.add(ans + k++); return [...s]; }
const pos = f => () => { const v = f(); return v > 0 ? v : -1; }; // 0원·0개 같은 보기는 빼고 다시 고른다
const near = (a, d) => () => a + pick([-1, 1]) * ri(1, d);
const GEN = {
  math: [
    () => { const t = rnd(4);
      if (t === 0) { const a = ri(1, 5), b = ri(1, 5); return [`${a} + ${b} = ?`, opts4(a + b, near(a + b, 3)), `${a}개에 ${b}개를 더하면 ${a + b}개!`]; }
      if (t === 1) { const a = ri(3, 9), b = ri(1, a - 1); return [`${a} - ${b} = ?`, opts4(a - b, near(a - b, 3)), `${a}개에서 ${b}개를 빼면 ${a - b}개!`]; }
      if (t === 2) { const n = ri(3, 9), e = pick(["🍎", "🐥", "⭐", "🍓", "🚗"]); return [`모두 몇 개일까?\n${e.repeat(n)}`, opts4(n, near(n, 2)), `하나, 둘, 셋… 모두 ${n}개!`, `그림이 모두 몇 개일까?`]; }
      const a = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4), m = Math.max(...a); return ["가장 큰 수는 무엇일까?", [m, ...a.filter(x => x !== m)], `${josa(m, "이/가")} 가장 커요!`]; },
    () => { const t = rnd(4); // 두 자릿수 더하기·빼기 (받아올림·받아내림 없이)
      if (t === 0) { let a, b; do { a = ri(11, 68); b = ri(11, 30); } while (a % 10 + b % 10 > 9 || a + b > 99); return [`${a} + ${b} = ?`, opts4(a + b, () => a + b + pick([-10, 10, -1, 1, 2, -2]), 99), `${a} 더하기 ${josa(b, "은/는")} ${a + b}!`, null, addHint(a, b)]; }
      if (t === 1) { let a, b; do { a = ri(25, 99); b = ri(11, a - 10); } while (a % 10 < b % 10); return [`${a} - ${b} = ?`, opts4(a - b, () => a - b + pick([-10, 10, -1, 1, 2, -2]), 99), `${a} 빼기 ${josa(b, "은/는")} ${a - b}!`, null, subHint(a, b)]; }
      if (t === 2) { const a = ri(11, 89), b = ri(2, 9), up = rnd(2); if (up && a + b <= 99) return [`${a} + ${b} = ?`, opts4(a + b, () => a + b + pick([-10, 10, -1, 1, 2]), 99), `${a} 더하기 ${josa(b, "은/는")} ${a + b}!`, null, addHint(a, b)];
        const c = Math.max(a, 20); return [`${c} - ${b} = ?`, opts4(c - b, () => c - b + pick([-10, 10, -1, 1, 2]), 99), `${c} 빼기 ${josa(b, "은/는")} ${c - b}!`, null, subHint(c, b)]; }
      const s = ri(1, 9), d = pick([2, 5, 10]), q = [0, 1, 2, 3].map(i => s + d * i); return [`규칙을 찾아봐!\n${q.join(", ")}, ?`, opts4(s + d * 4, near(s + d * 4, 4)), `${d}씩 커지고 있어요.`]; },
    () => { const t = rnd(4); // 두 자릿수 더하기·빼기 (받아올림·받아내림, 빈칸, 이야기 문제) — 이보다 어렵게는 내지 않는다
      if (t === 0) { let a, b; do { a = ri(15, 69); b = ri(12, 39); } while (a % 10 + b % 10 < 10 || a + b > 99); return [`${a} + ${b} = ?`, opts4(a + b, () => a + b + pick([-10, 10, -1, 1, 2, -2]), 99), `${a} 더하기 ${josa(b, "은/는")} ${a + b}!`, null, addHint(a, b)]; }
      if (t === 1) { let a, b; do { a = ri(31, 95); b = ri(12, a - 10); } while (a % 10 >= b % 10); return [`${a} - ${b} = ?`, opts4(a - b, () => a - b + pick([-10, 10, -1, 1, 2, -2]), 99), `${a} 빼기 ${josa(b, "은/는")} ${a - b}!`, null, subHint(a, b)]; }
      if (t === 2) { const a = ri(12, 59), b = ri(11, 99 - a), c = a + b, h = subHint(c, a); return [`${a} + ? = ${c}`, opts4(b, () => b + pick([-10, 10, -1, 1, 2, -2]), 99), `${c} - ${a} = ${b}이니까 빈칸은 ${b}!`, `${a} 더하기 몇은 ${c}일까?`, [`💡 빈칸은 ${c}에서 ${josa(a, "을/를")} 빼면 나와요!\n` + h[0].replace("💡 ", ""), `빈칸은 ${c}에서 ${josa(a, "을/를")} 빼면 나와요. ` + h[1]]]; }
      const [e, n] = pick([["🍬", "사탕"], ["🍓", "딸기"], ["🍪", "쿠키"], ["🌰", "밤"], ["⭐", "스티커"]]);
      if (rnd(2)) { const a = ri(21, 60), b = ri(12, Math.min(39, 99 - a)); return [`${e} ${n} ${a}개가 있었는데\n${b}개를 더 받았어. 모두 몇 개일까?`, opts4(a + b, () => a + b + pick([-10, 10, -1, 1, 2]), 99), `${a} + ${b} = ${a + b}개!`, null, addHint(a, b)]; }
      const a = ri(31, 90), b = ri(12, a - 10); return [`${e} ${n} ${a}개 중에서\n${b}개를 먹었어. 남은 건 몇 개일까?`, opts4(a - b, () => a - b + pick([-10, 10, -1, 1, 2]), 99), `${a} - ${b} = ${a - b}개!`, null, subHint(a, b)]; },
  ],
  money: [ // 물건값: 수학 퀴즈처럼 두 자릿수 더하기·빼기 정도까지만 (곱셈·나눗셈·할인은 내지 않는다)
    () => { const t = rnd(2);
      if (t === 0) { const n = ri(2, 6); return [`100원짜리 동전이 ${n}개 있어.\n모두 얼마일까?`, opts4(n * 100, pos(() => n * 100 + pick([-200, -100, 100, 200]))).map(won), `100원이 ${n}개면 ${won(n * 100)}!`]; }
      const a = ri(1, 4), b = ri(1, 4); return [`🍪 쿠키 ${a}개랑 🍩 도넛 ${b}개를 샀어.\n빵은 모두 몇 개일까?`, opts4(a + b, pos(near(a + b, 2))).map(v => v + "개"), `${a}개 더하기 ${b}개는 ${a + b}개!`]; },
    () => { const t = rnd(4), it = pick(["🥐 크루아상", "🍩 도넛", "🍞 식빵", "🧁 컵케이크"]); // 백 원 단위, 동전 세기
      if (t === 0) { const p = ri(2, 9) * 100; return [`${it} 값은 ${won(p)}이야.\n1,000원을 내면 거스름돈은 얼마일까?`, opts4(1000 - p, pos(() => 1000 - p + pick([-200, -100, 100, 200]))).map(won), `1,000원 - ${won(p)} = ${won(1000 - p)}`, null, coinHint100(1000, p, "-")]; }
      if (t === 1) { let a, b; do { a = ri(1, 6) * 100; b = ri(1, 5) * 100; } while (a + b > 900); return [`${won(a)}짜리 쿠키와 ${won(b)}짜리 우유를 사면\n모두 얼마일까?`, opts4(a + b, pos(() => a + b + pick([-200, -100, 100, 200]))).map(won), `${won(a)} + ${won(b)} = ${won(a + b)}`, null, coinHint100(a, b, "+")]; }
      if (t === 2) { const h = ri(1, 5), d = ri(1, 9); return [`🪙 100원 동전 ${h}개와\n10원 동전 ${d}개가 있어. 모두 얼마일까?`, opts4(h * 100 + d * 10, pos(() => pick([h * 10 + d, d * 100 + h * 10, h * 100 + d, (h + 1) * 100 + d * 10, h * 100 + (d - 1) * 10]))).map(won), `100원 ${h}개는 ${won(h * 100)}, 10원 ${d}개는 ${won(d * 10)}. 합치면 ${won(h * 100 + d * 10)}!`]; }
      const a = ri(12, 30), b = ri(2, 9); return [`🥖 빵이 ${a}개 있었는데\n${b}개가 팔렸어. 남은 빵은 몇 개일까?`, opts4(a - b, pos(() => a - b + pick([-10, 10, -1, 1, 2])), 99).map(v => v + "개"), `${a} - ${b} = ${a - b}개!`, null, subHint(a, b)]; },
    () => { const t = rnd(4), it = pick(["🍬 사탕", "🍭 막대사탕", "🍪 쿠키", "🧃 주스"]); // 십 원 단위 두 자릿수 계산 (받아올림·받아내림)
      if (t === 0) { let a, b; do { a = ri(12, 59) * 10; b = ri(11, 39) * 10; } while (a + b > 990); return [`${won(a)}짜리 ${josa(it.split(" ")[1], "과/와")}\n${won(b)}짜리 우유를 사면 모두 얼마일까?`, opts4(a + b, pos(() => a + b + pick([-100, 100, -10, 10, 20]))).map(won), `${won(a)} + ${won(b)} = ${won(a + b)}`, null, coinHint(a, b, "+")]; }
      if (t === 1) { const p = ri(12, 48) * 10; return [`500원 동전 하나로\n${won(p)}짜리 ${josa(it, "을/를")} 샀어. 거스름돈은 얼마일까?`, opts4(500 - p, pos(() => 500 - p + pick([-100, 100, -10, 10, 20]))).map(won), `500원 - ${won(p)} = ${won(500 - p)}`, null, coinHint(500, p, "-")]; }
      if (t === 2) { const a = ri(45, 99) * 10, b = ri(12, a / 10 - 10) * 10; return [`${won(a)}이 있었는데\n${won(b)}짜리 케이크를 샀어. 남은 돈은 얼마일까?`, opts4(a - b, pos(() => a - b + pick([-100, 100, -10, 10, 20]))).map(won), `${won(a)} - ${won(b)} = ${won(a - b)}`, null, coinHint(a, b, "-")]; }
      if (rnd(2)) { const a = ri(25, 70), b = ri(12, Math.min(29, 99 - a)); return [`🥐 아침에 빵 ${a}개를 굽고\n점심에 ${b}개를 더 구웠어. 모두 몇 개일까?`, opts4(a + b, () => a + b + pick([-10, 10, -1, 1, 2]), 99).map(v => v + "개"), `${a} + ${b} = ${a + b}개!`, null, addHint(a, b)]; }
      const a = ri(31, 90), b = ri(12, a - 10); return [`🍩 도넛 ${a}개 중에서\n${b}개가 팔렸어. 남은 도넛은 몇 개일까?`, opts4(a - b, () => a - b + pick([-10, 10, -1, 1, 2]), 99).map(v => v + "개"), `${a} - ${b} = ${a - b}개!`, null, subHint(a, b)]; },
  ],
};
// 두 자릿수 힌트: 10묶음(🔟)과 낱개로 나눠서 생각하게 한다. 정답은 바로 알려 주지 않는다
const TEN = n => n ? "🔟".repeat(n) : "", split = n => [Math.floor(n / 10), n % 10];
const look10 = n => { const [t, o] = split(n); return t ? `${n} → ${TEN(t)} + ${o}` : `${n} → 낱개 ${o}`; };
function addHint(a, b) {
  const [ta, oa] = split(a), [tb, ob] = split(b), T10 = (ta + tb) * 10, O = oa + ob;
  return [`💡 10묶음과 낱개로 나눠서 더해 보자!\n${look10(a)},  ${look10(b)}\n10묶음끼리 ${ta * 10} + ${tb * 10} = ${T10},  낱개끼리 ${oa} + ${ob} = ${O}\n${O >= 10 ? "낱개 10개는 10묶음 1개가 돼요! " : ""}${T10} + ${O} = ?`,
    `십 묶음과 낱개로 나눠서 더해 보자. ${josa(a, "은/는")} 십 묶음 ${ta}개와 낱개 ${oa}개, ${josa(b, "은/는")} ${tb ? `십 묶음 ${tb}개와 ` : ""}낱개 ${ob}개야. 십 묶음끼리 더하면 ${T10}, 낱개끼리 더하면 ${O}. ${O >= 10 ? "낱개가 열 개가 넘으면 십 묶음이 하나 더 생겨요. " : ""}이제 ${T10} 더하기 ${josa(O, "은/는")} 얼마일까?`];
}
function subHint(a, b) {
  const [ta, oa] = split(a), [tb, ob] = split(b);
  if (oa >= ob) return [`💡 10묶음과 낱개로 나눠서 빼 보자!\n${look10(a)},  빼는 수 ${look10(b)}\n10묶음끼리 ${ta * 10} - ${tb * 10} = ${(ta - tb) * 10},  낱개끼리 ${oa} - ${ob} = ${oa - ob}\n${(ta - tb) * 10} + ${oa - ob} = ?`,
    `십 묶음과 낱개로 나눠서 빼 보자. 십 묶음끼리 빼면 ${(ta - tb) * 10}, 낱개끼리 빼면 ${oa - ob}. 이제 둘을 합치면 얼마일까?`];
  return [`💡 낱개 ${oa}에서 ${josa(ob, "을/를")} 뺄 수 없지? 10묶음 하나를 풀어 낱개 10개로 바꾸자!\n${a} → ${TEN(ta - 1)} + ${oa + 10}\n10묶음끼리 ${(ta - 1) * 10} - ${tb * 10} = ${(ta - 1 - tb) * 10},  낱개끼리 ${oa + 10} - ${ob} = ${oa + 10 - ob}\n${(ta - 1 - tb) * 10} + ${oa + 10 - ob} = ?`,
    `낱개 ${oa}에서 ${josa(ob, "을/를")} 뺄 수 없지? 십 묶음 하나를 풀어서 낱개 열 개로 바꾸자. 그러면 ${josa(a, "은/는")} 십 묶음 ${ta - 1}개와 낱개 ${oa + 10}개가 돼. 십 묶음끼리 빼면 ${(ta - 1 - tb) * 10}, 낱개끼리 빼면 ${oa + 10 - ob}. 이제 둘을 합치면 얼마일까?`];
}
// 돈 문제 힌트: 100원 동전과 10원 동전으로 나눠 생각한다 (10묶음·낱개와 같은 생각)
const COIN = n => "🪙".repeat(n);
function coinHint(a, b, op) {
  const [ha, da] = [Math.floor(a / 100), a % 100 / 10], [hb, db] = [Math.floor(b / 100), b % 100 / 10], one = (n, h, d) => `${won(n)} → 100원 ${h}개 + 10원 ${d}개`;
  if (op === "+") { const H = ha + hb, D = da + db;
    return [`💡 100원 동전과 10원 동전으로 나눠서 더해 보자!\n${one(a, ha, da)},  ${one(b, hb, db)}\n100원끼리 ${H}개 = ${won(H * 100)},  10원끼리 ${D}개 = ${won(D * 10)}\n${D >= 10 ? "10원 동전 10개는 100원 동전 1개로 바꿀 수 있어요! " : ""}${won(H * 100)} + ${won(D * 10)} = ?`,
      `백 원 동전과 십 원 동전으로 나눠서 더해 보자. 백 원 동전은 모두 ${H}개라서 ${H * 100}원, 십 원 동전은 모두 ${D}개라서 ${D * 10}원. ${D >= 10 ? "십 원 동전 열 개는 백 원 동전 한 개로 바꿀 수 있어요. " : ""}이제 둘을 합치면 얼마일까?`]; }
  if (da >= db) return [`💡 100원 동전과 10원 동전으로 나눠서 빼 보자!\n${one(a, ha, da)},  빼는 돈 ${one(b, hb, db)}\n100원끼리 ${ha} - ${hb} = ${ha - hb}개,  10원끼리 ${da} - ${db} = ${da - db}개\n${won((ha - hb) * 100)} + ${won((da - db) * 10)} = ?`,
    `백 원 동전과 십 원 동전으로 나눠서 빼 보자. 백 원 동전은 ${ha - hb}개, 십 원 동전은 ${da - db}개가 남아. 모두 얼마일까?`];
  return [`💡 10원 동전 ${da}개에서 ${db}개를 뺄 수 없지? 100원 동전 하나를 10원 동전 10개로 바꾸자!\n${won(a)} → 100원 ${ha - 1}개 + 10원 ${da + 10}개\n100원끼리 ${ha - 1} - ${hb} = ${ha - 1 - hb}개,  10원끼리 ${da + 10} - ${db} = ${da + 10 - db}개\n${won((ha - 1 - hb) * 100)} + ${won((da + 10 - db) * 10)} = ?`,
    `십 원 동전 ${da}개에서 ${db}개를 뺄 수 없지? 백 원 동전 하나를 십 원 동전 열 개로 바꾸자. 그러면 백 원 동전은 ${ha - 1 - hb}개, 십 원 동전은 ${da + 10 - db}개가 남아. 모두 얼마일까?`];
}
function coinHint100(a, b, op) { // 백 원 단위: 100원 동전 개수로 생각하기
  const x = a / 100, y = b / 100, r = op === "+" ? x + y : x - y;
  return [`💡 100원 동전으로 생각해 보자!\n${won(a)} → ${COIN(x)} ${x}개,  ${won(b)} → ${COIN(y)} ${y}개\n동전 ${x}개 ${op === "+" ? "더하기" : "빼기"} ${y}개는 몇 개일까? 그만큼 100원이야!`,
    `백 원 동전으로 생각해 보자. ${a}원은 백 원 동전 ${x}개, ${b}원은 백 원 동전 ${y}개야. 동전 ${x}개 ${op === "+" ? "더하기" : "빼기"} ${y}개는 몇 개일까?`];
}
function nextQuiz(sub, lv, asked) {
  if (GEN[sub]) { let q, g = 0; do { q = GEN[sub][lv](); } while (asked.has(q[0]) && g++ < 30); asked.add(q[0]); return { q: q[0], a: q[1].map(String), ex: q[2], voice: q[3], hint: q[4], done() { } }; }
  const list = QUIZZES[sub][lv], key = sub + lv; let used = S.used[key] || [];
  let pool = list.map((_, i) => i).filter(i => !used.includes(i) && !asked.has(lv + ":" + i));
  if (!pool.length) { used = S.used[key] = []; pool = list.map((_, i) => i).filter(i => !asked.has(lv + ":" + i)); }
  const i = pick(pool); asked.add(lv + ":" + i);
  // 맞힌 문제만 '푼 문제'로 기록하므로 틀린 문제는 나중에 다시 나온다
  return { q: list[i][0], a: list[i][1], ex: list[i][2], done() { (S.used[key] = S.used[key] || []).push(i); } };
}
let curQ = null, curEn = false;
// 레벨에 맞는 문제 난이도 (0 새싹, 1 저학년, 2 고학년). 경계에서는 섞여 나오며 조금씩 늘어난다
function quizLevel() {
  const chance = ([a, b]) => S.lv < a ? 0 : S.lv >= b ? 1 : (S.lv - a + 1) / (b - a + 1);
  return Math.random() < chance(CONFIG.highLevels) ? 2 : Math.random() < chance(CONFIG.midLevels) ? 1 : 0;
}
// 퀴즈 때 주민이 하는 말. Jack 선생님(영어 퀴즈)은 영어로만 말한다
const TALK = {
  ko: {
    rest: ["아까 정말 잘했어! 새 퀴즈를 준비하는 중이야.\n그동안 다른 친구들도 만나 봐!", "조금만 쉬었다 하자~\n집에서 한숨 자고 와도 좋아!"],
    ask: "퀴즈 풀어 볼래?", yes: "좋아요!", no: "다음에 할래요", bye: "그래, 언제든지 또 와!",
    quitSum: v => `그래, 여기까지 하자! 잘했어.\n이번에 번 용돈은 ${won(v)}이야.`, quit0: "그래, 괜찮아!\n풀고 싶을 때 언제든지 또 와.",
    all: "우아, 전부 맞혔잖아! 정말 대단해!", some: "잘했어! 끝까지 생각하는 모습이 멋졌어.", none: "어려웠지? 끝까지 풀어 본 게 제일 멋진 거야!",
    sum: v => `\n이번에 번 용돈은 모두 ${won(v)}!`, again: "\n다음에 또 도전해 보자!",
    head: n => `${n.name}의 ${n.tag}`, count: k => `${k + 1}번째 문제 / ${CONFIG.roundSize}문제`, read: () => ui("🔊 읽어주기 (R)", "🔊 읽어주기"), stop: () => ui("그만하기 (X)", "그만하기"),
    quitQ: "문제를 그만 풀까요?", quitYes: "네, 그만할래요", quitNo: "아니요, 더 풀래요", next: () => ui("다음 (Space)", "다음 ▶"),
    good: v => `딩동댕! ${won(v)}을 벌었어!`, oops: "앗, 아쉽다!", retry: "괜찮아, 한 번 더 생각해 보자!", reveal: "정답은 이거였어!", later: " 다음엔 꼭 맞힐 수 있어!", num: i => `${i}번, `,
  },
  en: {
    rest: ["Great job before! I'm making new quizzes.\nGo and say hi to other friends!", "Let's take a little break~\nYou can take a nap at home, too!"],
    ask: "Do you want to play a quiz?", yes: "Yes, please!", no: "Maybe later!", bye: "Okay! Come back anytime!",
    quitSum: v => `Okay, let's stop here. Good job!\nYou earned ${v.toLocaleString("en-US")} won.`, quit0: "That's okay!\nCome back anytime.",
    all: "Wow, you got them all! Amazing!", some: "Good job! I love how you kept thinking.", none: "That was tricky, right?\nTrying to the end is the coolest thing!",
    sum: v => `\nYou earned ${v.toLocaleString("en-US")} won in total!`, again: "\nLet's try again next time!",
    head: n => `${n.name}'s English Quiz`, count: k => `Question ${k + 1} of ${CONFIG.roundSize}`, read: () => ui("🔊 Read (R)", "🔊 Read"), stop: () => ui("Stop (X)", "Stop"),
    quitQ: "Do you want to stop?", quitYes: "Yes, stop", quitNo: "No, keep going", next: () => ui("Next (Space)", "Next ▶"),
    good: v => `Correct! You earned ${v.toLocaleString("en-US")} won!`, oops: "Oops, so close!", retry: "That's okay. Try one more time!", reveal: "The answer is this one!", later: " You can do it next time!", num: i => `Number ${i}, `,
  },
};
const lang = n => TALK[n && n.sub === "english" ? "en" : "ko"];
const askQuit = async (L = TALK.ko) => await ask("", L.quitQ, [L.quitYes, L.quitNo]) === 0;
// 번 용돈을 돌려준다. 그만두면 quit이 참
async function quizOne(n, k, asked) {
  const sub = n.id === "teacher" && Math.random() < .4 ? "money" : n.sub; // Sunny 선생님은 물건값 문제도 낸다
  const lv = quizLevel(), q = nextQuiz(sub, lv, asked), st = S.stat[sub] = S.stat[sub] || { ok: 0, all: 0 }, order = shuffle(q.a.map((_, i) => i));
  const box = $("#quiz"); box.classList.remove("hide");
  box.innerHTML = `<div class="top"><div class="n"></div></div><div class="q"></div><div class="a"></div><div class="fb"></div>`;
  box.querySelector(".top").prepend(face(n.look)); const L = lang(n); box.querySelector(".n").textContent = `${L.head(n)}\n`; const sp = document.createElement("div"); sp.style.color = "#fff"; sp.textContent = `${L.count(k)}  ${"★".repeat(lv + 1)}${"☆".repeat(2 - lv)}`; box.querySelector(".n").append(sp);
  const rd = document.createElement("button"); rd.textContent = L.read(); rd.tabIndex = -1; rd.onmousedown = e => e.preventDefault(); rd.onclick = () => Sound.speak(curQ, curEn);
  const qb = document.createElement("button"), bs = document.createElement("div"); qb.textContent = L.stop(); qb.tabIndex = -1; qb.onmousedown = rd.onmousedown; qb.onclick = () => { if (nav && nav.num !== undefined && nav.cancel) nav.cancel(); };
  bs.className = "btns"; bs.append(rd, qb); box.querySelector(".top").append(bs);
  box.querySelector(".q").textContent = q.q; const fb = box.querySelector(".fb");
  curQ = (q.voice || q.q) + ". " + order.map((o, i) => L.num(i + 1) + q.a[o]).join(". "); curEn = n.sub === "english";
  const btns = order.map((o, i) => { const b = document.createElement("button"), t = document.createElement("i"); t.textContent = i + 1; b.append(t, q.a[o]); box.querySelector(".a").append(b); return b; });
  st.all++;
  for (let tr = 0; tr < 2; tr++) {
    let c;
    for (;;) {
      c = await new Promise(r => { setNav(btns, 2, () => r(-1)); nav.num = true; btns.forEach((b, i) => b.onclick = () => { if (!b.disabled) r(i); }); });
      nav = null; Sound.hush();
      if (c >= 0) break;
      if (await askQuit(L)) { if (tr === 0) st.all--; curQ = null; return { won: 0, quit: true }; } // 아직 안 푼 문제는 기록에서 뺀다
    }
    const good = order[c] === 0; btns.forEach(b => b.classList.remove("on"));
    if (good) {
      btns.forEach(b => b.disabled = true); btns[c].classList.add("ok"); Sound.fx("good");
      let won_ = CONFIG.reward[lv];
      if (tr === 0) { S.combo++; st.ok++; q.done(); won_ += Math.min(5, S.combo - 1) * CONFIG.comboBonus; } else won_ = Math.round(won_ / 20) * 10;
      S.coin += won_; S.exp++; setTimeout(() => Sound.fx("coin"), 380);
      feedback(fb, L.good(won_), q.ex); hud(); const quit = await pressNext(k, L); curQ = null; await levelUp(); return { won: won_, quit };
    }
    Sound.fx("bad"); btns[c].classList.add("no"); btns[c].disabled = true; S.combo = 0; hud();
    if (tr === 0 && q.a.length > 2) { // 두 자릿수 문제는 틀리면 10묶음과 낱개로 생각하는 힌트를 주고 읽어 준다
      if (q.hint) { feedback(fb, L.oops, q.hint[0]); fb.lastChild.classList.add("hint"); curQ = q.hint[1]; Sound.speak(curQ, false); } else feedback(fb, L.oops, L.retry); }
    else { btns.forEach((b, i) => { b.disabled = true; if (order[i] === 0) b.classList.add("ok"); }); feedback(fb, L.reveal, q.ex + L.later); break; }
  }
  const quit = await pressNext(k, L); curQ = null; return { won: 0, quit };
}
function feedback(el, b, t) { el.innerHTML = "<b></b><br><span></span>"; el.children[0].textContent = b; el.lastChild.textContent = t; }
async function pressNext(k, L) { // 해설을 읽기 전에 넘어가지 않도록 잠깐 기다린다
  await wait(450); const b = document.createElement("button"); b.textContent = L.next(); b.style.marginTop = ".6rem"; $("#quiz .fb").append(document.createElement("br"), b);
  for (;;) { // 마지막 문제 뒤에는 그만둘지 묻지 않고 마친다
    const go = await new Promise(r => { b.onclick = () => r(true); setNav([b], 1, () => r(k >= CONFIG.roundSize - 1)); nav.num = false; }); nav = null; Sound.hush();
    if (go) return false;
    if (await askQuit(L)) return true;
  }
}
async function levelUp() {
  while (S.exp >= need()) {
    S.exp -= need(); S.lv++; const g = S.lv * 10; S.coin += g; Sound.fx("level"); hud(); $("#quiz").classList.add("hide");
    await say("", `★ 레벨 업! ★\n${ME.nick}는 Lv.${S.lv} ${josa(TITLES[Math.min(S.lv, TITLES.length) - 1], "이/가")} 되었다!\n축하 용돈 ${won(g)}을 받았다!`, ...(S.lv === CONFIG.midLevels[0] || S.lv === CONFIG.highLevels[0] ? ["이제부터 조금 더 어려운 문제도 나올 거야.\n그만큼 용돈도 더 많이 받을 수 있어!"] : [])); $("#quiz").classList.remove("hide");
  }
}
async function talk(n) {
  const L = lang(n); n.dir = (P.dir + 2) % 4;
  try {
    const hi = n.hi.replace("{call}", ME.call).replace("{name}", ME.name);
    if (n.id === "farmer" && S.veg.length) { // 농부 할머니가 텃밭 채소를 사 준다
      const r = await ask(n.name, `${hi}\n어? 싱싱한 채소를 가져왔구나!`, ["퀴즈 풀래요!", "채소 팔래요!", "다음에 할래요"]);
      if (r === 1) return await sellVeg(n);
      if (r !== 0) return await say(n.name, L.bye);
      if (n.rest > tNow) return await say(n.name, pick(L.rest));
    } else if (n.id === "fisher") { // 낚시꾼 삼촌: 낚시 또는 수수께끼
      const r = await ask(n.name, hi, ["낚시할래요!", "수수께끼 풀래요!", "다음에 할래요"]);
      if (r === 0) return await fishing(n);
      if (r !== 1) return await say(n.name, "그래, 또 놀러 와!");
      if (n.rest > tNow) return await say(n.name, pick(L.rest));
    } else {
      if (n.rest > tNow) return await say(n.name, pick(L.rest));
      if (await ask(n.name, hi + "\n" + L.ask, [L.yes, L.no]) !== 0) return await say(n.name, L.bye);
    }
    const asked = new Set(); let sum = 0, right = 0;
    for (let k = 0; k < CONFIG.roundSize; k++) { const r = await quizOne(n, k, asked); sum += r.won; if (r.won) right++; save();
      if (r.quit) { $("#quiz").classList.add("hide"); return await say(n.name, sum ? L.quitSum(sum) : L.quit0); }
    }
    $("#quiz").classList.add("hide"); n.rest = tNow + CONFIG.restSeconds;
    await say(n.name, (right === CONFIG.roundSize ? L.all : right ? L.some : L.none) + (sum ? L.sum(sum) : L.again));
  } finally { n.dir = n.face; }
}

// ───────── 가게 · 메뉴 ─────────
function face(look) { const [c, g] = mk(18, 18); g.drawImage(charSprite(look, 0, 0), 1, -4); return c; }
function itemIcon(it) { if (it.icon) { const [c, g] = mk(20, 20); g.drawImage(iconSprite(it.icon, 20), 0, 0); return c; } const [c, g] = mk(20, 20); g.drawImage(charSprite({ ...LOOKS[S.look], hat: { sprite: it.sprite, color: it.color || "#e0483e" } }, 0, 0), 2, 0); return c; }
function grid(title, right, cards, cols, start = 0, foot = ui("X 키를 누르면 닫혀요", "아이템을 톡 눌러 봐요"), tabs = null) { // tabs: { list: [이름…], cur } → 탭을 고르면 -10-k

  return new Promise(res => {
    if (portrait()) cols = Math.min(cols, 3);
    const p = $("#panel"); p.classList.remove("hide"); p.innerHTML = `<h2><div></div><span></span></h2><div class="grid"></div><div class="foot"></div>`;
    p.querySelector("h2 div").textContent = title; p.querySelector("h2 span").textContent = right;
    const g = p.querySelector(".grid"), f = p.querySelector(".foot"); g.style.gridTemplateColumns = `repeat(${cols},1fr)`;
    const done = i => { nav = null; Sound.fx(i < 0 ? "back" : "ok"); res(i); };
    const btns = cards.map((c, i) => { const b = document.createElement("button"); b.className = "card " + (c.cls || ""); if (c.icon) b.append(c.icon); b.append(c.name); if (c.sub) { const s = document.createElement("small"); s.textContent = c.sub; b.append(s); } b.onclick = () => done(i); g.append(b); return b; });
    const x = document.createElement("button"); x.className = "card"; x.textContent = "나가기"; x.onclick = () => done(-1); g.append(x); btns.push(x);
    if (tabs) { const row = document.createElement("div"); row.className = "tabs"; tabs.list.forEach((t, k) => { const b = document.createElement("button"); b.textContent = t; if (k === tabs.cur) b.className = "cur"; b.onmousedown = e => e.preventDefault(); b.onclick = () => { if (k !== tabs.cur) done(-10 - k); }; row.append(b); }); g.before(row); }
    setNav(btns, cols, () => done(-1), 0); if (tabs) nav.tab = () => done(-10 - (tabs.cur + 1) % tabs.list.length); nav.onfocus = i => f.textContent = (cards[i] && cards[i].desc) || foot; focus(Math.min(start, btns.length - 1));
  });
}
async function clothesShop(k) {
  const who = k.name; let i = 0;
  k.dir = (P.dir + 2) % 4; await say(who, k.hi); k.dir = k.face;
  const pv = o => outfitPic(o.id);
  for (;;) {
    i = await grid("👕 옷 코너", "💰 " + won(S.coin), OUTFITS.map(o => { const have = S.clothes.includes(o.id); return { icon: pv(o), name: o.name, sub: have ? (S.outfit === o.id ? "입고 있어요" : "가지고 있어요") : won(o.price), cls: have ? "have" : !canPay(o.price) ? "poor" : "", desc: have ? "톡 누르면 바로 입어 볼 수 있어요" : `${won(o.price)} · 그림처럼 입게 돼요` }; }), 5, i);
    if (i < 0) break;
    const o = OUTFITS[i];
    if (S.clothes.includes(o.id)) {
      if (S.outfit === o.id) { await say(who, `지금 입고 있는 ${josa(o.name, "이/가")} 정말 잘 어울려요!`); continue; }
      if (await ask(who, `${josa(o.name, "은/는")} 벌써 ${ME.nick} 옷이에요.\n지금 갈아입어 볼래요?`, ["입을래요!", "괜찮아요"]) === 0) { await fade(() => { S.outfit = o.id; }); Sound.fx("buy"); save(); }
      continue;
    }
    if (!canPay(o.price)) { Sound.fx("bad"); await say(who, `${josa(o.name, "을/를")} 사려면 ${won(o.price - S.coin)}이 더 필요해요.\n퀴즈를 풀고 다시 와요! 기다리고 있을게요.`); continue; }
    if (await ask(who, `${o.name}, ${won(o.price)}이에요.\n${ME.call}, 이 옷으로 할래요?`, ["살래요!", "더 볼래요"]) !== 0) continue;
    spend(o.price); S.clothes.push(o.id); hud(); $("#panel").classList.add("hide");
    await fade(() => { S.outfit = o.id; }); Sound.fx("buy"); save(); if (Net.room) Net.push(true);
    await say(who, `${josa(o.name, "을/를")} 샀어요! 바로 입어 봤는데 정말 잘 어울려요! ✨`, "다른 옷으로 바꾸고 싶으면\n메뉴의 ⚔️ 장비에서 언제든 골라 입을 수 있어요!");
  }
}
async function shop(k) {
  if (k.shop === "clothes") return clothesShop(k);
  if (k.shop === "wand" || k.shop === "broom") return magicShop(k);
  const list = ITEMS[k.shop], who = k.name, h = HOUSES.find(h => h.id === k.room); let i = 0;
  k.dir = (P.dir + 2) % 4; await say(who, k.hi); k.dir = k.face;
  for (;;) {
    i = await grid(h.name, "💰 " + won(S.coin), list.map(it => ({ icon: itemIcon(it), name: it.name, sub: S.own.includes(it.id) ? "가지고 있어요" : won(it.price), cls: S.own.includes(it.id) ? "have" : !canPay(it.price) ? "poor" : "", desc: it.desc })), 6, i);
    if (i < 0) break;
    const it = list[i];
    if (S.own.includes(it.id)) { await say(who, `${josa(it.name, "은/는")} 벌써 ${ME.nick} 거란다!`); continue; }
    if (!canPay(it.price)) { Sound.fx("bad"); await say(who, `${josa(it.name, "을/를")} 사려면 ${won(it.price - S.coin)}이 더 필요해.\n퀴즈를 풀고 다시 오렴! 기다리고 있을게.`); continue; }
    if (await ask(who, `${it.name}, ${won(it.price)}이야.\n${ME.call}, 이걸로 할래?`, ["살래요!", "더 볼래요"]) !== 0) continue;
    spend(it.price); S.own.push(it.id); Sound.fx("buy"); hud();
    let m = "집에 가서 메뉴의 가방을 열면\n방에 예쁘게 놓을 수 있어!";
    if (k.shop === "pet") { S.pet = it.id; Object.assign(pet, { px: P.px, py: P.py }); m = "이제부터 졸졸 따라다닐 거야. 잘 부탁해!"; }
    if (k.shop === "hat") { if (it.shoes) { S.shoes = true; m = "발이 번개처럼 빨라졌어! 슈웅~"; } else { S.hat = it.id; m = "바로 써 봤어. 정말 잘 어울린다!"; } }
    save(); await say(who, `${josa(it.name, "을/를")} 손에 넣었다!\n${m}`); await checkAll();
  }
}
async function checkAll() {
  if (S.done || S.own.length < ALL.length) return; S.done = true; Sound.fx("level");
  await say("촌장님", `${ME.call}! 마을의 보물을 전부 모았구나!`, `이제 ${ME.nick}는 우리 마을의 전설이란다.\n열심히 생각하고, 차곡차곡 모은 결과야. 정말 축하한다!`, "★ 도감 완성! ★\n퀴즈는 언제든지 계속 풀 수 있어!");
}
async function menu() {
  let i = 0;
  for (;;) {
    const M = [["map", "🗺️", "마을 지도", "마을 어디에 무엇이 있는지 봐요"], ["bag", "🎒", "가방", "일반 물건을 놓고, 장비를 끼고 빼요"], ["gear", "⚔️", "장비", "모자·옷·신발·지팡이·빗자루·펫을 골라 껴요"], ["book", "📖", "도감", "물건·작물·물고기를 얼마나 모았는지 봐요"], ["online", "👫", Net.room ? `같이 놀기 (${Net.room})` : "같이 놀기", Net.room ? `친구 ${Net.list().length}명이 같이 있어요` : "가족 방 코드로 친구와 한 마을에서 놀아요"], ["stat", "🏆", "기록판", "퀴즈와 놀이 기록을 봐요"], ...(S.spells.includes(SPELL.id) || S.magic.includes("wand") ? [["spell", "🪄", "마법책", S.spells.includes(SPELL.id) ? "쓸 수 있는 마법을 보고 외워요" + ui(" (V 키)", "") : "배울 수 있는 마법을 봐요"]] : []), 
      ["music", S.music ? "🎵" : "🔇", "음악 " + (S.music ? "켜짐" : "꺼짐"), "누르면 바뀌어요" + ui(" (M 키)", "")], ["title", "🏡", "처음 화면", "저장하고 처음 화면으로 가요"], ["name", "✏️", "이름 바꾸기", "지금 이름은 " + ME.name]];
    if (document.fullscreenEnabled) M.push(["full", "📱", "전체 화면", "화면을 가득 채우거나 되돌려요"]);
    i = await grid("메뉴", `💰 ${won(S.coin)}   ${clockText()}`, M.map(([, a, n, d]) => ({ icon: itemIcon({ icon: a }), name: n, desc: d })), 4, i);
    if (i < 0) return;
    const id = M[i][0];
    if (id === "bag" && await bag()) return;
    if (id === "book") await dexMenu();
    if (id === "gear") await equipPanel();
    if (id === "online") { await onlineMenu(); return; }
    if (id === "spell") { if (await spellBook()) return; }
    if (id === "stat") await recordsPanel();
    if (id === "map") await townMap();
    if (id === "music") { S.music = !S.music; Sound.set({ music: S.music }); }
    if (id === "title") { save(); setTimeout(title, 0); return; }
    if (id === "name") {
      const p = $("#panel"); p.innerHTML = `<h2><div>이름 바꾸기</div></h2><div class="naming"></div>`;
      const v = await askName(p.querySelector(".naming"), ME.name, true); if (v) { S.name = v; showNames(); toast(`이제부터 내 이름은 ${v}!`); }
    }
    if (id === "full") try { await (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()); } catch (e) { }
    save();
  }
}

// ───────── 연못 낚시 ─────────
// w: 잘 잡히는 정도, ms: 찌가 물속에 들어간 뒤 당길 수 있는 시간(짧을수록 어려워요), coin: 받는 용돈
const FISH = [
  { id: "crucian", name: "붕어", icon: "🐟", w: 30, ms: 1100, coin: 20, say: "반짝반짝 은빛 붕어!" },
  { id: "shrimp", name: "새우", icon: "🦐", w: 18, ms: 1000, coin: 15, say: "톡톡 튀는 새우!" },
  { id: "tropical", name: "열대어", icon: "🐠", w: 14, ms: 900, coin: 30, say: "알록달록 예쁜 열대어!" },
  { id: "frog", name: "개구리", icon: "🐸", w: 10, ms: 1000, coin: 10, say: "개굴개굴! 깜짝 놀라 폴짝 뛰어갔어요." },
  { id: "crab", name: "꽃게", icon: "🦀", w: 9, ms: 850, coin: 40, say: "집게발 조심! 꽃게예요." },
  { id: "boot", name: "낡은 장화", icon: "👢", w: 8, ms: 1200, coin: 0, say: "앗, 이건 물고기가 아니잖아요! 하하." },
  { id: "puffer", name: "복어", icon: "🐡", w: 6, ms: 750, coin: 60, say: "볼이 빵빵한 복어!" },
  { id: "turtle", name: "거북이", icon: "🐢", w: 3, ms: 700, coin: 80, say: "느릿느릿 거북이! 인사하고 놓아줬어요." },
  { id: "octopus", name: "문어", icon: "🐙", w: 3, ms: 650, coin: 100, say: "연못에 문어가?! 정말 신기해요!" },
  { id: "gold", name: "황금 붕어", icon: "🌟🐟", w: 1.5, ms: 550, coin: 300, say: "번쩍번쩍! 전설의 황금 붕어예요!" },
];
const FISH_TRIES = 5, FISH_REST = 60; // 한 번에 던질 수 있는 횟수, 다시 낚시할 수 있을 때까지 쉬는 시간(초)
function pickFish() { let r = Math.random() * FISH.reduce((a, f) => a + f.w, 0); return FISH.find(f => (r -= f.w) < 0) || FISH[0]; }
async function fishing(n) {
  if (n.fishRest > tNow) return say(n.name, "물고기들이 깜짝 놀라 숨었나 봐.\n조금 있다가 다시 해 보자!");
  await say(n.name, "찌가 물속으로 쏙 들어가면\n그때 바로 '당기기!'를 누르는 거야!", "너무 빨리 당기면 물고기가 도망가니까\n잘 보고 있어야 해!");
  const box = $("#fish"); box.classList.remove("hide");
  box.innerHTML = `<h2><div>🎣 연못 낚시</div><span></span></h2><canvas width="160" height="64"></canvas><div class="msg"></div><div class="row"></div>`;
  const c = box.querySelector("canvas"), g = c.getContext("2d"), msg = box.querySelector(".msg"), row = box.querySelector(".row");
  g.imageSmoothingEnabled = false;
  const F = { st: "idle", t: 0, x: 110, y: 36, fish: null, alive: true };
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const paintPond = () => {
    const now = performance.now() / 1000, dt = now - F.t;
    R(0, 0, 160, 64, "#57b5e8"); R(0, 40, 160, 24, "#4aa6dc");
    for (let i = 0; i < 14; i++) R((i * 37 + now * 8 * (i % 2 ? 1 : -1)) % 176 - 8, 6 + (i * 13) % 54, 6, 1, "#a8e0fa");
    R(0, 0, 22, 64, "#8ed36b"); R(22, 0, 2, 64, "#d8b877"); for (let y = 4; y < 64; y += 9) R(4 + (y % 3) * 4, y, 1, 3, "#6fb552");
    for (const [x, y] of [[132, 52], [40, 56], [148, 14]]) { R(x - 6, y - 2, 12, 4, "#4f9a44"); R(x - 4, y - 3, 8, 6, "#5fbf57"); R(x, y - 3, 1, 3, "#4f9a44"); }
    for (const x of [26, 29, 33]) { R(x, 40, 1, 24, "#4f9a44"); R(x - 1, 38 + (x % 3), 3, 5, "#8a5c38"); }
    R(0, 0, 3, 3, "#7a4a34"); for (let i = 0; i < 24; i++) R(2 + i, 2 + i * .25, 1, 1, "#7a4a34"); // 낚싯대
    const tip = [26, 8];
    if (F.st === "idle") { R(tip[0], tip[1], 1, 16, "#ffffffaa"); return; }
    let by = F.y + Math.round(Math.sin(now * 3) * .6);
    if (F.st === "wait") {
      const sx = F.x - 30 + Math.min(1, dt / 2.5) * 24; g.globalAlpha = .25; R(sx - 6, F.y + 6, 12, 3, "#1d3a5a"); R(sx - 4, F.y + 5, 8, 5, "#1d3a5a"); g.globalAlpha = 1;
      if (Math.sin(now * 9 + F.x) > .96) by += 1; // 톡톡 건드리는 척
    }
    if (F.st === "bite") { by += 3; const r = 3 + ((now * 20) % 8); g.strokeStyle = "#fff"; g.beginPath(); g.ellipse(F.x + 1.5, F.y + 4, r, r / 2.5, 0, 0, 7); g.stroke(); }
    g.strokeStyle = "#ffffffaa"; g.beginPath(); g.moveTo(tip[0], tip[1]); g.quadraticCurveTo((tip[0] + F.x) / 2, F.y - 4, F.x + 1.5, by); g.stroke();
    if (F.st !== "catch") { R(F.x, by, 3, 3, "#e0483e"); R(F.x, by + 3, 3, 2, "#fff"); R(F.x + 1, by - 2, 1, 2, "#3a2430"); }
    if (F.st === "bite") { R(F.x + 6, F.y - 14, 3, 8, "#ffd84a"); R(F.x + 6, F.y - 4, 3, 3, "#ffd84a"); }
    if (F.st === "catch" && F.fish) { const k = Math.min(1, dt / .7), fy = F.y - 4 - Math.sin(k * Math.PI) * 22 - k * 6; g.drawImage(iconSprite(F.fish.icon, 24), Math.round(F.x - 10), Math.round(fy)); for (let i = 0; i < 6; i++) R(F.x + Math.cos(i) * (6 + dt * 30), F.y + 4 - Math.abs(Math.sin(i * 2)) * dt * 26 + dt * dt * 40, 2, 2, "#d8f3ff"); }
  };
  const loop = () => { if (!F.alive) return; paintPond(); requestAnimationFrame(loop); }; loop();
  const buttons = labels => new Promise(res => {
    const btns = labels.map((l, i) => { const b = document.createElement("button"); b.textContent = l; b.onclick = () => { nav = null; res(i); }; return b; });
    row.replaceChildren(...btns); setNav(btns, labels.length, () => { nav = null; res(labels.length - 1); });
  });
  const set = (st, text) => { F.st = st; F.t = performance.now() / 1000; if (text !== undefined) msg.textContent = text; };
  let got = 0, sum = 0, cast = 0;
  try {
    for (; cast < FISH_TRIES; cast++) {
      box.querySelector("h2 span").textContent = `${cast + 1} / ${FISH_TRIES}`;
      if (await buttons(["🎣 던지기", "그만하기"]) !== 0) break;
      Sound.fx("move"); F.x = ri(70, 140); F.y = ri(24, 44); F.fish = pickFish();
      set("wait", "두근두근… 찌를 잘 보세요!");
      const pull = buttons(["❗ 당기기!", "그만하기"]);
      let r = await Promise.race([pull, wait(1300 + Math.random() * 2700).then(() => "bite")]);
      if (r === 1) break;
      if (r === 0) { Sound.fx("bad"); set("idle", "앗, 너무 빨리 당겼어요!\n물고기가 놀라서 도망갔어요."); continue; }
      set("bite", "❗ 지금이에요! 당기기!"); Sound.fx("blip");
      r = await Promise.race([pull, wait(F.fish.ms).then(() => "late")]);
      if (r === 1) break;
      if (r === "late") { Sound.fx("bad"); set("idle", "아쉬워요! 물고기가 미끼만 먹고 갔어요.\n다음엔 조금 더 빨리 당겨 봐요."); continue; }
      const f = F.fish, first = !S.fish[f.id];
      S.fish[f.id] = (S.fish[f.id] || 0) + 1; S.coin += f.coin; sum += f.coin; got++; hud(); save();
      Sound.fx("good"); if (f.coin) setTimeout(() => Sound.fx("coin"), 380);
      set("catch", `${josa(f.name, "을/를")} 낚았어요! ${f.say}` + (f.coin ? `\n용돈 ${won(f.coin)}을 받았어요!` : "") + (first ? "  🆕 물고기 도감에 올렸어요!" : ""));
      await wait(500);
    }
  } finally { F.alive = false; box.classList.add("hide"); }
  if (!cast) return say(n.name, "그래, 낚시하고 싶을 때 언제든 와!");
  n.fishRest = tNow + FISH_REST;
  await say(n.name, got ? `오늘 ${got}번이나 낚았네! 대단한걸?\n${sum ? `번 용돈은 모두 ${won(sum)}이야.` : "다음엔 진짜 물고기를 낚아 보자!"}` : "오늘은 물고기들이 숨바꼭질을 하나 봐.\n다음에 또 하자!");
  await checkFish();
}
async function checkFish() { // 물고기를 모두 낚으면 축하
  if (S.fishDone || FISH.some(f => !S.fish[f.id])) return; S.fishDone = true; Sound.fx("level");
  await say("낚시꾼 삼촌", `${ME.call}! 연못 친구들을 전부 만났구나!\n이제 진짜 낚시왕이야!`);
}
// ───────── 눈길 썰매 경주 (꽁꽁 언 연못) ─────────
// 구불구불한 눈길을 직접 조종해서 달려요. 위·아래로 움직여 바위와 눈사람을 피하고, ⭐를 먹으면 쌩! 🪙는 용돈.
// 눈길 밖 깊은 눈에서는 느려져요. 마을 친구 4명은 너무 앞서가면 살살 기다려 줘요 (어렵지 않게)
const RACE_LEN = 2000, RACE_REST = 40, RACE_PRIZE = [100, 60, 40, 20, 20]; // 1등을 세 번 하면 300원
let raceRest = 0;
async function sledRace(on) { // on: 같이 놀기 친구와 경주할 때 { host, key }
  const M0 = on && Net.match;
  if (on && (!M0 || M0.t !== on.key)) return;
  if (!on && Net.room && Net.status === "on" && Net.list().length) {
    const r0 = await ask("🛷 썰매 경주", "누구랑 경주할까요?", ["마을 친구들과", "👫 같이 놀기 친구와", "다음에 할래요"]);
    if (r0 === 1) return inviteGame("sled"); if (r0 !== 0) return;
  } else if (!on && raceRest > tNow) return say("🛷 썰매 경주", "친구들이 숨을 고르고 있어요. 헥헥!\n조금 있다가 다시 경주하자!");
  const pool = [...NPCS, ...KEEPERS, ...FOLK].filter(q => q.look && !q.icon).filter((q, i, a) => a.indexOf(q) === i);
  const rivals = [];
  if (on) { // 같이 놀기 친구들
    for (const [id, n] of Object.entries(M0.j || {})) { if (id === myPid) continue; const f = Net.list().find(q => q.id === id); if (!f) continue; let look; try { look = JSON.parse(f.lk); if (look.hat && !HATS[look.hat.sprite]) delete look.hat; } catch (e) { look = LOOKS[1]; } rivals.push({ name: n, look, remote: id }); }
  } else {
    while (rivals.length < 4 && pool.length) rivals.push(pool.splice(rnd(pool.length), 1)[0]);
    if (await ask("🛷 썰매 경주", `구불구불 눈길에서 썰매 경주를 해요!\n오늘의 선수: ${rivals.map(q => q.name).join(", ")}`, ["출발 준비!", "다음에 할래요"]) !== 0) return;
  }
  if (!on) await say("🛷 썰매 경주", ui("썰매는 저절로 앞으로 달려요.\n▲▼ 버튼이나 방향키(↑↓)로 위아래로 움직여요!", "썰매는 저절로 앞으로 달려요.\n▲▼ 버튼을 꾹 누르거나, 가고 싶은 곳을 화면에서 꾹 눌러요!"),
    "🪨 바위랑 ⛄ 눈사람은 피하고,\n⭐ 별을 먹으면 쌩~ 빨라져요! 🪙 동전은 용돈이에요.\n하얀 눈길 밖으로 나가면 느려지니 조심!");
  const box = $("#fish"); box.classList.remove("hide"); box.classList.add("race");
  box.innerHTML = `<h2><div>🛷 눈길 썰매 경주</div><span></span></h2><canvas width="640" height="360"></canvas><div class="msg"></div><div class="row"></div>`;
  const c = box.querySelector("canvas"), g = c.getContext("2d"), msg = box.querySelector(".msg"), row = box.querySelector(".row"), info = box.querySelector("h2 span");
  g.imageSmoothingEnabled = false;
  const VW = 320, VH = 180, HALF = 34, PX = 80; // 화면 점 크기 (두 배로 그린다), 눈길 반쪽 폭, 내 썰매의 화면 가로 위치
  let sd = on ? (M0.seed >>> 0) || 1 : rnd(1e9) + 1; // 같이 경주하면 모두 같은 눈길
  const rng = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const RI = (a, b) => a + Math.floor(rng() * (b - a + 1)), PK = a => a[Math.floor(rng() * a.length)];
  const ph1 = rng() * 6, ph2 = rng() * 6;
  const cy = x => { const k = Math.min(1, Math.max(0, (x - 120) / 300)); return Math.max(54, Math.min(128, 92 + k * (40 * Math.sin(x / 230 + ph1) + 14 * Math.sin(x / 97 + ph2)))); }; // 눈길 가운데
  // 장애물·별·동전 놓기
  const things = [];
  for (let x = 380; x < RACE_LEN - 150; x += RI(150, 220)) things.push({ x, y: cy(x) + RI(-20, 20), k: PK(["🪨", "⛄", "🪨"]) });
  for (let x = 520; x < RACE_LEN - 200; x += RI(330, 450)) things.push({ x, y: cy(x) + RI(-16, 16), k: "⭐" });
  for (let x = 300; x < RACE_LEN - 150; x += RI(220, 300)) { const o = RI(-18, 18); for (let i = 0; i < 3; i++) things.push({ x: x + i * 16, y: cy(x + i * 16) + o, k: "🪙" }); }
  const clear = t => !things.some(o => o !== t && o.k !== "🪙" && t.k !== "🪙" && Math.abs(o.x - t.x) < 30 && Math.abs(o.y - t.y) < 18);
  for (let i = things.length - 1; i >= 0; i--) if (things[i].k !== "🪙" && !clear(things[i])) things.splice(i, 1); // 너무 붙어 있으면 하나만
  const trees = []; for (let x = -40; x < RACE_LEN + 400; x += RI(18, 34)) { const side = rng() < .5 ? -1 : 1; trees.push({ x, y: cy(x) + side * (HALF + RI(14, 40)) }); }
  const COLORS = ["#e0483e", "#3a8ee0", "#3fae5a", "#f0a030", "#a45ad8"], LANES = [0, -24, -12, 12, 24];
  const me = { look: myLook(), name: ME.name, me: 1 };
  const racers = [me, ...rivals].map((q, i) => ({ q, lane: LANES[i], x: 0, y: cy(0) + LANES[i], v: 0, col: COLORS[i], base: 80 + Math.random() * 12, ph: Math.random() * 7, skill: .55 + Math.random() * .3, saw: new Map(), hit: new Set(), boost: 0, slip: 0, done: 0, say: "", sayT: 0 }));
  const mine = racers[0]; let boost = 0, spin = 0, coins = 0, hits = 0;
  sledRace.now = { racers, things, cy, get coins() { return coins; }, get hits() { return hits; } }; // 시험용으로 들여다보기
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  let st = "count", t0 = performance.now() / 1000, last = t0, order = [], alive = true, steer = 0, aim = null, camX = 0;
  if (on) t0 += (M0.st - Net.now()) / 1000 - 3; // 연 사람이 정한 출발 시각에 맞춰 3, 2, 1
  let sendT = 0, sending = false, lateT = 0;
  let chain = Promise.resolve(); // 차례대로 보낸다 (도착 표시가 늦게 온 위치에 덮이지 않게)
  const putMe = (v, must) => { if (sending && !must) return; sending = true; chain = chain.then(() => Net.putMatch("r/" + myPid, v)).catch(() => { }).finally(() => { sending = false; }); return chain; };
  // 조종: 버튼, 방향키, 화면 꾹 누르기
  const keys = { up: 0, down: 0 };
  const onKey = e => {
    const up = e.code === "ArrowUp" || e.code === "KeyW", dn = e.code === "ArrowDown" || e.code === "KeyS";
    if (up || dn || e.code === "Space" || e.code === "Enter" || e.code === "ArrowLeft" || e.code === "ArrowRight") { e.preventDefault(); e.stopImmediatePropagation(); }
    if (up) keys.up = e.type === "keydown" ? 1 : 0; if (dn) keys.down = e.type === "keydown" ? 1 : 0;
    if (e.type === "keydown" && (e.code === "Escape" || e.code === "KeyX" || e.code === "Backspace")) { e.preventDefault(); e.stopImmediatePropagation(); stopIt(); }
  };
  addEventListener("keydown", onKey, true); addEventListener("keyup", onKey, true);
  const hold = (b, d) => { const on = e => { e.preventDefault(); d > 0 ? keys.down = 2 : keys.up = 2; b.classList.add("on"); }, off = () => { d > 0 ? keys.down = 0 : keys.up = 0; b.classList.remove("on"); };
    b.addEventListener("pointerdown", on); ["pointerup", "pointerleave", "pointercancel"].forEach(t => b.addEventListener(t, off)); b.addEventListener("contextmenu", e => e.preventDefault()); };
  const toY = e => { const r = c.getBoundingClientRect(); return (e.clientY - r.top) / r.height * VH; };
  c.addEventListener("pointerdown", e => { e.preventDefault(); c.setPointerCapture(e.pointerId); aim = toY(e); });
  c.addEventListener("pointermove", e => { if (aim !== null) aim = toY(e); });
  ["pointerup", "pointercancel"].forEach(t => c.addEventListener(t, () => { aim = null; }));
  c.style.touchAction = "none";
  const sled = (r, x, y, now, tilt) => { // y: 썰매 날이 닿는 곳
    const wob = r.slip > 0 || (r.q.me && spin > 0) ? Math.round(Math.sin(now * 30) * 2) : 0;
    R(x + 1, y, 18, 2, "#00000022");
    g.drawImage(charSprite(r.q.look, 3, 0), x + 1 + wob, y - 26 + tilt);
    R(x, y - 6 + tilt, 17, 5, r.col); R(x, y - 6 + tilt, 17, 1, "#ffffff66"); R(x + 15, y - 9 + tilt, 3, 4, r.col);
    R(x - 1, y + tilt, 20, 1, "#6a4a30"); R(x + 18, y - 2 + tilt, 1, 2, "#6a4a30");
    if (r.q.me) { R(x + 7, y - 30, 3, 3, "#ffd84a"); R(x + 8, y - 27, 1, 1, "#ffd84a"); }
    if (r.sayT > now) g.drawImage(iconSprite(r.say, 10), x + 17, y - 30);
  };
  const paint = now => {
    g.setTransform(2, 0, 0, 2, 0, 0);
    R(0, 0, VW, VH, "#f4f8ff"); // 깊은 눈
    for (let i = 0; i < 40; i++) { const sx = ((i * 97 - camX * .9) % (VW + 20) + VW + 20) % (VW + 20) - 10; R(sx, (i * 37) % VH, 3, 1, "#dfe8f4"); }
    for (let sx = 0; sx < VW; sx += 2) { const wx = sx + camX, y = cy(wx); R(sx, y - HALF, 2, HALF * 2, "#d4e6f6"); R(sx, y - HALF, 2, 2, "#b8d2ea"); R(sx, y + HALF - 2, 2, 2, "#b8d2ea"); } // 다져진 눈길
    for (let sx = -((camX) % 24); sx < VW; sx += 24) { const wx = sx + camX, y = cy(wx); R(sx, y - HALF - 6, 1, 6, "#e0483e"); R(sx, y + HALF, 1, 6, "#3a8ee0"); } // 깃발 기둥
    const sxS = 20 - camX; if (sxS > -4) R(sxS, cy(20) - HALF, 2, HALF * 2, "#fff");
    const fx = RACE_LEN - camX; if (fx > -8 && fx < VW + 8) { const fy = cy(RACE_LEN); for (let y = fy - HALF; y < fy + HALF; y += 4) { const a = (y / 4) % 2 ? "#333" : "#fff", b = (y / 4) % 2 ? "#fff" : "#333"; R(fx, y, 2, 2, a); R(fx + 2, y, 2, 2, b); R(fx, y + 2, 2, 2, b); R(fx + 2, y + 2, 2, 2, a); } R(fx - 1, fy - HALF - 12, 2, 12, "#8a5c38"); R(fx + 1, fy - HALF - 12, 9, 6, "#ffd84a"); }
    const ents = [];
    for (const t of trees) { const sx = t.x - camX; if (sx > -12 && sx < VW + 12) ents.push({ y: t.y, f: () => { R(sx - 1, t.y - 3, 2, 4, "#8a5c38"); R(sx - 6, t.y - 9, 12, 6, "#3f8a4a"); R(sx - 4, t.y - 14, 8, 6, "#4f9a55"); R(sx - 2, t.y - 18, 4, 5, "#5faa62"); R(sx - 3, t.y - 14, 6, 1, "#fff"); R(sx - 5, t.y - 9, 10, 1, "#fff"); } }); }
    for (const t of things) { if (t.got) continue; const sx = t.x - camX; if (sx > -12 && sx < VW + 12) { const bob = t.k === "⭐" || t.k === "🪙" ? Math.round(Math.sin(now * 5 + t.x) * 1.5) : 0; ents.push({ y: t.y, f: () => { if (t.k !== "🪙") R(sx - 6, t.y, 12, 2, "#00000018"); g.drawImage(iconSprite(t.k, t.k === "🪙" ? 9 : 13), Math.round(sx - (t.k === "🪙" ? 4 : 6)), t.y - (t.k === "🪙" ? 10 : 13) + bob); } }); } }
    for (const r of racers) { const sx = Math.round(r.x - camX - 9); if (sx > -30 && sx < VW + 10) ents.push({ y: r.y, f: () => { if (r.v > 40 && st !== "count") for (let k = 0; k < 3; k++) R(sx - 2 - ((now * 60 + k * 5) % 12), r.y - 1 - (k % 2) * 2, 2, 2, boost > 0 && r.q.me ? "#ffd84a" : "#fff"); sled(r, sx, Math.round(r.y), now, 0); } }); }
    ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
    if (aim !== null) { R(PX - 30, aim, 4, 1, "#ffd84a88"); }
    // 위쪽 작은 지도
    R(100, 2, 120, 4, "#00000022"); R(218, 1, 2, 6, "#333"); racers.forEach(r => R(100 + Math.min(1, r.x / RACE_LEN) * 116, r.q.me ? 0 : 2, r.q.me ? 4 : 3, r.q.me ? 7 : 3, r.col));
    g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = "center"; g.font = "bold 12px sans-serif";
    for (const r of racers) { const sx = (r.x - camX - 9) * 2; if (sx < -60 || sx > VW * 2 + 60) continue; const nm = r.q.me ? "⭐ " + r.q.name : r.q.name, w = g.measureText(nm).width + 8, x = sx - 6 - w / 2, y = r.y * 2 - 4; g.fillStyle = "#00000066"; g.fillRect(x - w / 2, y - 11, w, 15); g.fillStyle = r.q.me ? "#ffd84a" : "#fff"; g.fillText(nm, x, y); }
    g.textAlign = "left"; g.font = "bold 16px sans-serif"; g.fillStyle = "#2a3a5a"; g.fillText(`🪙 ${coins}`, 10, 22); if (boost > 0) { g.fillStyle = "#e08a00"; g.fillText("⭐ 쌩쌩!", 10, 44); }
    g.textAlign = "center";
    if (st === "count" && now < t0) { g.font = "bold 28px sans-serif"; g.fillStyle = "#2a3a5a"; g.fillText("친구들을 기다려요…", VW, VH); }
    else if (st === "count") { const k = 3 - Math.floor(now - t0); g.font = "bold 64px sans-serif"; g.fillStyle = "#fff"; g.strokeStyle = "#2a3a5a"; g.lineWidth = 6; const s = k > 0 ? String(k) : "출발!"; g.strokeText(s, VW, VH + 20); g.fillText(s, VW, VH + 20); }
  };
  const step = now => {
    const dt = Math.min(.05, now - last); last = now;
    if (st === "count" && now - t0 >= 3) { st = "go"; Sound.fx("level"); msg.textContent = "출발! 눈길을 따라 조종해요!"; }
    if (st === "count" && now >= t0 && Math.floor(now - t0) !== Math.floor(now - t0 - dt)) Sound.fx("blip");
    boost = Math.max(0, boost - dt); spin = Math.max(0, spin - dt);
    if (st === "go" || st === "end") for (const r of racers) {
      if (r.done) { r.v *= Math.exp(-2.5 * dt); r.x += r.v * dt; continue; }
      if (r.q.me) {
        let s = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
        if (aim !== null) { const d = aim - r.y; s = Math.abs(d) < 3 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 12); }
        if (spin > 0) s = 0;
        r.y = Math.max(20, Math.min(VH - 6, r.y + s * 78 * dt)); steer = s;
        const off = Math.abs(r.y - cy(r.x)) > HALF;
        const target = spin > 0 ? 12 : boost > 0 ? 140 : off ? 45 : 96;
        r.v += (target - r.v) * Math.min(1, dt * (boost > 0 ? 4 : 1.6));
        if (off && Math.random() < dt * 2) { msg.textContent = "눈길 밖은 푹푹 빠져서 느려요! 하얀 길로!"; }
        for (const t of things) {
          if (t.got || Math.abs(t.x - r.x) > 11 || Math.abs(t.y - r.y) > (t.k === "🪙" ? 9 : 8)) continue;
          if (t.k === "🪙") { t.got = 1; coins++; Sound.fx("coin"); }
          else if (t.k === "⭐") { t.got = 1; boost = 1.8; Sound.fx("jump"); r.say = "⭐"; r.sayT = now + 1; msg.textContent = "⭐ 쌩쌩! 빨라졌어요!"; }
          else if (spin <= 0 && boost <= 0) { t.got = 1; spin = .7; hits++; r.v *= .35; Sound.fx("boing"); r.say = "💫"; r.sayT = now + .9; msg.textContent = t.k === "⛄" ? "앗, 눈사람에 쿵! 괜찮아, 다시 출발!" : "앗, 바위에 쿵! 괜찮아, 다시 출발!"; }
          else if (boost > 0) { t.got = 1; Sound.fx("toss"); } // 부스터 중에는 튕겨 낸다
        }
      } else if (r.q.remote) { // 같이 놀기 친구: 친구가 보낸 위치를 부드럽게 따라간다
        const m = Net.match, d = m && m.t === on.key && m.r && m.r[r.q.remote];
        if (d && typeof d.x === "number") { r.tx = d.x + (d.v || 0) * .1; r.y += (d.y - r.y) * Math.min(1, dt * 8); r.v = d.v || 0; }
        if (r.tx != null) { r.x += (r.tx - r.x) * Math.min(1, dt * 6); if (r.v) r.tx += r.v * dt; }
        if (d && d.f) { r.done = 1; r.fT = d.f; order.push(r); r.say = "🎉"; r.sayT = now + 2; }
        if (d && d.q && !r.gone) { r.gone = 1; r.say = "👋"; r.sayT = now + 3; }
        if (!r.gone && !Net.list().some(q => q.id === r.q.remote)) { r.lost = r.lost || now; if (now - r.lost > 8) r.gone = 1; } else r.lost = 0;
        continue;
      } else { // 컴퓨터가 조종하는 친구: 앞을 보고 피하고, 별을 먹고, 가끔은 못 피해서 쿵!
        let ty = cy(r.x + 30) + r.lane * .7;
        if (r.slip <= 0) for (const t of things) {
          if (t.got || t.k === "🪙" || t.x < r.x + 4 || t.x > r.x + 70 || r.hit.has(t)) continue;
          if (!r.saw.has(t)) r.saw.set(t, Math.random() < (t.k === "⭐" ? .5 : r.skill)); // 알아챘나?
          if (!r.saw.get(t)) continue;
          if (t.k === "⭐") { ty = t.y; break; }
          if (Math.abs(t.y - ty) < 15) { ty = t.y + (ty >= t.y ? 17 : -17); break; }
        }
        const s = r.slip > 0 ? 0 : Math.max(-1, Math.min(1, (ty - r.y) / 10));
        r.y = Math.max(20, Math.min(VH - 6, r.y + s * 70 * dt));
        const off = Math.abs(r.y - cy(r.x)) > HALF;
        let target = r.slip > 0 ? 12 : r.boost > 0 ? 128 : off ? 45 : r.base + Math.sin(now * 1.3 + r.ph) * 5;
        const gap = r.x - mine.x;
        if (r.boost <= 0 && r.slip <= 0) { if (gap > 70) target *= .7; else if (gap > 25) target *= .88; else if (gap < -180) target *= 1.2; } // 너무 멀어지지 않게
        r.slip = Math.max(0, r.slip - dt); r.boost = Math.max(0, r.boost - dt);
        r.v += (target - r.v) * Math.min(1, dt * 1.6);
        for (const t of things) { // 친구들은 물건을 없애지 않는다 (내 몫은 그대로)
          if (t.got || t.k === "🪙" || r.hit.has(t) || Math.abs(t.x - r.x) > 11 || Math.abs(t.y - r.y) > 8) continue;
          r.hit.add(t);
          if (t.k === "⭐") { r.boost = 1.5; r.say = "⭐"; r.sayT = now + 1; }
          else if (r.boost <= 0) { r.slip = .7; r.v *= .35; r.say = pick(["💫", "😵", "😅"]); r.sayT = now + 1; }
        }
      }
      r.x += r.v * dt;
      if (r.x >= RACE_LEN) { r.done = 1; order.push(r); if (!r.q.me) { r.say = order.length === 1 ? "🏆" : "🎉"; r.sayT = now + 2; } if (on && r.q.me) putMe({ x: Math.round(r.x), y: Math.round(r.y), v: 0, f: true }, true); }
    }
    if (on && !mine.done && st === "go" && now - sendT > .2) { sendT = now; putMe({ x: Math.round(mine.x), y: Math.round(mine.y), v: Math.round(mine.v) }); }
    camX = mine.x - (PX - 5); // 썰매 가운데(r.x)가 화면 PX - 5에 오도록: 돌·별·눈길·결승선과 같은 자리에서 부딪힌다
    if (mine.done && st === "go") { st = "end"; t0 = now; const k = order.indexOf(mine); msg.textContent = k === 0 ? "🏆 1등으로 들어왔어요!" : `🏁 ${k + 1}등으로 들어왔어요!`; Sound.fx(k === 0 ? "level" : "good"); if (on && racers.some(r => r.q.remote && !r.done && !r.gone)) msg.textContent += " 친구들을 기다려요…"; }
    info.textContent = st === "count" ? "준비~" : `${Math.min(100, Math.round(mine.x / RACE_LEN * 100))}%`;
  };
  const loop = () => { if (!alive) return; const now = performance.now() / 1000; step(now); paint(now); requestAnimationFrame(loop); }; loop();
  msg.textContent = "준비… 곧 출발해요!";
  const upB = document.createElement("button"), dnB = document.createElement("button"), stop = document.createElement("button");
  upB.textContent = "▲ 위로"; dnB.textContent = "▼ 아래로"; stop.textContent = "그만하기"; upB.className = dnB.className = "steer";
  hold(upB, -1); hold(dnB, 1);
  let quit = false, stopIt;
  const over = new Promise(res => { stopIt = () => { quit = true; res(); }; stop.onclick = stopIt; const chk = setInterval(() => { const waitF = on && racers.some(r => r.q.remote && !r.done && !r.gone) && performance.now() / 1000 - t0 < 25; if (!alive || (st === "end" && performance.now() / 1000 - t0 > 1.6 && !waitF)) { clearInterval(chk); res(); } }, 100); });
  row.replaceChildren(upB, dnB, stop); setNav([stop], 1, stopIt);
  try { await over; } finally { alive = false; nav = null; removeEventListener("keydown", onKey, true); removeEventListener("keyup", onKey, true); box.classList.add("hide"); box.classList.remove("race"); }
  if (on) { // 같이 한 경주 정리
    if (quit && !mine.done) putMe({ x: Math.round(mine.x), y: Math.round(mine.y), v: 0, q: 1 }, true);
    await chain;
    if (on.host) setTimeout(() => { const m = Net.match; if (m && m.t === on.key) Net.setMatch(null); }, 6000);
    const m = Net.match, seen = order.slice(), fT = r => (r.q.me ? m && m.r && m.r[myPid] && m.r[myPid].f : r.fT) || 0;
    if (!(quit && !mine.done)) { // 서버 도착 시각으로 등수 (모르면 내가 본 순서)
      const done_ = racers.filter(r => r.done).sort((a, b) => fT(a) && fT(b) ? fT(a) - fT(b) : seen.indexOf(a) - seen.indexOf(b));
      order.length = 0; done_.forEach(r => order.push(r));
    }
  }
  if (quit && !mine.done) return say("🛷 썰매 경주", "다음에 또 같이 경주하자!");
  racers.filter(r => !r.done).sort((a, b) => b.x - a.x).forEach(r => order.push(r));
  const rank = order.indexOf(mine), prize = RACE_PRIZE[rank] + coins;
  S.coin += prize; const rr = rec(on ? "sledF" : "sled", { n: 0, r: [0, 0, 0, 0, 0], coins: 0 }); rr.n++; rr.r[rank]++; rr.coins += coins; hud(); save(); if (!on) raceRest = tNow + RACE_REST;
  setTimeout(() => Sound.fx("coin"), 300);
  const board = order.map((r, i) => `${["🥇", "🥈", "🥉"][i] || "🏅"} ${i + 1}등 ${r.q.name}`).join("\n");
  const got = `용돈 ${won(RACE_PRIZE[rank])}${coins ? ` + 동전 ${won(coins)}` : ""}을 받았어요!`;
  if (on) return say("🏁 같이 경주 결과", board, rank === 0 ? `${ME.call}, 1등이에요! 🏆\n${got}` : `${josa(order[0].q.name, "이/가")} 1등이에요! 다음엔 ${ME.nick}가 이길지도 몰라요!\n\n${got}`);
  await say("🏁 경주 결과", board, rank === 0 ? `${ME.call}, 1등이에요! 정말 멋지게 조종했어요! 🏆\n${got}` : `${order[0].q.name}: "${ME.call}, 정말 잘 달렸어!\n다음엔 네가 1등일지도 몰라!"\n\n${got}`);
}
// ───────── 퀴디치 경기장 ─────────
// 호그와트 가는 길 중간 오른쪽 숲속 비밀 통로 → 퀴디치 시합 (레벨 15부터, 마법 빗자루가 있어야 해요)
// 한 팀 7명: 추격꾼 3 (퀘플을 고리에 넣으면 10점), 몰이꾼 2 (블러저를 쳐서 상대를 방해), 파수꾼 1 (고리 3개를 지킴), 수색꾼 1 (황금 스니치를 잡으면 150점 + 경기 끝)
// 시합은 3분. 스니치를 잡거나 3분이 지나면 끝나고, 점수가 높은 팀이 이겨요
const QUID_LV = 15, QUID_TIME = 180, QUID_SNITCH_T = 50, QUID_PRIZE = { w: 300, d: 150, l: 60 };
const QUID_ROLES = [
  { id: "chaser", name: "추격꾼", icon: "🏐", n: 3, sp: 74, desc: "빨간 공 '퀘플'을 패스하고, 상대편 골대 고리 3개 중 하나에 던져 넣으면 10점!" },
  { id: "beater", name: "몰이꾼", icon: "🏏", n: 2, sp: 72, desc: "방망이로 검은 공 '블러저'를 쳐서 상대 선수를 맞히고, 우리 편을 블러저에서 지켜요." },
  { id: "keeper", name: "파수꾼", icon: "🧤", n: 1, sp: 66, desc: "우리 골대 고리 3개를 지키는 골키퍼! 날아오는 퀘플을 막아요." },
  { id: "seeker", name: "수색꾼", icon: "✨", n: 1, sp: 80, desc: "작고 빠른 '황금 스니치'를 잡으면 150점! 그리고 경기가 바로 끝나요." },
];
const QUID_TEAMS = [{ name: "그리핀도르", icon: "🦁", cloth: "#b8302a", trim: "#ffd84a" }, { name: "슬리데린", icon: "🐍", cloth: "#2f7a45", trim: "#d8dce4" }];
async function quidEnter() {
  const T0 = "⚡ 비밀 통로";
  if (!OP()) {
    if (S.lv < QUID_LV) { Sound.fx("bad"); return say(T0, `나무 사이에 숨은 비밀 통로예요.\n저 너머에서 함성이 들려요! 📣`, `퀴디치 경기장은 레벨 ${QUID_LV}부터 들어갈 수 있어요.\n(지금은 레벨 ${S.lv})`); }
    if (!ownedBrooms().length) { Sound.fx("bad"); return say(T0, "퀴디치는 빗자루를 타고 하는 경기예요!\n마법 빗자루가 있어야 들어갈 수 있어요.", "호그와트의 덤블도어 교수님께 받거나,\n다이애건 앨리의 퀴디치 용품점에서 살 수 있어요."); }
  }
  const broom = myBroom() || ownedBrooms().sort((a, b) => b.speed - a.speed)[0] || BROOM0;
  if (await ask("⚡ 퀴디치 경기장", `비밀 통로 끝에 퀴디치 경기장이 있어요!\n🦁 그리핀도르 대 🐍 슬리데린, 한 경기는 3분이에요.\n${josa(broom.name, "을/를")} 타고 들어갈까요?`, ["들어갈래요!", "다음에 할래요"]) !== 0) return;
  for (;;) {
    const k = await grid("⚡ 포지션 고르기", "🦁 그리핀도르", QUID_ROLES.map(r => ({ icon: itemIcon({ icon: r.icon }), name: r.name, sub: `${r.n}명`, desc: r.desc })), 4, 0, "어떤 선수로 뛸까요? 고르면 설명을 볼 수 있어요");
    if (k < 0) return;
    const role = QUID_ROLES[k];
    const how = { chaser: ui("방향키로 날고, Space로 패스·슛·뺏기!", "화면을 누른 곳으로 날아가고, 아래 단추로 패스·슛·뺏기!"), beater: ui("방향키로 날고, 블러저 가까이에서 Space로 휘둘러요!", "화면을 누른 곳으로 날아가고, 블러저 가까이에서 단추로 휘둘러요!"), keeper: ui("방향키로 고리 앞을 지키고, 퀘플을 막으면 Space로 던져요!", "화면을 누른 곳으로 움직여 고리를 지키고, 막은 퀘플은 단추로 던져요!"), seeker: ui(`방향키로 날다가 스니치 가까이에서 Space로 잡아요!`, "화면을 누른 곳으로 날다가 스니치 가까이에서 단추로 잡아요!") }[role.id];
    const r = await ask(`${role.icon} ${role.name}`, `${role.desc}\n\n${how}`, ["시합 시작!", "다른 포지션 볼래요"]);
    if (r !== 0) continue;
    const out = await quidGame(role, broom);
    if (!out) return say("⚡ 퀴디치 경기장", "다음에 또 시합하자!");
    const [a, b] = out.score, kind = a > b ? "w" : a < b ? "l" : "d";
    const bonus = out.goals * 20 + out.saves * 20 + out.hits * 10 + (out.caught === 0 && out.me === "seeker" ? 100 : 0), prize = QUID_PRIZE[kind] + bonus;
    S.coin += prize; const rr = rec("quid", { n: 0, w: 0, d: 0, l: 0 }); rr.n++; rr[kind]++; hud(); save(); setTimeout(() => Sound.fx("coin"), 300);
    const mine = [out.goals && `골 ${out.goals}번`, out.saves && `선방 ${out.saves}번`, out.hits && `블러저 명중 ${out.hits}번`, out.caught === 0 && out.me === "seeker" && "스니치 잡기!"].filter(Boolean).join(", ");
    await say("🏆 퀴디치 결과", `🦁 그리핀도르 ${a} : ${b} 슬리데린 🐍\n${out.caught === 0 ? "✨ 그리핀도르가 황금 스니치를 잡았어요!" : out.caught === 1 ? "✨ 슬리데린이 황금 스니치를 잡았어요…" : "⏱ 3분이 다 됐어요!"}`,
      `${kind === "w" ? "그리핀도르 승리! 🎉" : kind === "d" ? "비겼어요! 아슬아슬했어요!" : "아쉽게 졌어요. 다음엔 이길 수 있어요!"}${mine ? `\n${ME.nick}의 활약: ${mine}` : ""}\n용돈 ${won(prize)}을 받았어요!`);
    if (await ask("⚡ 퀴디치 경기장", "한 번 더 시합할까요?", ["한 번 더!", "그만할래요"]) !== 0) return;
  }
}
function quidGame(role, broom) {
  return new Promise(resolve => {
    $("#panel").classList.add("hide"); nav = null;
    const box = $("#fish"); box.classList.remove("hide"); box.classList.add("race", "quid");
    box.innerHTML = `<h2><div>⚡ 퀴디치 시합</div><span></span></h2><canvas width="640" height="360"></canvas><div class="msg"></div><div class="row"></div>`;
    const c = box.querySelector("canvas"), g = c.getContext("2d"), msg = box.querySelector(".msg"), row = box.querySelector(".row"), info = box.querySelector("h2 span");
    g.imageSmoothingEnabled = false; c.style.touchAction = "none";
    const VW = 320, VH = 180, WW = 560, WH = 280, CX = WW / 2, CY = WH / 2, RX = WW / 2 - 14, RY = WH / 2 - 10;
    const HOOPS = [[[26, CY - 40], [26, CY], [26, CY + 40]], [[WW - 26, CY - 40], [WW - 26, CY], [WW - 26, CY + 40]]]; // [0] 그리핀도르가 지키는 왼쪽, [1] 슬리데린이 지키는 오른쪽
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rnd_ = (a, b) => a + Math.random() * (b - a);
    const HAIR = ["#3a2418", "#5a3726", "#c8864a", "#e8c070", "#2a1a14", "#8a4a2a", "#d86a3a"];
    const mySp = role.sp * (1 + (broom.speed - 1.5) * .35); // 빠른 빗자루일수록 빨리 난다
    // 선수들
    const P_ = [];
    const spots = { chaser: [[205, CY - 45], [225, CY], [205, CY + 45]], beater: [[170, CY - 70], [170, CY + 70]], keeper: [[48, CY]], seeker: [[150, CY]] };
    let myDone = false;
    for (const t of [0, 1]) for (const r of QUID_ROLES) for (let i = 0; i < r.n; i++) {
      const [sx, sy] = spots[r.id][i], me = !myDone && t === 0 && r.id === role.id && (r.n < 3 || i === 1);
      if (me) myDone = true;
      const tm = QUID_TEAMS[t], look = me ? { ...myLook(), cloth: tm.cloth, pants: "#3a3844", trim: tm.trim, tee: undefined, apron: undefined } : { hair: pick(HAIR), cloth: tm.cloth, pants: "#3a3844", trim: tm.trim, ...(Math.random() < .35 ? { long: true } : {}) };
      const x = t ? WW - sx : sx;
      P_.push({ t, role: r.id, i, me, look, x, y: sy, vx: 0, vy: 0, hx: x, hy: sy, stun: 0, cd: 0, face: t ? 1 : 3, sp: me ? mySp : r.sp * (t ? .93 : 1), hold: 0, swing: 0, said: "", saidT: 0 });
    }
    P_.forEach(p => { if (p.role === "seeker") p.need = p.t ? rnd_(38, 80) : rnd_(32, 72); });
    const me = P_.find(p => p.me), keeperOf = t => P_.find(p => p.t === t && p.role === "keeper"), seekerOf = t => P_.find(p => p.t === t && p.role === "seeker");
    const dirOf = t => t ? -1 : 1; // 공격 방향 (그리핀도르는 오른쪽으로)
    // 공들
    const Q = { x: CX, y: CY, vx: 0, vy: 0, holder: null, fly: null, tag: new Set() };
    const BL = [0, 1].map(i => ({ x: CX, y: CY + (i ? 50 : -50), vx: 0, vy: 0, tgt: null, re: 0, hit: 0, by: -1, cd: 0 }));
    const SN = { x: CX, y: CY, vx: 0, vy: 0, on: false, turn: 0, hide: 0, show: 8 }; // 스니치는 반짝 보였다가 한동안 숨는다
    const snSeen = () => SN.on && SN.hide <= 0;
    const score = [0, 0];
    let off = 0, doneT = 0, caught = -1, goals = 0, saves = 0, hits = 0, st = "count", t0 = performance.now() / 1000, last = t0, alive = true, aim = null, camX = 0, camY = 0, endT = 0, actT = 0, quitT = 0, quit = false;
    const keys = { u: 0, d: 0, l: 0, r: 0 };
    quidGame.now = { P_, Q, BL, SN, score, me, HOOPS, get st() { return st; }, get time() { return gameT; }, act: () => action(), setT: v => { t0 = performance.now() / 1000 + off - 3 - v; }, sim: n => { for (let i = 0; i < n && alive; i++) { off += 1 / 30; step(performance.now() / 1000 + off); } } }; // 시험용 (sim: 시간을 빨리 감기)
    let gameT = 0;
    const say_ = (p, s, long) => { p.said = s; p.saidT = gameT + (long || 1.2); };
    const note = s => { msg.textContent = s; };
    // 움직이기
    const clampEll = p => { const nx = (p.x - CX) / RX, ny = (p.y - CY) / RY, d = nx * nx + ny * ny; if (d > 1) { const k = 1 / Math.sqrt(d); p.x = CX + nx * k * RX; p.y = CY + ny * k * RY; } };
    const steer = (p, tx, ty, sp, dt) => {
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), v = Math.min(sp, d * 4), k = d > .01 ? v / d : 0;
      p.vx += (dx * k - p.vx) * Math.min(1, dt * 5); p.vy += (dy * k - p.vy) * Math.min(1, dt * 5);
    };
    const moveP = (p, dt) => { p.x += p.vx * dt; p.y += p.vy * dt; clampEll(p); if (Math.abs(p.vx) > 6) p.face = p.vx > 0 ? 3 : 1; };
    // 퀘플: 잡기, 던지기
    const grab = p => { Q.holder = p; Q.fly = null; p.hold = 0; };
    const throwQ = (p, tx, ty, kind, speed, err = 0) => {
      const ang = Math.atan2(ty - p.y, tx - p.x) + err, sp = speed || 150;
      Q.holder = null; Q.x = p.x + Math.cos(ang) * 6; Q.y = p.y + Math.sin(ang) * 6; Q.vx = Math.cos(ang) * sp; Q.vy = Math.sin(ang) * sp;
      Q.fly = { kind, t: p.t, by: p, tx, ty, life: kind === "shot" ? 2 : 1.1 }; Q.tag = new Set([p]); Sound.fx("toss");
    };
    const shoot = (p, hoop, err) => { throwQ(p, hoop[0], hoop[1], "shot", 150, err); Q.fly.hoop = hoop; };
    const passTo = (p, q) => { throwQ(p, q.x + q.vx * .25, q.y + q.vy * .25, "pass", 165); Q.fly.to = q; };
    const bestHoop = p => { const k = keeperOf(1 - p.t), H = HOOPS[1 - p.t]; return H.slice().sort((a, b) => Math.abs(b[1] - k.y) - Math.abs(a[1] - k.y) + (Math.random() - .5) * 20)[0]; };
    const nearHoopOf = p => HOOPS[1 - p.t].slice().sort((a, b) => Math.abs(a[1] - p.y) - Math.abs(b[1] - p.y))[0];
    const forwardMate = p => P_.filter(q => q !== p && q.t === p.t && q.role === "chaser" && q.stun <= 0).sort((a, b) => (b.x - a.x) * dirOf(p.t))[0];
    const distGoal = p => Math.abs(HOOPS[1 - p.t][0][0] - p.x);
    const stunP = (p, s) => { p.stun = s; p.vx *= .2; p.vy *= .2; if (Q.holder === p) { Q.holder = null; Q.vx = rnd_(-30, 30); Q.vy = rnd_(-30, 30); } say_(p, "💫", s); };
    // 블러저 치기
    const bludgerTarget = t => { // t 팀이 맞히고 싶은 상대
      const opp = P_.filter(q => q.t !== t && q.stun <= 0 && q.role !== "beater");
      const h = Q.holder && Q.holder.t !== t ? Q.holder : null, sk = SN.on ? seekerOf(1 - t) : null;
      return h || (sk && sk.stun <= 0 ? sk : null) || opp.sort((a, b) => D(a, me) - D(b, me))[0];
    };
    const swingAt = (p, b) => {
      const q = bludgerTarget(p.t); if (!q) return;
      const dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy) || 1;
      b.vx = dx / d * 175; b.vy = dy / d * 175; b.hit = 1.3; b.by = p.t; b.byMe = !!p.me; b.cd = .5; b.tgt = q; b.re = 2.5; p.swing = .3; Sound.fx("boing");
    };
    // 내 행동 (Space / 단추)
    const actLabel = () => {
      if (me.stun > 0) return "💫 어질어질…";
      if (role.id === "chaser") return Q.holder === me ? (distGoal(me) < 230 ? "🏐 슛!" : "🏐 앞으로 패스") : Q.holder && Q.holder.t === 0 ? "🙋 패스 줘!" : Q.holder ? "💥 뺏기" : "🏐 잡기";
      if (role.id === "beater") return "🏏 휘두르기";
      if (role.id === "keeper") return Q.holder === me ? "🏐 던지기" : "🧤 막기";
      return SN.on && SN.hide <= 0 ? "✨ 스니치 잡기" : "✨ 스니치 찾는 중…";
    };
    const action = () => {
      if (st !== "go" || me.stun > 0 || gameT - actT < .25) return; actT = gameT;
      if (role.id === "chaser") {
        if (Q.holder === me) { if (distGoal(me) < 230) shoot(me, nearHoopOf(me), rnd_(-.05, .05)); else { const q = forwardMate(me); if (q) passTo(me, q); } return; }
        if (Q.holder && Q.holder.t === 0) { const h = Q.holder; if (h.role === "keeper" || h.role === "chaser") { passTo(h, me); say_(h, "👍"); } return; }
        if (Q.holder && D(Q.holder, me) < 18) { if (Math.random() < .65) { const h = Q.holder; grab(me); say_(h, "😮"); note("💥 퀘플을 뺏었어요!"); Sound.fx("good"); } else { note("앗, 놓쳤어요! 다시 해 봐요!"); Sound.fx("bad"); } return; }
        if (!Q.holder && D(Q, me) < 16) { grab(me); Sound.fx("ok"); }
        return;
      }
      if (role.id === "beater") {
        me.swing = .3; const b = BL.filter(b => D(b, me) < 24).sort((a, b) => D(a, me) - D(b, me))[0];
        if (b) { swingAt(me, b); note("🏏 딱! 블러저를 날렸어요!"); } else Sound.fx("toss");
        return;
      }
      if (role.id === "keeper") {
        if (Q.holder === me) { const q = forwardMate(me); if (q) passTo(me, q); return; }
        if (Q.fly && Q.fly.t === 1 && D(Q, me) < 18) { grab(me); saves++; note("🧤 막았어요! 멋진 선방!"); Sound.fx("good"); }
        return;
      }
      if (role.id === "seeker" && SN.on && SN.hide <= 0 && D(SN, me) < 15) {
        if (Math.random() < .8) { caught = 0; score[0] += 150; Sound.fx("level"); note("✨ 황금 스니치를 잡았어요! +150점!"); endGame(); }
        else { note("앗, 손끝에서 빠져나갔어요! 다시!"); SN.turn = 0; Sound.fx("bad"); }
      }
    };
    // 조종: 방향키, 화면 누르기
    const onKey = e => {
      const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" }[e.code];
      if (k || e.code === "Space" || e.code === "Enter") { e.preventDefault(); e.stopImmediatePropagation(); }
      if (k) keys[k] = e.type === "keydown" ? 1 : 0;
      if (e.type === "keydown" && !e.repeat && (e.code === "Space" || e.code === "Enter" || e.code === "KeyZ")) action();
      if (e.type === "keydown" && (e.code === "Escape" || e.code === "KeyX" || e.code === "Backspace")) { e.preventDefault(); e.stopImmediatePropagation(); askQuit(); }
    };
    addEventListener("keydown", onKey, true); addEventListener("keyup", onKey, true);
    const toW = e => { const r = c.getBoundingClientRect(); return { x: camX + (e.clientX - r.left) / r.width * VW, y: camY + (e.clientY - r.top) / r.height * VH }; };
    c.addEventListener("pointerdown", e => { e.preventDefault(); c.setPointerCapture(e.pointerId); aim = toW(e); });
    c.addEventListener("pointermove", e => { if (aim) aim = toW(e); });
    ["pointerup", "pointercancel"].forEach(t => c.addEventListener(t, () => { aim = null; }));
    // 컴퓨터 선수들
    const ai = (p, dt) => {
      const dir = dirOf(p.t), opp = 1 - p.t, H = HOOPS[opp], goalX = H[0][0];
      if (p.role === "chaser") {
        if (Q.holder === p) {
          p.hold += dt;
          const foe = P_.find(q => q.t === opp && q.role === "chaser" && q.stun <= 0 && D(q, p) < 18);
          if (Math.abs(goalX - p.x) < 115 && p.hold > .5 && Math.random() < dt * 1.4) return shoot(p, bestHoop(p), rnd_(-.09, .09) * (p.t ? 1.4 : 1));
          if ((foe && Math.random() < dt * 1.6) || p.hold > 5) { const q = forwardMate(p); if (q && (q.x - p.x) * dir > -20) return passTo(p, q); }
          steer(p, goalX - dir * 95, CY + (p.i - 1) * 35 + Math.sin(gameT * 2 + p.i) * 18, p.sp * .92, dt); return;
        }
        const mates = P_.filter(q => q.t === p.t && q.role === "chaser"), k = mates.indexOf(p);
        if (Q.holder && Q.holder.t === p.t) { const h = Q.holder; steer(p, h.x + dir * 55, CY + (k - 1) * 48, p.sp, dt); return; }
        const chasers = mates.filter(q => q.stun <= 0 && !q.me).sort((a, b) => D(a, Q) - D(b, Q));
        if (chasers.indexOf(p) < 2 || Math.abs(Q.x - p.x) < 40) {
          steer(p, Q.x, Q.y, p.sp, dt);
          if (Q.holder && Q.holder.t !== p.t && D(Q.holder, p) < 10 && p.cd <= 0) { p.cd = .6; if (Math.random() < (p.t ? .32 : .45)) { const h = Q.holder; grab(p); say_(h, "😮"); if (h.me) { note("앗, 퀘플을 빼앗겼어요!"); Sound.fx("bad"); } } }
        } else steer(p, CX - dir * 40, CY + (k - 1) * 50, p.sp * .8, dt);
        return;
      }
      if (p.role === "keeper") {
        const hx = HOOPS[p.t][0][0] + dir * 20;
        let ty = Math.max(CY - 44, Math.min(CY + 44, Q.y));
        if (Q.fly && Q.fly.kind === "shot" && Q.fly.t !== p.t) ty = Q.fly.hoop[1] * .7 + Q.y * .3;
        if (Q.holder === p) { p.hold += dt; if (p.hold > 1) { const q = forwardMate(p); if (q) passTo(p, q); } }
        steer(p, hx, ty, p.sp, dt); return;
      }
      if (p.role === "seeker") {
        if (!snSeen()) { steer(p, CX + Math.cos(gameT * .5 + p.t * 3) * 180, CY + Math.sin(gameT * .7 + p.t) * 90, p.sp * .6, dt); return; }
        steer(p, SN.x + SN.vx * .3, SN.y + SN.vy * .3, p.sp * (p.t ? .72 : .78), dt);
        p.hunt = (p.hunt || 0) + dt; // 스니치를 충분히 오래 쫓아야 잡을 수 있다 (너무 일찍 끝나지 않게)
        if (D(SN, p) < 7 && p.cd <= 0 && p.hunt > p.need) { p.cd = .5; if (Math.random() < .3) { caught = p.t; score[p.t] += 150; Sound.fx(p.t ? "bad" : "level"); note(p.t ? "앗, 슬리데린 수색꾼이 스니치를 잡았어요!" : "우리 수색꾼이 스니치를 잡았어요! ✨"); endGame(); } }
        return;
      }
      if (p.role === "beater") { // 우리 편 가까이 오는 블러저를 찾아서 친다
        const mates = P_.filter(q => q.t === p.t && q.role !== "beater");
        const b = BL.slice().sort((a, b_) => Math.min(...mates.map(m => D(a, m))) - Math.min(...mates.map(m => D(b_, m))))[p.i % 2] || BL[0];
        steer(p, b.x - dir * 8, b.y + (p.i ? 6 : -6), p.sp, dt);
        if (D(b, p) < 16 && b.cd <= 0 && Math.random() < dt * (p.t ? 2.2 : 3)) swingAt(p, b);
      }
    };
    const endGame = () => { if (st !== "go") return; st = "end"; endT = gameT; };
    const step = now => {
      const dt = Math.max(0, Math.min(.05, now - last)); last = now;
      if (st === "count") { if (now - t0 >= 3) { st = "go"; Sound.fx("level"); note("삐익~ 시합 시작! 퀘플이 날아올랐어요!"); Q.vy = -20; } else return; }
      if (st === "go") gameT = now - t0 - 3;
      if (st === "go" && gameT >= QUID_TIME) { endGame(); note("⏱ 삐이익~ 3분이 다 됐어요!"); }
      if (st === "end") { if (!doneT) doneT = now; if (now - doneT > 2.6) finish(); return; }
      // 스니치
      if (!SN.on && gameT >= QUID_SNITCH_T) { SN.on = true; SN.x = CX + rnd_(-150, 150); SN.y = CY + rnd_(-70, 70); note("✨ 황금 스니치가 나타났어요! 수색꾼들이 쫓아가요!"); Sound.fx("flap"); }
      if (SN.on) {
        if (SN.hide > 0) { SN.hide -= dt; if (SN.hide <= 0) { SN.show = rnd_(5, 8); SN.x = CX + rnd_(-180, 180); SN.y = CY + rnd_(-80, 80); if (role.id === "seeker") note("✨ 스니치가 다시 반짝! 어서 쫓아가요!"); } }
        else { SN.show -= dt; if (SN.show <= 0) { SN.hide = rnd_(5, 9); if (role.id === "seeker") note("스니치가 또 사라졌어요… 곧 다시 나타나요!"); } }
        SN.turn -= dt; const near = P_.filter(p => p.role === "seeker").sort((a, b) => D(a, SN) - D(b, SN))[0];
        if (SN.turn <= 0) { SN.turn = rnd_(.35, 1.1); let a = Math.random() * 7; if (near && D(near, SN) < 45 && Math.random() < .6) a = Math.atan2(SN.y - near.y, SN.x - near.x) + rnd_(-1, 1); const s = rnd_(85, 125); SN.vx = Math.cos(a) * s; SN.vy = Math.sin(a) * s; }
        SN.x += SN.vx * dt; SN.y += SN.vy * dt; const nx = (SN.x - CX) / RX, ny = (SN.y - CY) / RY; if (nx * nx + ny * ny > .8) { SN.vx = (CX - SN.x) * .6; SN.vy = (CY - SN.y) * .6; }
      }
      // 선수
      for (const p of P_) {
        p.stun = Math.max(0, p.stun - dt); p.cd = Math.max(0, p.cd - dt); p.swing = Math.max(0, p.swing - dt);
        if (p.stun > 0) { p.vx *= Math.exp(-3 * dt); p.vy *= Math.exp(-3 * dt); moveP(p, dt); continue; }
        if (p.me) {
          let sx = keys.r - keys.l, sy = keys.d - keys.u;
          if (aim) { const dx = aim.x - p.x, dy = aim.y - p.y, d = Math.hypot(dx, dy); if (d > 3) { sx = dx / d * Math.min(1, d / 14); sy = dy / d * Math.min(1, d / 14); } else sx = sy = 0; }
          const n = Math.hypot(sx, sy); if (n > 1) { sx /= n; sy /= n; }
          const sp = p.sp * (Q.holder === p ? .92 : 1);
          p.vx += (sx * sp - p.vx) * Math.min(1, dt * 6); p.vy += (sy * sp - p.vy) * Math.min(1, dt * 6);
          if (role.id === "keeper") p.x = Math.min(p.x, 130);
          if (role.id === "chaser" && !Q.holder && !Q.fly && D(Q, p) < 8) grab(p);
          if (role.id === "keeper" && Q.fly && Q.fly.t === 1 && D(Q, p) < 10) { grab(p); saves++; note("🧤 막았어요! 멋진 선방!"); Sound.fx("good"); }
        } else ai(p, dt);
        moveP(p, dt);
      }
      // 퀘플
      if (Q.holder) { const h = Q.holder; Q.x = h.x + (h.face === 3 ? 5 : -5); Q.y = h.y + 1; }
      else {
        Q.x += Q.vx * dt; Q.y += Q.vy * dt;
        if (Q.fly) {
          const f = Q.fly; f.life -= dt;
          for (const p of P_) { // 날아가는 퀘플 가로채기·받기·막기
            if (p.stun > 0 || Q.tag.has(p) || Q.fly !== f) continue; if (p.role !== "chaser" && p.role !== "keeper") continue; if (p.me && p.role !== "keeper" && f.to !== p) continue;
            const d = D(p, Q);
            if (f.kind === "pass" && p === f.to && d < 11) { grab(p); break; }
            if (d < (p.role === "keeper" ? 10 : 7) && p.t !== f.t) { Q.tag.add(p); if (Math.random() < (p.role === "keeper" ? (p.t ? .62 : .8) : .3)) { grab(p); if (p.role === "keeper" && f.kind === "shot") say_(p, "🧤"); if (f.by.me) note(f.kind === "shot" ? "앗, 파수꾼이 막았어요!" : "앗, 패스를 가로챘어요!"); break; } }
          }
          if (Q.fly === f && f.kind === "shot") { // 골대 고리를 지나갔나?
            const [hx, hy] = f.hoop, past = f.t === 0 ? Q.x >= hx : Q.x <= hx;
            if (past) {
              if (Math.abs(Q.y - hy) < 8) { score[f.t] += 10; if (f.by.me) goals++; Sound.fx(f.t ? "bad" : "level"); note(f.t ? "슬리데린이 골을 넣었어요! 10점" : f.by.me ? "🎉 골~인! 10점!" : "🎉 그리핀도르 골! 10점!"); say_(f.by, "🎉", 1.5); const k = keeperOf(1 - f.t); k.hold = 0; grab(k); k.x = HOOPS[k.t][0][0] + dirOf(k.t) * 20; k.y = CY; }
              else { Q.fly = null; Q.vx *= .25; Q.vy *= .25; if (f.by.me) note("아깝다! 고리를 빗나갔어요."); }
            }
          }
          if (Q.fly === f && f.life <= 0) { Q.fly = null; Q.vx *= .3; Q.vy *= .3; }
        } else { // 떨어진 퀘플: 가까운 추격꾼·파수꾼이 줍는다
          Q.vx *= Math.exp(-2 * dt); Q.vy *= Math.exp(-2 * dt);
          const p = P_.filter(p => !p.me && p.stun <= 0 && (p.role === "chaser" || (p.role === "keeper" && Math.abs(p.x - HOOPS[p.t][0][0]) < 60)) && D(p, Q) < 8).sort((a, b) => D(a, Q) - D(b, Q))[0]; if (p) grab(p);
        }
        const nx = (Q.x - CX) / RX, ny = (Q.y - CY) / RY; if (nx * nx + ny * ny > 1) { const k = 1 / Math.sqrt(nx * nx + ny * ny); Q.x = CX + nx * k * RX; Q.y = CY + ny * k * RY; Q.vx *= -.4; Q.vy *= -.4; if (Q.fly) Q.fly = null; }
      }
      // 블러저
      for (const b of BL) {
        b.cd = Math.max(0, b.cd - dt); b.re -= dt;
        if (b.hit > 0) { b.hit -= dt; b.vx *= Math.exp(-.6 * dt); b.vy *= Math.exp(-.6 * dt); }
        else {
          if (b.re <= 0 || !b.tgt || b.tgt.stun > 0) { const L = P_.filter(p => p.role !== "beater" && p.stun <= 0); b.tgt = Math.random() < .3 ? me.role !== "beater" ? me : pick(L) : pick(L); b.re = rnd_(2, 3.5); b.by = -1; }
          const dx = b.tgt.x - b.x, dy = b.tgt.y - b.y, d = Math.hypot(dx, dy) || 1; b.vx += (dx / d * 52 - b.vx) * Math.min(1, dt * 1.5); b.vy += (dy / d * 52 - b.vy) * Math.min(1, dt * 1.5);
        }
        b.x += b.vx * dt; b.y += b.vy * dt; clampEll(b);
        for (const p of P_) {
          if (p.stun > 0 || p.role === "beater" || D(p, b) > 7 || p.t === b.by) continue;
          stunP(p, p.me ? 1.2 : 1.6); if (b.by === 0 && b.hit > 0) hits += b.byMe ? 1 : 0;
          if (p.me) { note("아야! 블러저에 맞았어요! 💫"); Sound.fx("boing"); } else if (b.hit > 0 && b.by === 0) { note(`🏏 ${QUID_TEAMS[1].name} 선수가 블러저에 맞았어요!`); }
          b.vx *= -.5; b.vy *= -.5; b.hit = 0; b.re = 0; b.by = -1; b.byMe = false; break;
        }
      }
      // 카메라·단추
      camX = Math.max(0, Math.min(WW - VW, me.x - VW / 2)); camY = Math.max(0, Math.min(WH - VH, me.y - VH / 2));
    };
    // 그리기
    const drawP = (p, now) => {
      const x = Math.round(p.x - camX), y = Math.round(p.y - camY), bob = Math.round(Math.sin(now * 4 + p.x) * 1.2);
      R(x - 6, y + 6, 12, 2, "#00000033");
      const dir = p.face, fr = (Math.abs(p.vx) + Math.abs(p.vy) > 20 && Math.floor(now * 6) % 2) ? 1 : 0;
      const s = dir === 3 ? 1 : -1; for (let i = -9; i <= 7; i++) R(x + i * s, y + 1 + bob - (i > 5 ? 1 : 0), 1, 2, "#7a4422"); for (let j = 0; j < 4; j++) R(x - 10 * s - j * s, y + bob + (j % 2), 1, 4, "#e0b050");
      if (p.me) { R(x - 7, y + 5, 14, 1, "#ffd84a"); }
      g.drawImage(charSprite(p.look, dir, 0), x - 8, y - 20 - HEADROOM + 4 + bob);
      if (p.role === "beater") { const a = p.swing > 0 ? 1 : 0; R(x + (dir === 3 ? 5 : -8) , y - 12 + bob - a * 3, 3 + a * 2, 2, "#8a5a32"); }
      if (p.stun > 0) g.drawImage(iconSprite("💫", 9), x - 4, y - 29 + bob);
      else if (p.saidT > gameT) g.drawImage(iconSprite(p.said, 9), x + 3, y - 29 + bob);
      if (p.me) { R(x - 2, y - 24 + bob, 5, 1, "#ffd84a"); R(x - 1, y - 23 + bob, 3, 1, "#ffd84a"); R(x, y - 22 + bob, 1, 1, "#ffd84a"); } // 내 머리 위 ▼
    };
    const paint = now => {
      g.setTransform(2, 0, 0, 2, 0, 0);
      R(0, 0, VW, VH, "#3d6a3a"); for (let y = -((camY * .9) % 12); y < VH; y += 12) R(0, y, VW, 1, "#35603a"); // 경기장 바깥 잔디와 관중석
      const ox = -camX, oy = -camY;
      for (let x = -20; x < WW + 20; x += 22) { const sx = x + ox, col = (x / 22) % 4 < 2 ? QUID_TEAMS[(x / 22 | 0) % 2].cloth : "#d8b040"; R(sx, oy - 6, 16, 14, col); R(sx, oy + WH - 8, 16, 14, col); R(sx + 7, oy + 8, 2, 6, "#5a3a22"); }
      g.fillStyle = "#4f9a4a"; g.beginPath(); g.ellipse(CX + ox, CY + oy, RX + 8, RY + 8, 0, 0, 7); g.fill();
      g.fillStyle = "#5aaa52"; for (let i = -6; i < 7; i += 2) { g.save(); g.beginPath(); g.ellipse(CX + ox, CY + oy, RX + 8, RY + 8, 0, 0, 7); g.clip(); g.fillRect(CX + ox + i * 40, 0, 40, VH); g.restore(); }
      g.strokeStyle = "#ffffffaa"; g.lineWidth = 1; g.beginPath(); g.ellipse(CX + ox, CY + oy, RX, RY, 0, 0, 7); g.stroke();
      g.beginPath(); g.arc(CX + ox, CY + oy, 18, 0, 7); g.stroke(); R(CX + ox, CY + oy - RY, 1, RY * 2, "#ffffff66");
      for (const t of [0, 1]) { const x = HOOPS[t][0][0] + ox + (t ? -40 : 40); g.beginPath(); g.ellipse(x - (t ? -40 : 40) + (t ? -14 : 14), CY + oy, 30, 62, 0, t ? Math.PI / 2 : -Math.PI / 2, t ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); }
      const ents = [];
      for (const t of [0, 1]) for (const [hx, hy] of HOOPS[t]) ents.push({ y: hy, f: () => { const x = hx + ox, y = hy + oy; R(x - 1, y - 2, 2, 12, "#c89a30"); R(x - 3, y + 9, 6, 2, "#00000033"); g.strokeStyle = "#ffd84a"; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 8, 3, 7, 0, 0, 7); g.stroke(); g.lineWidth = 1; } });
      for (const p of P_) ents.push({ y: p.y, f: () => drawP(p, now) });
      for (const b of BL) ents.push({ y: b.y, f: () => { const x = Math.round(b.x + ox), y = Math.round(b.y + oy); R(x - 2, y + 6, 5, 1, "#00000033"); R(x - 2, y - 3, 5, 5, "#1a1a22"); R(x - 1, y - 4, 3, 7, "#1a1a22"); R(x - 3, y - 2, 7, 3, "#1a1a22"); R(x - 1, y - 2, 1, 1, "#666"); } });
      if (!Q.holder) ents.push({ y: Q.y, f: () => { const x = Math.round(Q.x + ox), y = Math.round(Q.y + oy); R(x - 2, y + 6, 5, 1, "#00000033"); R(x - 2, y - 3, 5, 5, "#d83a2a"); R(x - 1, y - 4, 3, 7, "#d83a2a"); R(x - 3, y - 2, 7, 3, "#d83a2a"); R(x - 1, y - 3, 1, 1, "#ff9a8a"); } });
      ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
      if (Q.holder) { const x = Math.round(Q.x + ox), y = Math.round(Q.y + oy); R(x - 2, y - 2, 5, 5, "#d83a2a"); R(x - 1, y - 3, 3, 7, "#d83a2a"); R(x - 3, y - 1, 7, 3, "#d83a2a"); }
      if (SN.on && SN.hide <= 0 && caught < 0) { const x = Math.round(SN.x + ox), y = Math.round(SN.y + oy), w = Math.floor(now * 14) % 2; R(x - 1, y - 1, 3, 3, "#ffd84a"); R(x, y - 1, 1, 1, "#fff6c0"); R(x - 3, y - 1 - w, 2, 1, "#ffffff"); R(x + 2, y - 1 - w, 2, 1, "#ffffff"); if (Math.floor(now * 3) % 2) R(x - 2, y - 2, 5, 5, "#ffd84a33"); }
      if (aim) R(aim.x + ox - 2, aim.y + oy, 5, 1, "#ffd84a99");
      // 작은 지도
      const mx = VW - 66, my = VH - 36; R(mx - 2, my - 2, 64, 34, "#00000055"); g.fillStyle = "#4f9a4a"; g.beginPath(); g.ellipse(mx + 30, my + 15, 29, 14, 0, 0, 7); g.fill();
      for (const p of P_) R(mx + 1 + p.x / WW * 58, my + p.y / WH * 30, p.me ? 3 : 2, p.me ? 3 : 2, p.me ? "#ffd84a" : QUID_TEAMS[p.t].cloth);
      R(mx + 1 + Q.x / WW * 58, my + Q.y / WH * 30, 2, 2, "#ff6a5a"); if (SN.on && SN.hide <= 0 && caught < 0 && role.id === "seeker") R(mx + 1 + SN.x / WW * 58, my + SN.y / WH * 30, 2, 2, "#fff6a0");
      R(mx - 2 + camX / WW * 64, my - 2 + camY / WH * 34, VW / WW * 64, 1, "#fff");
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.font = "bold 17px sans-serif"; g.textAlign = "center"; const tl = Math.max(0, QUID_TIME - Math.floor(gameT)), sc = `${QUID_TEAMS[0].icon} ${score[0]} : ${score[1]} ${QUID_TEAMS[1].icon}`;
      g.fillStyle = "#00000066"; g.fillRect(VW - 110, 4, 220, 26); g.fillStyle = "#fff"; g.fillText(sc, VW - 30, 23); g.fillStyle = tl <= 30 ? "#ffb0a0" : "#ffd84a"; g.fillText(`⏱ ${Math.floor(tl / 60)}:${String(tl % 60).padStart(2, "0")}`, VW + 66, 23);
      g.textAlign = "left"; g.font = "bold 14px sans-serif"; g.fillStyle = "#00000066"; g.fillRect(6, 6, 120, 22); g.fillStyle = "#fff"; g.fillText(`나: ${role.icon} ${role.name}`, 12, 22);
      if (role.id === "seeker" && !SN.on && st === "go") { g.fillStyle = "#00000066"; g.fillRect(6, 32, 190, 20); g.fillStyle = "#fff6a0"; g.fillText(`✨ 스니치가 ${Math.max(0, Math.ceil(QUID_SNITCH_T - gameT))}초 뒤에 나타나요`, 12, 47); }
      g.textAlign = "center";
      if (st === "count") { const k = 3 - Math.floor(now - t0); g.font = "bold 56px sans-serif"; g.fillStyle = "#fff"; g.strokeStyle = "#2a3a5a"; g.lineWidth = 6; const s = k > 0 ? String(k) : "시작!"; g.strokeText(s, VW, VH + 20); g.fillText(s, VW, VH + 20); }
      if (st === "end") { g.font = "bold 40px sans-serif"; g.fillStyle = "#fff"; g.strokeStyle = "#2a3a5a"; g.lineWidth = 6; const s = score[0] > score[1] ? "🦁 그리핀도르 승리!" : score[0] < score[1] ? "🐍 슬리데린 승리" : "무승부!"; g.strokeText(s, VW, VH + 14); g.fillText(s, VW, VH + 14); }
      info.textContent = "";
    };
    // 단추
    const actB = document.createElement("button"), stopB = document.createElement("button");
    actB.className = "steer act"; stopB.textContent = "그만하기";
    actB.addEventListener("pointerdown", e => { e.preventDefault(); action(); });
    const askQuit = () => { if (st === "end") return; if (performance.now() - quitT > 3000) { quitT = performance.now(); note("한 번 더 누르면 시합을 그만둬요."); Sound.fx("bad"); return; } quit = true; finish(); };
    stopB.onclick = askQuit;
    row.replaceChildren(actB, stopB); setNav([stopB], 1, askQuit);
    let lastLbl = "";
    const loop = () => { if (!alive) return; const now = performance.now() / 1000 + off; step(now); paint(now); const l = actLabel(); if (l !== lastLbl) { lastLbl = l; actB.textContent = l; } requestAnimationFrame(loop); };
    note("시합 준비! 곧 퀘플이 날아올라요.");
    loop();
    function finish() {
      if (!alive) return; alive = false; nav = null; removeEventListener("keydown", onKey, true); removeEventListener("keyup", onKey, true); box.classList.add("hide"); box.classList.remove("race", "quid");
      resolve(quit ? null : { score: score.slice(), caught, goals, saves, hits, me: role.id });
    }
  });
}
// ───────── 오목 (오목 할아버지 · 같이 놀기 친구) ─────────
// 9×9 판에서 먼저 다섯 개를 한 줄로 놓으면 이겨요. 까만 돌이 먼저
const OMOK_N = 11, OMOK_WIN = 100, OMOK_TRY = 10; // 이기면 100원 (세 번 이기면 300원), 지거나 비겨도 10원
function omokLine(B, i, pl) { // 이 자리에 pl 돌을 놓으면 이어지는 줄들: [길이, 막히지 않은 끝 수, 칸들]
  const N = OMOK_N, x = i % N, y = (i / N) | 0, out = [];
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const got = [i]; let open = 0;
    for (const sg of [1, -1]) for (let k = 1; ; k++) { const a = x + dx * k * sg, b = y + dy * k * sg; if (a < 0 || b < 0 || a >= N || b >= N) break; const v = B[b * N + a]; if (v === pl) got.push(b * N + a); else { if (v === 0) open++; break; } }
    out.push([got.length, open, got]);
  }
  return out;
}
const omokFive = (B, i, pl) => { const l = omokLine(B, i, pl).find(([n]) => n >= 5); return l ? l[2] : null; };
function omokAi(B) { // 할아버지: 어렵지 않게 자주 딴 데를 둔다
  const N = OMOK_N, VAL = (n, o) => n >= 5 ? 100000 : n === 4 ? (o === 2 ? 10000 : o ? 1200 : 0) : n === 3 ? (o === 2 ? 500 : o ? 50 : 0) : n === 2 ? (o === 2 ? 30 : o ? 6 : 0) : o ? 2 : 0;
  const sc = [];
  for (let i = 0; i < N * N; i++) if (!B[i]) {
    const x = i % N, y = (i / N) | 0, mid = 4 - Math.max(Math.abs(x - 4), Math.abs(y - 4)) * .5;
    const atk = omokLine(B, i, 2).reduce((s, [n, o]) => s + VAL(n, o), 0), def = omokLine(B, i, 1).reduce((s, [n, o]) => s + VAL(n, o), 0) * .6;
    sc.push([atk + def + mid + Math.random() * 4, i, atk]);
  }
  sc.sort((a, b) => b[0] - a[0]);
  const win = sc.find(s => s[2] >= 100000); if (win) return win[1]; // 바로 이기는 수는 둔다
  if (sc[0][0] >= 1000) return Math.random() < .6 ? sc[0][1] : pick(sc.slice(1, 6))[1]; // 꼭 막아야 할 넷도 가끔 놓친다
  return Math.random() < .55 ? pick(sc.slice(0, 6))[1] : sc[0][1];
}
// 오목판 화면. opt: { title, me: 1|2, foe 이름, move(i) 내가 둔 수를 알리기(되돌려 주면 true), quit() }
function omokBoard(opt) {
  const N = OMOK_N, B = Array(N * N).fill(0), p = $("#panel"); p.classList.remove("hide"); p.classList.add("omokp"); // 오목판을 화면 가득 크게
  p.innerHTML = `<h2><div>⚫ 오목 ⚪</div><span></span></h2><div class="omok"></div><div class="foot"></div>`;
  p.querySelector("h2 span").textContent = opt.title;
  const boardEl = p.querySelector(".omok"), foot = p.querySelector(".foot"), ui_ = { B, last: -1, over: false, myTurn: false, win: null };
  const cells = B.map((_, i) => { const b = document.createElement("button"); b.className = "oc"; b.onclick = () => { if (ui_.over || !ui_.myTurn || B[i]) { if (B[i] && !ui_.over) Sound.fx("bad"); return; } opt.move(i); }; boardEl.append(b); return b; });
  ui_.draw = () => cells.forEach((b, i) => { b.className = "oc" + (B[i] === 1 ? " b" : B[i] === 2 ? " w" : "") + (i === ui_.last ? " last" : "") + (ui_.win && ui_.win.includes(i) ? " win" : "") + (b.classList.contains("on") ? " on" : ""); b.disabled = ui_.over; });
  ui_.say = t => { foot.textContent = t; };
  ui_.close = () => { nav = null; p.classList.add("hide"); p.classList.remove("omokp"); };
  ui_.draw(); setNav(cells, N, () => opt.quit(), (N * N - 1) >> 1); // 가운데 칸부터
  return ui_;
}
async function omokGame(f) {
  const F = f.name, friends_ = Net.room && Net.status === "on" ? Net.list().length : 0;
  const r0 = await ask(F, pick(["허허, 오목 한 판 두겠니?\n까만 돌을 먼저 놓고, 다섯 개를 한 줄로 놓으면 이긴단다!", "오늘도 오목 한 판? 할아버지가 살살 둘게. 허허허!"]), friends_ ? ["할아버지와 둘래요!", "👫 친구와 둘래요!", "다음에요"] : ["한 판 둘래요!", "다음에요"]);
  if (friends_ && r0 === 1) return inviteGame("omok");
  if (r0 !== 0) return;
  await new Promise(res => {
    let turn = 1;
    const end = async (msg, kind) => {
      v.over = true; v.draw(); v.say(msg);
      const r = rec("omok", { w: 0, l: 0, d: 0 }); r[kind]++;
      const prize = kind === "w" ? OMOK_WIN : OMOK_TRY; S.coin += prize; hud(); save();
      Sound.fx(kind === "w" ? "level" : kind === "d" ? "good" : "bad"); await wait(1600); v.close();
      await say(F, kind === "w" ? `허허허! 졌구나, 졌어! ${ME.call}, 정말 잘 두는구나!\n이긴 상으로 용돈 ${won(prize)}을 주마!` : kind === "d" ? `판이 꽉 찼구나! 비겼어. 허허.\n같이 둬 줘서 고맙다. 용돈 ${won(prize)}!` : `할아버지가 이겼구나! 허허.\n그래도 정말 잘 뒀어. 다음엔 이길 거야! 용돈 ${won(prize)}!`);
      res();
    };
    const v = omokBoard({
      title: `${ME.name} ⚫ : ⚪ ${F}`,
      move: async i => {
        const B = v.B; B[i] = 1; Sound.fx("blip"); v.myTurn = false; v.draw();
        let w = omokFive(B, i, 1); if (w) { v.win = w; return end("🎉 다섯 개를 이었어요! 이겼어요!", "w"); }
        if (!B.includes(0)) return end("판이 꽉 찼어요. 비겼어요!", "d");
        v.say("할아버지가 생각 중… 🤔"); await wait(550 + Math.random() * 500); if (v.over) return;
        const a = omokAi(B); B[a] = 2; v.last = a; Sound.fx("move"); v.draw();
        w = omokFive(B, a, 2); if (w) { v.win = w; return end("할아버지가 다섯 개를 이었어요.", "l"); }
        if (!B.includes(0)) return end("판이 꽉 찼어요. 비겼어요!", "d");
        v.myTurn = true; v.say("내 차례예요! 까만 돌 ⚫ 을 놓을 곳을 톡!");
      },
      quit: async () => { if (v.over) return; v.over = true; v.close(); await say(F, "그래, 다음에 또 두자꾸나. 허허."); res(); },
    });
    v.myTurn = true; v.say(ui("방향키로 고르고 Space로 까만 돌 ⚫ 을 놓아요", "까만 돌 ⚫ 을 놓을 곳을 톡 눌러요"));
  });
}
// 같이 놀기 친구와 오목: 연 사람이 까만 돌. 수는 match.mv 에 "40,41,…" 로 쌓인다
function omokOnline(host) {
  return new Promise(res => {
    const key = Net.match && Net.match.t, me = host ? 1 : 2, foeId = () => { const m = Net.match || {}; return host ? m.g : m.h; }, foeName = () => { const m = Net.match || {}; return (host ? m.gn : m.hn) || "친구"; };
    let mv = "", applied = false, started = !host, done = false, goneT = 0, t0 = Date.now(), quitT = 0;
    const v = omokBoard({
      title: host ? `${ME.name} ⚫ : ⚪ 기다리는 중…` : `${foeName()} ⚫ : ⚪ ${ME.name}`,
      move: async i => { v.myTurn = false; const n = mv ? mv + "," + i : String(i); apply(n); Sound.fx("blip"); if (!await Net.patchMatch({ mv: n })) { toast("인터넷이 잘 안 돼요"); } },
      quit: () => { // 실수로 나가지 않게 두 번 눌러야 그만둔다
        if (done) return; if (!started) { finish(null); Net.setMatch(null); return; }
        if (Date.now() - quitT > 3000) { quitT = Date.now(); Sound.fx("bad"); v.say("한 번 더 누르면 그만둬요. (그만두면 친구가 이겨요)"); return; }
        Net.patchMatch({ s: 2, w: foeId() || "" }); finish("q");
      },
    });
    const apply = n => { // 수 목록으로 판 다시 그리기
      if (n === mv && applied) return; mv = n; applied = true; v.B.fill(0); const L = mv ? mv.split(",").map(Number) : [];
      L.forEach((c, k) => { v.B[c] = k % 2 ? 2 : 1; }); v.last = L.length ? L[L.length - 1] : -1;
      const lastPl = L.length % 2 ? 1 : 2, w = L.length ? omokFive(v.B, v.last, lastPl) : null;
      v.myTurn = !w && (L.length % 2 ? 2 : 1) === me; if (w) v.win = w; v.draw();
      if (w) return finish(lastPl === me ? "w" : "l");
      if (L.length >= OMOK_N * OMOK_N || mv.length > 290) return finish("d"); // 판이 거의 차면 비김 (서버에 저장할 수 있는 수 목록 길이가 300자까지)
      v.say(v.myTurn ? `내 차례예요! ${me === 1 ? "까만 돌 ⚫" : "하얀 돌 ⚪"} 을 놓을 곳을 톡!` : `${foeName()}의 차례예요… 🤔`);
    };
    const finish = async kind => {
      if (done) return; done = true; clearInterval(tick); v.over = true; v.draw();
      if (!kind) { v.close(); return res(); }
      if (kind !== "q") { const r = rec("omokF", { w: 0, l: 0, d: 0 }); r[kind === "f" ? "w" : kind]++; const prize = kind === "w" || kind === "f" ? OMOK_WIN : OMOK_TRY; S.coin += prize; hud(); save(); }
      else { const r = rec("omokF", { w: 0, l: 0, d: 0 }); r.l++; save(); }
      const msg = { w: `🎉 다섯 개를 이었어요! 이겼어요! (용돈 ${won(OMOK_WIN)})`, l: `${josa(foeName(), "이/가")} 다섯 개를 이었어요. (용돈 ${won(OMOK_TRY)})`, d: `판이 꽉 찼어요. 비겼어요! (용돈 ${won(OMOK_TRY)})`, f: `${josa(foeName(), "이/가")} 나가서 ${ME.nick}가 이겼어요! (용돈 ${won(OMOK_WIN)})`, q: "오목을 그만뒀어요." }[kind];
      v.say(msg); Sound.fx(kind === "w" || kind === "f" ? "level" : kind === "l" ? "bad" : "good");
      if (kind !== "q") { Net.patchMatch({ s: 2 }); await wait(2200); }
      v.close(); if (host) setTimeout(() => { if (Net.match && Net.match.t === key) Net.setMatch(null); }, 3000);
      res();
    };
    const tick = setInterval(() => {
      const m = Net.match;
      if (!m || m.t !== key) { if (!done) { v.say("놀이가 끝났어요."); finish(started ? "q" : null); } return; }
      if (!started) { if (m.g && m.s === 1) { started = true; v.say(""); $("#panel h2 span").textContent = `${ME.name} ⚫ : ⚪ ${m.gn || "친구"}`; Sound.fx("level"); apply(m.mv || ""); } else { v.say(`친구를 기다리고 있어요… (${Math.max(0, 60 - Math.round((Date.now() - t0) / 1000))}초)  뒤로를 누르면 취소해요`); if (Date.now() - t0 > 60000) { Net.setMatch(null); toast("아무도 들어오지 않았어요"); finish(null); } } return; }
      if (m.s === 2 && m.w === myPid && !done) return finish("f"); // 친구가 그만뒀다
      const cnt = x => x ? x.split(",").length : 0;
      if (cnt(m.mv) >= cnt(mv)) apply(m.mv || ""); // 서버가 아직 내 수를 받기 전이면 옛 판으로 돌아가지 않는다
      const foe = foeId(); if (foe && !Net.list().some(q => q.id === foe)) { goneT = goneT || Date.now(); if (Date.now() - goneT > 8000) { Net.patchMatch({ s: 2, w: myPid }); finish("f"); } } else goneT = 0;
    }, 250);
    if (!host) apply((Net.match && Net.match.mv) || "");
  });
}

// ───────── 같이 놀기 친구와 놀이 (오목 · 썰매 경주) ─────────
// 한 사람이 놀이를 열면 같은 방 친구들에게 "같이 하자!"가 떠요. /rooms/{방}/match 하나로 주고받아요
const GAME_NAME = { omok: "⚫ 같이 오목", sled: "🛷 같이 썰매 경주" };
const matchLive = m => !!m && m.s !== 2 && typeof m.t === "number" && Net.now() - m.t < 10 * 60000 && (m.h === myPid || Net.list().some(q => q.id === m.h));
const invSeen = new Set(), invTold = new Set();
async function inviteGame(k) {
  const G = GAME_NAME[k];
  if (!await netReady()) return say(G, NET_HELP());
  if (!Net.list().length) return say(G, "같은 방에 친구가 아무도 없어요.\n친구가 같은 방 코드로 들어오면 같이 할 수 있어요!");
  const m = Net.match; if (matchLive(m) && m.h !== myPid) return say(G, `지금 ${josa(m.hn || "친구", "이/가")} 연 ${GAME_NAME[m.k] || "놀이"}가 있어요.\n그 놀이가 끝나면 다시 해 봐요!`);
  const nm = ME.name.slice(0, 12);
  if (!await Net.setMatch({ k, h: myPid, hn: nm, t: true, s: 0, seed: rnd(1e9), j: { [myPid]: nm } }) || !Net.match) return say(G, "놀이를 열지 못했어요.\n" + NET_HELP());
  invSeen.add(Net.match.t); Sound.fx("mail"); toast("👫 같은 방 친구들에게 같이 하자고 했어요!");
  return k === "omok" ? omokOnline(true) : sledLobby(true);
}
setInterval(() => { // 친구가 같이 하자고 하면 물어본다
  const m = Net.match; if (!Net.room || !m || m.s !== 0 || m.h === myPid || invSeen.has(m.t) || !matchLive(m) || !GAME_NAME[m.k]) return;
  if (busy || P.map === "title") { if (!invTold.has(m.t) && P.map !== "title") { invTold.add(m.t); Sound.fx("mail"); toast(`👫 ${josa(m.hn || "친구", "이/가")} ${GAME_NAME[m.k]} 하자고 해요! 하던 걸 마치면 물어볼게요`); } return; }
  invSeen.add(m.t);
  run(async () => {
    const G = GAME_NAME[m.k]; Sound.fx("mail");
    if (await ask(G, `${josa(m.hn || "친구", "이/가")} ${m.k === "omok" ? "오목을" : "썰매 경주를"} 같이 하자고 해요!`, ["같이 할래요!", "다음에요"], 1) !== 0) return;
    const c = Net.match; if (!c || c.t !== m.t || c.s !== 0) return say(G, "아쉬워요! 놀이가 벌써 시작했거나 끝났어요.");
    const nm = ME.name.slice(0, 12);
    if (m.k === "omok") {
      if (c.g) return say(G, "다른 친구가 먼저 들어갔어요!\n다음엔 더 빨리 들어가 봐요.");
      await Net.patchMatch({ g: myPid, gn: nm, s: 1 }); await wait(700);
      if (!Net.match || Net.match.t !== m.t || Net.match.g !== myPid) return say(G, "다른 친구가 먼저 들어갔어요!");
      return omokOnline(false);
    }
    if (!await Net.putMatch("j/" + myPid, nm)) return say(G, "들어가지 못했어요.\n" + NET_HELP());
    return sledLobby(false);
  });
}, 700);
// 썰매 경주 대기실: 연 사람이 "출발!"을 누르면 다 같이 출발
function sledLobby(host) {
  return new Promise(res => {
    const key = Net.match && Net.match.t, p = $("#panel"); p.classList.remove("hide");
    p.innerHTML = `<h2><div>🛷 같이 썰매 경주</div><span></span></h2><div class="grid lobby"></div><div class="foot"></div><div class="grid quick acts"></div>`;
    const list = p.querySelector(".lobby"), foot = p.querySelector(".foot"), acts = p.querySelector(".acts"), btns = [];
    const card = (t, fn) => { const b = document.createElement("button"); b.className = "card"; b.textContent = t; b.onclick = fn; acts.append(b); btns.push(b); return b; };
    let done = false;
    const end = v => { if (done) return; done = true; clearInterval(iv); nav = null; p.classList.add("hide"); res(v); };
    const go = host ? card("🏁 출발!", async () => {
      const m = Net.match; if (!m || Object.keys(m.j || {}).length < 2) { Sound.fx("bad"); toast("친구가 들어올 때까지 기다려요"); return; }
      go.disabled = true; await Net.patchMatch({ s: 1, st: Math.round(Net.now() + 4500) });
    }) : null;
    card(host ? "취소하기" : "나가기", async () => { Sound.fx("back"); if (host) Net.setMatch(null); else Net.putMatch("j/" + myPid, null); end(null); });
    acts.style.gridTemplateColumns = `repeat(${btns.length},1fr)`;
    p.querySelector("h2 span").textContent = `방 ${Net.room}`;
    setNav(btns, btns.length, () => btns[btns.length - 1].click(), 0);
    let shown = "";
    const iv = setInterval(async () => {
      const m = Net.match;
      if (!m || m.t !== key) { end(null); if (!host) { await wait(50); toast("썰매 경주가 취소됐어요"); } return; }
      const J = Object.entries(m.j || {}).filter(([id]) => id === myPid || Net.list().some(q => q.id === id)), sig = J.map(([, n]) => n).join("|");
      if (sig !== shown) { shown = sig; list.replaceChildren(...J.map(([id, n], i) => { const d = document.createElement("div"); d.className = "card"; d.textContent = `${["🔴", "🔵", "🟢", "🟠", "🟣"][i] || "⚪"} ${n}${id === m.h ? " (연 사람)" : ""}${id === myPid ? " ⭐" : ""}`; return d; })); }
      foot.textContent = host ? (J.length < 2 ? "친구가 들어오기를 기다리고 있어요…" : `${J.length}명이 모였어요! 🏁 출발!을 누르면 다 같이 출발해요.`) : `${josa(m.hn || "친구", "이/가")} 출발을 누르면 시작해요. 조금만 기다려요!`;
      if (go) go.disabled = J.length < 2 || m.s === 1;
      if (m.s === 1 && m.st) { end(true); await wait(30); await sledRace({ host, key }); }
    }, 250);
  });
}

// ───────── 우체부 아저씨 편지 배달 ─────────
// 나에게 온 편지가 있으면 우체부 아저씨가 나를 찾아와서 직접 전해 줘요
const toMe = l => !!l.to && l.p !== myPid && l.to.replace(/\s/g, "") === ME.name.replace(/\s/g, "");
const myMail = () => { const s = seenLetters(); return Net.letters.filter(l => toMe(l) && !s.includes(l.id)); };
function townPath(sx, sy, tx, ty) { // 마을 길 찾기 (막힌 곳을 돌아간다)
  const W = town.w, H = town.h, free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !town.solid[y * W + x];
  const prev = new Map(), k = (x, y) => y * W + x, q = [[sx, sy]]; prev.set(k(sx, sy), -1);
  while (q.length) {
    const [x, y] = q.shift();
    if (Math.abs(x - tx) + Math.abs(y - ty) <= 1) { const out = []; let c = k(x, y); while (c !== -1) { out.unshift([c % W, (c / W) | 0]); c = prev.get(c); } return out; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (free(a, b) && !prev.has(k(a, b))) { prev.set(k(a, b), k(x, y)); q.push([a, b]); } }
  }
  return null;
}
const postman = () => FOLK.find(f => f.id === "mail");
let mailTold = "";
function mailTick() { // 0.5초마다: 편지가 있으면 아저씨가 나에게 온다
  const f = postman(); if (!f) return;
  const mine = Net.room && Net.status === "on" ? myMail() : [];
  if (!mine.length) { if (f.trip === "go") { f.trip = "back"; f.path = null; } return; }
  const ids = mine.map(l => l.id).join();
  if (P.map !== "town") { if (mailTold !== ids && P.map !== "title") { mailTold = ids; Sound.fx("mail"); toast(`📮 ${ME.nick}에게 편지가 왔어요! 마을에 나가면 우체부 아저씨가 전해 줘요`); } return; }
  if (busy) return;
  if (f.trip !== "go") { f.trip = "go"; f.path = null; f.wait = 0; f.nap = 0; if (mailTold !== ids) { mailTold = ids; Sound.fx("mail"); toast("📮 우체부 아저씨가 편지를 들고 달려와요!"); } }
  const tx = Math.round(P.px), ty = Math.round(P.py);
  if (!f.path || !f.aim || Math.abs(f.aim[0] - tx) + Math.abs(f.aim[1] - ty) > 1) { f.path = townPath(Math.round(f.px), Math.round(f.py), tx, ty); f.aim = [tx, ty]; if (f.path) f.path.shift(); }
}
setInterval(mailTick, 500);
function postmanMove(f, dt) { // folkMove 안에서: 배달하러 가거나 돌아가는 중이면 true
  if (f.trip === "go" && P.map === "town") {
    if (Math.hypot(P.px - f.px, P.py - f.py) < 1.3) { // 도착! 말을 건다
      f.dir = Math.abs(P.px - f.px) > Math.abs(P.py - f.py) ? (P.px < f.px ? 1 : 3) : (P.py < f.py ? 2 : 0); f.flip = P.px > f.px; f.moving = false;
      if (!busy) run(deliverMail);
      return true;
    }
    return followPath(f, dt, 4.2);
  }
  if (f.trip === "back") {
    if (!f.path) { const g = f.route[f.ti]; f.path = townPath(Math.round(f.px), Math.round(f.py), g[0], g[1]) || []; f.path.push([g[0], g[1]]); }
    if (!f.path.length) { f.trip = null; f.path = null; f.x = Math.round(f.px); f.y = Math.round(f.py); return false; }
    return followPath(f, dt, 3);
  }
  return false;
}
function followPath(f, dt, sp) {
  if (!f.path || !f.path.length) return true;
  const [gx, gy] = f.path[0], dx = gx - f.px, dy = gy - f.py, st = sp * dt;
  if (Math.abs(dx) + Math.abs(dy) < .001) { f.path.shift(); return true; }
  if (Math.abs(dx) > .001) { f.px += Math.sign(dx) * Math.min(st, Math.abs(dx)); f.dir = dx < 0 ? 1 : 3; f.flip = dx > 0; }
  else { f.py += Math.sign(dy) * Math.min(st, Math.abs(dy)); f.dir = dy < 0 ? 2 : 0; }
  f.walk += st; f.moving = true; f.x = Math.round(f.px); f.y = Math.round(f.py);
  return true;
}
async function deliverMail() {
  const f = postman(), mine = myMail(); if (!mine.length) { f.trip = "back"; f.path = null; return; }
  P.dir = Math.abs(P.px - f.px) > Math.abs(P.py - f.py) ? (f.px < P.px ? 1 : 3) : (f.py < P.py ? 2 : 0);
  Sound.fx("mail");
  const from = [...new Set(mine.map(l => l.n || "누군가"))];
  await say(f.name, `${ME.call}! 헥헥… 편지 왔어요~ 📮\n${from.length > 1 ? from.slice(0, -1).join(", ") + ", " + josa(from[from.length - 1], "이/가") : josa(from[0], "이/가")} 보낸 편지${mine.length > 1 ? ` ${mine.length}통이에요` : "예요"}!`);
  for (const l of mine) { await showLetter(l); markSeen(l.id); }
  f.trip = "back"; f.path = null;
  await say(f.name, pick(["답장도 써 보면 좋아할 거예요!\n내 방 💌 편지함에서 쓸 수 있어요.", "그럼 또 배달하러 갈게요~ 안녕!", "편지 받으니까 기분 좋죠? 헤헤."]));
}
function showLetter(l) { // 편지 한 통 크게 보기
  return new Promise(res => {
    const p = $("#panel"); p.classList.remove("hide");
    const d = l.t ? new Date(l.t) : null, when = d ? `${d.getMonth() + 1}월 ${d.getDate()}일` : "";
    p.innerHTML = `<h2><div>💌 편지</div><span></span></h2><div class="letter"><div class="stk"></div><div class="body"></div><div class="from"></div></div><div class="grid quick"></div>`;
    p.querySelector("h2 span").textContent = `받는 사람: ${l.to}`;
    p.querySelector(".stk").textContent = l.s || "💌"; p.querySelector(".body").textContent = l.c;
    p.querySelector(".from").textContent = `— ${l.n || "누군가"}${when ? " · " + when : ""}`;
    const g = p.querySelector(".quick"), btns = [], card = (t, fn) => { const b = document.createElement("button"); b.className = "card"; b.textContent = t; b.onclick = fn; g.append(b); btns.push(b); };
    const close = () => { nav = null; p.classList.add("hide"); res(); };
    card("🔊 읽어 줘", () => Sound.speak(`${l.n}의 편지. ${l.c}`)); card("다 읽었어요", close);
    g.style.gridTemplateColumns = "repeat(2,1fr)"; setNav(btns, 2, close, 1);
    Sound.speak(`${l.n}의 편지. ${l.c}`);
  });
}

// ───────── 마을 게시판: 같은 방 친구들 순위 ─────────
const quizRight = () => Object.values(S.stat || {}).reduce((s, v) => s + (v.ok || 0), 0); // 한 번에 맞힌 문제
const gameWins = () => { const r = S.rec || {}, n = (k, f) => r[k] ? f(r[k]) || 0 : 0; return { ow: n("omok", v => v.w) + n("omokF", v => v.w), sw: n("sled", v => v.r[0]) + n("sledF", v => v.r[0]), tw: n("tag", v => v.best) }; };
const myStats = () => ({ n: ME.name.slice(0, 12), lv: S.lv, qc: quizRight(), cn: S.coin, ...gameWins() });
async function noticeBoard() {
  const rows = [{ ...myStats(), me: 1, on: 1 }];
  let note = "";
  if (Net.room && Net.status === "on") { // 이 방에 한 번이라도 들어온 사람 모두 (같은 이름은 가장 최근 기록 하나만, 내 이름은 지금 내 기록)
    const live = new Set(Net.list().map(q => q.id)), best = {};
    for (const [id, v] of Object.entries(Net.stats)) {
      if (id === myPid || !v || typeof v.lv !== "number" || typeof v.n !== "string") continue;
      const n = v.n.slice(0, 12); if (n === rows[0].n) continue;
      const r = { n, lv: v.lv, qc: v.qc || 0, cn: v.cn || 0, ow: v.ow || 0, sw: v.sw || 0, tw: v.tw || 0, t: v.t || 0, on: live.has(id) };
      if (!best[n] || r.t > best[n].t) best[n] = { ...r, on: r.on || (best[n] && best[n].on) }; else if (r.on) best[n].on = true;
    }
    rows.push(...Object.values(best));
    note = `👫 ${Net.room} 방에 한 번이라도 들어온 ${rows.length}명의 순위예요. 🟢 지금 같이 있는 사람`;
  } else note = Net.room ? NET_HELP() : "같이 놀기에서 방 코드로 들어가면\n같은 방 친구들과 순위를 비교할 수 있어요!";
  const p = $("#panel"); p.classList.remove("hide");
  p.innerHTML = `<h2><div>📋 마을 게시판</div><span></span></h2><div class="ranks"></div><div class="foot"></div>`;
  p.querySelector("h2 span").textContent = Net.room ? `방 ${Net.room}` : "나 혼자";
  const box = p.querySelector(".ranks"), PAGES = [
    [["lv", "⭐ 레벨 순위", v => `Lv.${v}`], ["qc", "📚 퀴즈 맞힌 개수", v => `${v}개`], ["cn", "💰 가진 돈", v => won(v)]],
    [["ow", "⚫ 오목 이긴 판", v => `${v}승`], ["sw", "🛷 썰매 경주 1등", v => `${v}번`], ["tw", "🏃 술래잡기 1등", v => `${v}번`]]];
  let page = 0;
  const show = () => {
    box.replaceChildren();
    for (const [k, title, fmt] of PAGES[page]) {
      const col = document.createElement("div"), h = document.createElement("h3"); h.textContent = title; col.append(h);
      const all = rows.slice().sort((a, b) => (b[k] || 0) - (a[k] || 0)), mi = all.findIndex(r => r.me), top = all.slice(0, 8).map((r, i) => [r, i]);
      if (mi >= 8) top.push([all[mi], mi]); // 내가 8등 밖이면 맨 아래에 내 등수도
      top.forEach(([r, i]) => { const d = document.createElement("div"); d.className = r.me ? "me" : ""; d.textContent = `${["🥇", "🥈", "🥉"][i] || `${i + 1}.`} ${r.on && Net.room ? "🟢" : ""}${r.n} · ${fmt(r[k] || 0)}`; col.append(d); });
      box.append(col);
    }
    tab.textContent = page ? "⭐ 레벨·퀴즈·돈 순위 보기" : "🎮 놀이 승리 순위 보기";
  };
  p.querySelector(".foot").textContent = note + (page ? "" : "\n오목은 할아버지·친구와 둬서 이긴 판, 썰매와 술래잡기는 1등 한 횟수예요.");
  const acts = document.createElement("div"); acts.className = "grid quick"; acts.style.gridTemplateColumns = "repeat(2,1fr)"; acts.style.marginTop = ".4rem";
  const tab = document.createElement("button"), close = document.createElement("button"); tab.className = close.className = "card"; close.textContent = "닫기"; acts.append(tab, close); p.append(acts);
  tab.onclick = () => { page = 1 - page; Sound.fx("move"); show(); };
  show();
  await new Promise(r => { close.onclick = () => { nav = null; p.classList.add("hide"); Sound.fx("back"); r(); }; setNav([tab, close], 2, close.onclick, 0); });
}
// 같은 방에 내 기록 알리기 (바뀌었을 때, 또는 30초마다)
let statLast = "", statT = 0;
setInterval(() => {
  if (!Net.room || Net.status !== "on" || P.map === "title") { statLast = ""; return; }
  const v = myStats(), j = JSON.stringify(v);
  if (j !== statLast || Date.now() - statT > 30000) {
    statLast = j; statT = Date.now();
    Net.setStats(v).then(ok => { if (!ok && Net.status === "on") { const { ow, sw, tw, ...old } = v; Net.setStats(old); } });
  }
}, 3000);

// ───────── 기록판 (메뉴) ─────────
function recordsPanel() {
  const cards = NPCS.flatMap(n => n.id === "teacher" ? [{ ...n, sub: "math" }, { ...n, sub: "money" }] : [n]).map(n => { const s = S.stat[n.sub] || { ok: 0, all: 0 }; return { icon: face(n.look), name: SUBNAME[n.sub], sub: s.all ? `맞힘 ${s.ok} / ${s.all}` : "아직", desc: s.all ? `${n.name}의 문제 ${s.all}개 중 ${s.ok}개를 한 번에 맞혔어요 (${Math.round(s.ok / s.all * 100)}%).` : `${josa(n.name, "을/를")} 만나러 가 볼까요?` }; });
  const sl = rec("sled", { n: 0, r: [0, 0, 0, 0, 0], coins: 0 }), om = rec("omok", { w: 0, l: 0, d: 0 }), tg = rec("tag", { n: 0, best: 0, most: 0 }), sf = rec("sledF", { n: 0, r: [0, 0, 0, 0, 0], coins: 0 }), of = rec("omokF", { w: 0, l: 0, d: 0 });
  const fishN = Object.values(S.fish || {}).reduce((a, b) => a + b, 0), fishK = FISH.filter(f => S.fish[f.id]).length;
  const bestRank = sl.r.findIndex(v => v > 0);
  cards.push(
    { icon: itemIcon({ icon: "🛷" }), name: "썰매 경주", sub: sl.n ? `${sl.n}판 · 🥇${sl.r[0]} 🥈${sl.r[1]} 🥉${sl.r[2]}` : "아직", desc: sl.n ? `최고 ${bestRank + 1}등! 1등 ${sl.r[0]}번, 2등 ${sl.r[1]}번, 3등 ${sl.r[2]}번, 4·5등 ${sl.r[3] + sl.r[4]}번. 주운 동전 ${sl.coins}개.` : "연못 위 썰매에 말을 걸어 봐요!" },
    { icon: itemIcon({ icon: "⚫" }), name: "오목", sub: om.w + om.l + om.d ? `${om.w}승 ${om.l}패${om.d ? ` ${om.d}무` : ""}` : "아직", desc: om.w + om.l + om.d ? `오목 할아버지와 ${om.w + om.l + om.d}판 둬서 ${om.w}번 이겼어요.` : "마을 광장의 오목 할아버지에게 말을 걸어 봐요!" },
    { icon: itemIcon({ icon: "🛷" }), name: "같이 썰매 경주", sub: sf.n ? `${sf.n}판 · 🥇${sf.r[0]} 🥈${sf.r[1]}` : "아직", desc: sf.n ? `같이 놀기 친구와 ${sf.n}번 경주해서 1등 ${sf.r[0]}번, 2등 ${sf.r[1]}번, 3등 ${sf.r[2]}번 했어요.` : "같이 놀기 방에서 썰매에 말을 걸어 봐요!" },
    { icon: itemIcon({ icon: "⚪" }), name: "같이 오목", sub: of.w + of.l + of.d ? `${of.w}승 ${of.l}패${of.d ? ` ${of.d}무` : ""}` : "아직", desc: of.w + of.l + of.d ? `같이 놀기 친구와 ${of.w + of.l + of.d}판 둬서 ${of.w}번 이겼어요.` : "같이 놀기 방에서 오목 할아버지에게 말을 걸어 봐요!" },
    { icon: itemIcon({ icon: "🏃" }), name: "같이 술래잡기", sub: tg.n ? `${tg.n}판 · 1등 ${tg.best}번` : "아직", desc: tg.n ? `가장 많이 잡은 판에서 ${tg.most}번 잡았어요.` : "같이 놀기 방에서 친구와 해 봐요!" },
    { icon: itemIcon({ icon: "🎣" }), name: "낚시", sub: fishN ? `${fishN}마리 · ${fishK}/${FISH.length}종` : "아직", desc: fishN ? `지금까지 ${fishN}마리를 낚았어요.` : "낚시꾼 삼촌에게 말을 걸어 봐요!" });
  return grid("🏆 기록판", `퀴즈 맞힌 문제 ${quizRight()}개 · Lv.${S.lv}`, cards, 4);
}

// ───────── 마을 지도 (메뉴) ─────────
function townMap() {
  return new Promise(res => {
    const p = $("#panel"); p.classList.remove("hide");
    p.innerHTML = `<h2><div>🗺️ 마을 지도</div><span></span></h2><canvas class="tmap"></canvas><div class="foot"></div>`;
    const here = inRoom() ? HOUSES.find(h => h.id === P.map) || (P.map === "home" ? HOUSES[0] : null) : null;
    p.querySelector("h2 span").textContent = P.map === "town" ? "⭐ 지금 있는 곳" : here ? `지금 ${here.name} 안` : "";
    const c = p.querySelector("canvas"), Z = 12, g = c.getContext("2d"); c.width = W * Z; c.height = H * Z; g.imageSmoothingEnabled = false;
    const COL = { g: "#eef3f8", p: "#d8c8b0", w: "#9ad4f0", s: "#ecdcaa", f: "#cfe8b8" };
    const paint = now => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = town.kind[at(x, y)]; g.fillStyle = COL[k] || "#eef3f8"; g.fillRect(x * Z, y * Z, Z, Z); }
      g.fillStyle = "#5a9a62"; for (const [x, y] of town.trees) { g.beginPath(); g.arc(x * Z + Z / 2, y * Z + Z / 2, Z * .42, 0, 7); g.fill(); }
      const ico = (e, x, y, s = 20) => g.drawImage(iconSprite(e, s), Math.round(x * Z + Z / 2 - s / 2), Math.round(y * Z + Z / 2 - s / 2));
      ico("🎄", 21.5, 15.5, 28); ico("⛲", 21.5, 26.5, 24); PLOTS.slice(0, 1).forEach(([x, y]) => ico("🌱", x, y, 18)); ico("🛷", 37, 18, 18); ico("🎣", 33, 22, 18); ico("⚫", 24.5, 18, 16); ico("📋", NOTICE[0], NOTICE[1], 18); ico("🏰", 26.5, 2.5, 22); ico("🧺", 19, 45, 20); ico("🦕", 35.5, 40.5, 18);
      g.textAlign = "center"; g.textBaseline = "top"; g.font = "bold 13px sans-serif";
      for (const h of HOUSES) {
        g.fillStyle = h.roof; g.fillRect(h.x * Z, h.y * Z, h.w * Z, 4 * Z); g.fillStyle = "#00000025"; g.fillRect(h.x * Z, (h.y + 3) * Z, h.w * Z, Z);
        const blink = here === h && Math.sin(now * 6) > 0; if (blink) { g.strokeStyle = "#ffd84a"; g.lineWidth = 6; g.strokeRect(h.x * Z, h.y * Z, h.w * Z, 4 * Z); }
        g.drawImage(iconSprite(h.icon, 26), Math.round((h.x + h.w / 2) * Z - 13), h.y * Z + 6);
        const t = h.name, w = g.measureText(t).width + 10, cxm = (h.x + h.w / 2) * Z; g.fillStyle = "#ffffffdd"; g.fillRect(cxm - w / 2, (h.y + 4) * Z + 2, w, 17); g.fillStyle = "#2a2a3a"; g.fillText(t, cxm, (h.y + 4) * Z + 4);
      }
      for (const q of Net.list()) if (q.m === "town") { g.fillStyle = "#ff6fa8"; g.beginPath(); g.arc(q.x * Z + Z / 2, q.y * Z + Z / 2, Z * .55, 0, 7); g.fill(); g.fillStyle = "#c03a78"; g.fillText(q.n, q.x * Z + Z / 2, q.y * Z + Z); }
      if (P.map === "town") { const x = P.px * Z + Z / 2, y = P.py * Z + Z / 2, r = Z * (.8 + Math.sin(now * 6) * .2); g.fillStyle = "#e0483e"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke(); g.drawImage(iconSprite("⭐", 22), x - 11, y - 38); }
    };
    let alive = true; const loop = () => { if (!alive) return; paint(performance.now() / 1000); requestAnimationFrame(loop); }; loop();
    p.querySelector(".foot").textContent = "⭐ 나   🩷 친구   🎄 트리   ⛲ 소원 분수   📋 게시판   ⚫ 오목   🛷 썰매   🎣 낚시   🏰 호그와트 가는 길";
    const close = document.createElement("button"); close.className = "card"; close.textContent = "닫기"; p.append(close);
    const done = () => { alive = false; nav = null; p.classList.add("hide"); Sound.fx("back"); res(); };
    close.onclick = done; setNav([close], 1, done);
  });
}
let bagTab = 0;
async function bag() {
  let i = 0;
  for (;;) {
    const placed = Object.values(S.placed), gear = [...GEAR.flatMap(g => g.list().map(it => ({ it, g })))], stuff = ALL.filter(it => S.own.includes(it.id) && !gear.some(x => x.it.id === it.id));
    if (!stuff.length && !gear.length) { await say("가방", "아직 텅 비어 있어.\n퀴즈로 용돈을 모아서 가게에 가 보자!"); return false; }
    const tabs = { list: [`📦 일반 물건 ${stuff.length}`, `⚔️ 장비 ${gear.length}`], cur: bagTab };
    const foot = bagTab ? ui("장비를 고르면 끼거나 빼요. Tab 키로 탭을 바꿔요", "장비를 톡 누르면 끼거나 빼요") : ui("물건을 골라 집에 놓아요. Tab 키로 탭을 바꿔요", "물건을 톡 눌러서 집에 놓아요");
    const cards = bagTab ? gear.map(({ it, g }) => { const on = g.cur() === it.id; return { icon: gearPic(g, it), name: it.name, sub: on ? `${g.icon} 끼고 있어요` : `${g.icon} ${g.name}`, cls: on ? "have" : "", desc: it.desc || "" }; })
      : stuff.map(it => ({ icon: itemIcon(it), name: it.name, desc: it.desc, cls: placed.includes(it.id) ? "have" : "", sub: placed.includes(it.id) ? "방에 있음" : "놓기" }));
    i = await grid("🎒 가방", `${stuff.length + gear.length}개`, cards, 4, i, foot, tabs);
    if (i <= -10) { bagTab = -10 - i; i = 0; continue; }
    if (i < 0) return false;
    if (bagTab) { const { it, g } = gear[i], on = g.cur() === it.id, r = setGear(g, on ? null : it.id); if (!r || r === "quiet") continue; Sound.fx("buy"); toast(on ? `${josa(it.name, "을/를")} 뺐어요` : `${g.icon} ${josa(it.name, "을/를")} 꼈어요!`); continue; }
    const it = stuff[i];
    if (P.map !== "home") await say("가방", `${josa(it.name, "은/는")} ${ME.nick}네 집 안에서 놓을 수 있어.`);
    else {
      const x = P.x + DX[P.dir], y = P.y + DY[P.dir];
      if (placed.includes(it.id)) { for (const k in S.placed) if (S.placed[k] === it.id) delete S.placed[k]; }
      else if (blocked(x, y) || Math.abs(x - room().door[0]) + Math.abs(y - room().door[1]) <= 1) await say("가방", "바로 앞에는 놓을 수 없어.\n빈 바닥을 바라보고 다시 열어 보자!");
      else { S.placed[x + "," + y] = it.id; P.px = P.x; P.py = P.y; Sound.fx("buy"); toast(`${josa(it.name, "을/를")} 놓았다!`); return true; }
    }
    save();
  }
}

// ───────── 시작 화면 ─────────
async function title() {
  P.map = "title"; resize(); ["#hud", "#keys", "#pad", "#clock"].forEach(s => $(s).classList.add("hide"));
  if (playLeft() <= 0) { S = load() || S; await goodbye(true); }
  $("#title").classList.remove("bye");
  const el = $("#title"); el.classList.remove("hide");
  el.innerHTML = `<h1><em></em><br>퀴즈마을</h1><div class="win box"><p class="hide"></p><div class="opts col"></div></div><div class="tip"></div>`; setTouch(touch);
  el.querySelector("em").textContent = CONFIG.nick + "의"; document.title = CONFIG.nick + "의 퀴즈마을";
  const p = el.querySelector("p"), box = el.querySelector(".opts"), saved = load();
  for (;;) {
    p.classList.add("hide"); box.className = "opts col";
    const r = await choose(box, saved ? ["이어하기", "새로 시작하기"] : ["시작하기"], 1, null);
    if (saved && r === 0) { S = saved; break; }
    p.classList.remove("hide"); box.className = "opts";
    if (saved) { p.textContent = "지금까지 모은 것이 모두 사라져요. 정말 새로 시작할까요?"; if (await choose(box, ["아니요, 돌아갈래요", "네, 새로 시작해요"], 2, 0) === 0) continue; }
    let look, name = null;
    while (name === null) { // 뒤로가기를 누르면 한 단계 앞으로 돌아간다
      p.textContent = "누구로 놀아 볼까?"; box.className = "opts";
      look = await choose(box, LOOKS.map(l => { const [c, g] = mk(16, 20); g.drawImage(charSprite(l, 0, 0), 0, -HEADROOM); return [c]; }), 4, -1);
      if (look < 0) break;
      p.textContent = "이름을 지어 주세요"; box.className = "opts naming"; el.classList.add("typing");
      name = await askName(box, "", true, false); box.className = "opts"; el.classList.remove("typing");
    }
    if (look < 0) continue;
    S = { ...fresh(), name, look }; break;
  }
  el.classList.add("hide"); showNames(); const first = S.own.length === 0 && S.exp === 0 && S.lv === 1 && !S.gift && !Object.keys(S.stat).length;
  Sound.set({ music: S.music }); FAMILY.forEach(f => delete S.placed[f.x + "," + f.y]);
  // 집 구조가 바뀌어도 장난감이 벽에 끼지 않게
  for (const k in S.placed) { const [x, y] = k.split(",").map(Number), r = ROOMS.home; if (x >= r.w || y >= r.h || r.solid[y * r.w + x] || thingAt(r, x, y) || (x === r.door[0] && y === r.door[1])) delete S.placed[k]; }
  const ok = reach[at(S.x, S.y)]; warp("town", ok ? S.x : 6, ok ? S.y : 13, 0);
  if (S.room && Net.ready && Net.room !== S.room) joinRoom(S.room); updateEmoteBtn(); // 지난번 방에 다시 들어간다
  sparks = []; for (let i = 0; i < 6; i++) addSpark();
  ["#hud", "#keys", "#pad"].forEach(s => $(s).classList.remove("hide")); hud(); save(); // 남은 시간은 메뉴에서만 보여요
  if (first) run(() => say("촌장님", `${ME.call}, 퀴즈마을에 온 걸 환영한다!`, "문 위에 ? 가 떠 있는 집에 들어가 보렴.\n안에 있는 친구에게 " + ui("Space 키를", "노란 말하기 버튼을") + " 누르면 퀴즈를 낼 거야.", "퀴즈를 맞히면 용돈이 생긴단다!\n장난감, 모자, 귀여운 펫까지 살 수 있지.", `참, ${ME.nick}네 집 돼지저금통도 매일 열어 보렴.\n그럼 즐거운 모험이 되길!`));
}
requestAnimationFrame(frame);
title();

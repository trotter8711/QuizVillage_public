// 배경음악 · 효과음 · 문제 읽어주기 (음원 파일 없이 코드로 만든 8비트 소리)
const Sound = (() => {
  let ac = null, master, timer = null, step = 0, nextT = 0;
  let music = true;
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return 440 * Math.pow(2, (N[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (+m[3] + 1) * 12 - 69) / 12); };

  // 장소마다 다른 배경음악. 곡은 모두 저작권이 끝난 옛 노래이거나 이 게임을 위해 새로 지은 것
  // mel: 한 칸이 반 박자(또는 16분음표), "-"는 앞 음을 늘리는 자리, "/"는 마디 구분(보기 좋게만)
  // bass: 마디마다 화음 ("-"이면 쉼), pat: 화음을 어떤 순서로 짚을지 (-1은 쉼)
  const CH = { C: ["C3", "G3", "E3"], G: ["G2", "D3", "B2"], Am: ["A2", "E3", "C3"], F: ["F2", "C3", "A2"], Em: ["E2", "B2", "G2"], Dm: ["D3", "A3", "F3"], E: ["E2", "B2", "G#2"], B: ["B2", "F#3", "D#3"] };
  const P8 = [0, -1, 1, -1, 2, -1, 1, -1], P6 = [0, -1, 1, -1, 2, -1];
  const TRACKS = {
    // 징글벨 (J. Pierpont, 1857). 처음 화면
    title: { beat: .16, bells: true,
      mel: "E5 - E5 - E5 - - - E5 - E5 - E5 - - - E5 - G5 - C5 - - D5 E5 - - - - - - - " +
        "F5 - F5 - F5 - - F5 F5 - E5 - E5 - E5 E5 E5 - D5 - D5 - E5 - D5 - - - G5 - - - " +
        "E5 - E5 - E5 - - - E5 - E5 - E5 - - - E5 - G5 - C5 - - D5 E5 - - - - - - - " +
        "F5 - F5 - F5 - - F5 F5 - E5 - E5 - E5 E5 G5 - G5 - F5 - D5 - C5 - - - - - - - " +
        "G4 - E5 - D5 - C5 - G4 - - - - - G4 G4 G4 - E5 - D5 - C5 - A4 - - - - - - - " +
        "A4 - F5 - E5 - D5 - B4 - - - - - - - G5 - G5 - F5 - D5 - E5 - - - - - - - " +
        "G4 - E5 - D5 - C5 - G4 - - - - - - - G4 - E5 - D5 - C5 - A4 - - - - - A4 - " +
        "A4 - F5 - E5 - D5 - G5 - G5 - G5 - G5 G5 A5 - G5 - F5 - D5 - C5 - - - G5 - - -",
      bass: "C C C C F C G G C C C C F C G C C C C F F G G C C C C F F G G C" },
    // 위 위시 유 어 메리 크리스마스 (영국 옛 캐럴). 겨울 마을
    town: { beat: .15, bar: 6, bells: true, pat: [0, -1, 2, -1, 1, -1],
      mel: "- - - - G4 - / C5 - C5 D5 C5 B4 / A4 - A4 - A4 - / D5 - D5 E5 D5 C5 / B4 - G4 - G4 - / E5 - E5 F5 E5 D5 / C5 - A4 - G4 G4 / A4 - D5 - B4 - / C5 - - - G4 - / " +
        "C5 - C5 D5 C5 B4 / A4 - A4 - A4 - / D5 - D5 E5 D5 C5 / B4 - G4 - G4 - / E5 - E5 F5 E5 D5 / C5 - A4 - G4 G4 / A4 - D5 - B4 - / C5 - - - - -",
      bass: "- C F G Em Am F G C C F G Em Am F G C" },
    // 퀴즈마을 산책 (이 게임을 위해 새로 지은 곡). 예전 마을 음악
    walk: { beat: .14, mel: "C5 - E5 G5 - - E5 - / D5 - G5 - B4 - D5 - / C5 - E5 A5 - - G5 - / F5 - E5 - D5 - - - / E5 - G5 C6 - - B5 - / A5 - G5 - D5 - G5 - / A5 G5 F5 E5 D5 - C5 - / D5 - E5 - C5 - - -",
      bass: "C G Am F C Dm G C" },
    // 브람스의 자장가 (1868). 하늘이네 집
    home: { beat: .21, bar: 6, lead: "triangle", vol: .07, pat: [0, -1, 2, -1, 1, -1],
      mel: "- - - - E5 E5 / G5 - - E5 E5 - / G5 - - E5 G5 - / C6 - B5 - - A5 / A5 - G5 - D5 E5 / F5 - D5 - D5 E5 / F5 - - D5 F5 - / B5 A5 G5 - B5 - / C6 - - - - -",
      bass: "C C C F G G G G C" },
    // 환희의 송가 (베토벤, 1824). 새싹 유치원
    school: { beat: .15,
      mel: "E5 - E5 - F5 - G5 - / G5 - F5 - E5 - D5 - / C5 - C5 - D5 - E5 - / E5 - - D5 D5 - - - / E5 - E5 - F5 - G5 - / G5 - F5 - E5 - D5 - / C5 - C5 - D5 - E5 - / D5 - - C5 C5 - - - / " +
        "D5 - D5 - E5 - C5 - / D5 - E5 F5 E5 - C5 - / D5 - E5 F5 E5 - D5 - / C5 - D5 - G4 - - - / E5 - E5 - F5 - G5 - / G5 - F5 - E5 - D5 - / C5 - C5 - D5 - E5 - / D5 - - C5 C5 - - -",
      bass: "C G C G C G C C G C G G C G C C" },
    // 미뉴에트 G장조 (페촐트, 1725). 도서관: 조용하고 우아하게
    library: { beat: .17, bar: 6, lead: "triangle", vol: .065, pat: [0, -1, 2, -1, 1, -1],
      mel: "G5 - C5 D5 E5 F5 / G5 - C5 - C5 - / A5 - F5 G5 A5 B5 / C6 - C5 - C5 - / F5 - G5 F5 E5 D5 / E5 - F5 E5 D5 C5 / B4 - C5 D5 E5 C5 / D5 - - - - - / " +
        "G5 - C5 D5 E5 F5 / G5 - C5 - C5 - / A5 - F5 G5 A5 B5 / C6 - C5 - C5 - / F5 - G5 F5 E5 D5 / E5 - F5 E5 D5 C5 / D5 - E5 D5 C5 B4 / C5 - - - - -",
      bass: "C C F C F C G G C C F C F C G C" },
    // 런던 다리 (영국 옛 동요). 장난감 가게
    toy: { beat: .14, mel: "G5 - - A5 G5 - F5 - / E5 - F5 - G5 - - - / D5 - E5 - F5 - - - / E5 - F5 - G5 - - - / G5 - - A5 G5 - F5 - / E5 - F5 - G5 - - - / D5 - - - G5 - - - / E5 - C5 - - - - -",
      bass: "C C G C C C G C" },
    // 엘리제를 위하여 (베토벤, 1810). 모자 가게: 멋쟁이 가게
    hat: { beat: .13, bar: 6, lead: "triangle", vol: .07,
      mel: "E6 D#6 E6 B5 D6 C6 / A5 - - C5 E5 A5 / B5 - - E5 G#5 B5 / C6 - - E5 E6 D#6 / E6 D#6 E6 B5 D6 C6 / A5 - - C5 E5 A5 / B5 - - E5 C6 B5 / A5 - - - E6 D#6",
      bass: "- Am E Am - Am E Am" },
    // 메리의 어린 양 (미국 옛 동요, 1830). 펫 가게
    pet: { beat: .15, mel: "E5 - D5 - C5 - D5 - / E5 - E5 - E5 - - - / D5 - D5 - D5 - - - / E5 - G5 - G5 - - - / E5 - D5 - C5 - D5 - / E5 - E5 - E5 - E5 - / D5 - D5 - E5 - D5 - / C5 - - - - - - -",
      bass: "C C G C C C G C" },
    // 팝 고즈 더 위즐 (영국 옛 동요). 빵집: 통통 튀는 6/8박자
    bakery: { beat: .15, bar: 6, mel: "C5 - C5 D5 - D5 / E5 G5 E5 C5 - - / C5 - C5 D5 - D5 / E5 - - C5 - - / C5 - C5 D5 - D5 / E5 G5 E5 C5 - - / A5 - - D5 - F5 / E5 - - C5 - -",
      bass: "C C G C C C F C" },
    // 성자의 행진 (미국 옛 노래). 마을회관
    hall: { beat: .13,
      mel: "- - C5 - E5 - F5 - / G5 - - - - - - - / - - C5 - E5 - F5 - / G5 - - - - - - - / - - C5 - E5 - F5 - / G5 - - - E5 - - - / C5 - - - E5 - - - / D5 - - - - - - - / " +
        "- - E5 - E5 - D5 - / C5 - - - - - C5 - / E5 - - - G5 - - - / G5 - - - F5 - - - / - - - - E5 - F5 - / G5 - - - E5 - - - / C5 - - - D5 - - - / C5 - - - - - - -",
      bass: "C C C C C C C G G C C F F C G C" },
    // 반짝반짝 작은 별 (프랑스 옛 노래). 천문대: 별처럼 반짝이는 소리를 덧붙인다
    observatory: { beat: .26, per: 2, pat: [0, 2], lead: "triangle", vol: .07, sparkle: true,
      mel: "C5 C5 G5 G5 A5 A5 G5 - / F5 F5 E5 E5 D5 D5 C5 - / G5 G5 F5 F5 E5 E5 D5 - / G5 G5 F5 F5 E5 E5 D5 - / C5 C5 G5 G5 A5 A5 G5 - / F5 F5 E5 E5 D5 D5 C5 -",
      bass: "C C F C F C G C C F C G C F C G C C F C F C G C" },
    // 산왕의 궁전에서 (그리그, 1875). 공룡 박물관: 살금살금 낮은 소리
    museum: { beat: .15, pat: [0, -1, 0, -1, 0, -1, 0, -1], vol: .028,
      mel: "A3 B3 C4 D4 E4 C4 E4 - / D#4 B3 D#4 - D4 A#3 D4 - / A3 B3 C4 D4 E4 C4 E4 A4 / G4 E4 C4 E4 G4 - - - / " +
        "A4 B4 C5 D5 E5 C5 E5 - / D#5 B4 D#5 - D5 A#4 D5 - / A4 B4 C5 D5 E5 C5 E5 A5 / G5 E5 C5 E5 G5 - - -",
      bass: "Am B Am C Am B Am C" },
    // 맥도널드 할아버지 (미국 옛 동요). 할머니네 농가
    farm: { beat: .14,
      mel: "C5 - C5 - C5 - G4 - / A4 - A4 - G4 - - - / E5 - E5 - D5 - D5 - / C5 - - - - - G4 - / C5 - C5 - C5 - G4 - / A4 - A4 - G4 - - - / E5 - E5 - D5 - D5 - / C5 - - - - - G4 G4 / " +
        "C5 - C5 - C5 - G4 G4 / C5 - C5 - C5 - - - / C5 - C5 - C5 - G4 - / A4 - A4 - G4 - - - / E5 - E5 - D5 - D5 - / C5 - - - - - - -",
      bass: "C F G C C F G C C C C F G C" },
    // 노를 저어라 (미국 옛 동요). 연못가와 낚시
    pond: { beat: .17, bar: 6, lead: "triangle", vol: .07,
      mel: "C5 - - C5 - - / C5 - D5 E5 - - / E5 - D5 E5 - F5 / G5 - - - - - / C6 C6 C6 G5 G5 G5 / E5 E5 E5 C5 C5 C5 / G5 - F5 E5 - D5 / C5 - - - - -",
      bass: "C C C C C C G C" },
  };
  for (const t of Object.values(TRACKS)) {
    t.mel = t.mel.split(/\s+/).filter(x => x && x !== "/"); t.bass = t.bass.split(" ");
    t.bar = t.bar || 8; t.per = t.per || t.bar; t.pat = t.pat || (t.per === 6 ? P6 : P8);
  }
  let cur = TRACKS.title, curName = "title";

  function note(type, f, t, len, vol, slideTo) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.linearRampToValueAtTime(slideTo, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.02);
  }
  function tick() {
    if (!music || document.hidden) { nextT = 0; return; }
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.06;
    while (nextT < ac.currentTime + 0.3) {
      const T = cur, M = T.mel, s = step % M.length, m = M[s];
      if (m !== "-") {
        let l = 1; while (M[(s + l) % M.length] === "-" && l < 8) l++;
        const f = hz(m), len = T.beat * l * 0.95;
        note(T.lead || "square", f, nextT, len, T.vol || 0.032);
        if (T.sparkle) note("sine", f * 4, nextT + 0.02, 0.18, 0.012);
      }
      const c = CH[T.bass[Math.floor(s / T.per) % T.bass.length]], b = T.pat[s % T.per];
      if (c && b >= 0) note("triangle", hz(c[b]), nextT, Math.min(.3, T.beat * 1.6), 0.1);
      if (T.bells && s % 2 === 0) { note("triangle", 3136, nextT, 0.05, 0.018); note("triangle", 4186, nextT, 0.04, 0.012); } // 썰매 방울
      nextT += T.beat; step++;
    }
  }
  const SFX = {
    move:  t => note("square", 660, t, 0.05, 0.03),
    ok:    t => note("square", 880, t, 0.09, 0.05),
    back:  t => note("square", 330, t, 0.09, 0.05),
    blip:  t => note("square", 520, t, 0.03, 0.014),
    good:  t => ["C5", "E5", "G5", "C6"].forEach((n, i) => note("square", hz(n), t + i * 0.08, 0.16, 0.07)),
    bad:   t => { note("triangle", 260, t, 0.2, 0.16, 200); note("triangle", 200, t + 0.2, 0.3, 0.16, 150); },
    coin:  t => { note("square", 988, t, 0.07, 0.06); note("square", 1319, t + 0.07, 0.3, 0.06); },
    buy:   t => ["G4", "C5", "E5", "G5", "E5", "G5"].forEach((n, i) => note("square", hz(n), t + i * 0.09, 0.15, 0.07)),
    level: t => ["C5", "C5", "C5", "E5", "G5", "E5", "G5", "C6"].forEach((n, i) => note("square", hz(n), t + i * 0.11, 0.22, 0.08)),
    door:  t => note("triangle", 180, t, 0.25, 0.2, 320),
    bark:  t => { note("square", 520, t, 0.07, 0.05, 380); note("square", 560, t + 0.13, 0.08, 0.05, 400); },
    meow:  t => note("triangle", 700, t, 0.35, 0.09, 950),
    flap:  t => { for (let i = 0; i < 4; i++) note("triangle", 900 + i * 120, t + i * 0.04, 0.03, 0.05); },
    yum:   t => ["E5", "G5", "E5", "C6"].forEach((n, i) => note("triangle", hz(n), t + i * 0.07, 0.1, 0.1)),
    water: t => { for (let i = 0; i < 6; i++) note("triangle", 1200 + Math.random() * 600, t + i * 0.04, 0.05, 0.04); },
    jump:  t => note("square", 300, t, 0.16, 0.05, 720),
    toss:  t => note("triangle", 500, t, 0.2, 0.1, 900),
    fart:  t => { note("sawtooth", 110, t, 0.45, 0.09, 70); note("square", 90, t + 0.05, 0.4, 0.04, 60); },
    boing: t => note("triangle", 200, t, 0.3, 0.15, 600),
    dice:  t => { for (let i = 0; i < 5; i++) note("square", 800 + (i % 2) * 300, t + i * 0.05, 0.03, 0.04); },
    roar:  t => note("sawtooth", 160, t, 0.5, 0.07, 90),
    mail:  t => { note("square", hz("G5"), t, 0.08, 0.05); note("square", hz("G5"), t + 0.1, 0.08, 0.05); note("square", hz("C6"), t + 0.2, 0.2, 0.05); },
  };
  function split(text, english) {
    text = text.replace(/\p{Extended_Pictographic}|\u{FE0F}/gu, " ");
    const clean = t => t.replace(/[~○()]/g, " ").replace(/\s+/g, " ").trim();
    if (!english) return [{ lang: "ko", text: clean(text) }];
    text = text.replace(/[가-힣]+(?:\s[가-힣]+)*\s*\(([A-Za-z][^)]*)\)/g, "$1") // "애플 (apple)"은 apple만 읽는다
      .replace(/([A-Za-z]\s*)\(\s*\)/g, "$1, blank, ");                        // 빈칸
    const out = [];
    for (const t of text.match(/[A-Za-z][A-Za-z'’ ,.?!-]*|[^A-Za-z]+/g) || []) if (/[A-Za-z가-힣0-9]/.test(t)) out.push({ lang: /[A-Za-z]/.test(t) ? "en" : "ko", text: clean(t) });
    return out;
  }
  // 컴퓨터나 아이폰에 있는 음성 중 사람 목소리에 가장 가까운 것을 고른다
  function bestVoice(lang) {
    const us = v => /^en[-_]US/i.test(v.lang) ? 2 : 0;
    const good = v => (/natural|neural|premium/i.test(v.name) ? 8 : /enhanced|siri/i.test(v.name) ? 6 : /google/i.test(v.name) ? 5 : /samantha|ava|allison|yuna/i.test(v.name) ? 4 : 0) + (lang === "en" ? us(v) : 0);
    return speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith(lang)).sort((a, b) => good(b) - good(a))[0];
  }
  if (window.speechSynthesis) speechSynthesis.getVoices(); // 음성 목록을 미리 불러 둔다

  return {
    split, init() { // 브라우저는 첫 키 입력 뒤에만 소리를 허용한다
      if (ac) { if (ac.state === "suspended") ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC(); master = ac.createGain(); master.connect(ac.destination);
      timer = setInterval(tick, 80);
    },
    fx(n) { if (ac && SFX[n]) SFX[n](ac.currentTime + 0.005); },
    set(o) { if ("music" in o) music = o.music; },
    // 장소에 맞는 곡으로 바꾼다. 같은 곡이면 그대로 이어서
    play(name) { if (name === curName || !TRACKS[name]) return; curName = name; cur = TRACKS[name]; step = 0; if (ac) nextT = Math.max(nextT, ac.currentTime + 0.12); },
    get track() { return curName; },
    hush() { if (window.AndroidApp) AndroidApp.hush(); else if (window.speechSynthesis) speechSynthesis.cancel(); },
    // english: 영어 퀴즈이면 영어 부분만 원어민 음성으로 나누어 읽는다
    speak(text, english) {
      const parts = split(text, english);
      if (window.AndroidApp) { AndroidApp.speak(JSON.stringify(parts)); return; } // 안드로이드 앱에서는 핸드폰의 음성 읽기를 쓴다
      if (!window.speechSynthesis) return;
      speechSynthesis.cancel();
      for (const p of parts) {
        const u = new SpeechSynthesisUtterance(p.text), en = p.lang === "en", v = bestVoice(p.lang);
        u.lang = en ? "en-US" : "ko-KR"; u.rate = en ? 0.85 : 0.95; u.pitch = en ? 1 : 1.1;
        if (v) u.voice = v;
        speechSynthesis.speak(u);
      }
    },
  };
})();

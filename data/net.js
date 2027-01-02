"use strict";
// ───────────────────────────────────────────────
//  같이 놀기 (여러 명이 한 마을에서)
//  Firebase Realtime Database 의 주소 하나만 있으면 돼요. SDK 없이 REST(fetch)와 스트리밍(EventSource)으로 주고받아요.
//  ONLINE_URL 에 데이터베이스 주소를 넣어 주세요. 예: "https://quizvillage-xxxx-default-rtdb.asia-southeast1.firebasedatabase.app"
//  데이터 모양: /rooms/{방 코드}/players/{기기마다 다른 id} = { n 이름, m 장소, x, y, d 방향, w 걷는 중, lk 모습, pt 펫, j 점프 횟수, e 이모티콘,
//                                                          c 채팅, ci 채팅 번호, tr 술래잡기 판 번호, tc 잡은 수, t 시각 }
//              /rooms/{방 코드}/tag = { it 술래 id, s 시작 시각, d 몇 초, at 술래가 바뀐 시각 }  (같이 술래잡기)
//              /rooms/{방 코드}/stats/{기기 id} = { n 이름, lv 레벨, qc 퀴즈 맞힌 수, cn 가진 돈, ow 오목 이긴 판, sw 썰매 1등, tw 술래잡기 1등, t 시각 }  (마을 게시판 순위)
//              /rooms/{방 코드}/match = { k 놀이(omok·sled), h 연 사람, hn 이름, g 상대, gn 이름, s 0 모이는 중·1 하는 중·2 끝, t 연 시각, st 출발 시각, seed, mv 오목 수, w 이긴 사람, j {id: 이름} 참가자, r {id: {x, y, f 도착 시각, q 그만둠}} }  (같이 오목·썰매)
//              /rooms/{방 코드}/cards/{쪽지 id} = { n 쓴 사람, c 내용, d 카드 모양 0~3, p 기기 id, t 시각 }  (광장 트리 쪽지)
//              /rooms/{방 코드}/letters/{편지 id} = { n 보낸 사람, c 내용, s 스티커, p 보낸 기기 id, t 시각 }  (하늘이 방 편지함)
// ───────────────────────────────────────────────
const ONLINE_URL = "https://quizvillage-cde7e-default-rtdb.asia-southeast1.firebasedatabase.app";

const Net = (() => {
  let base = "", room = "", pid = "", es = null, timer = null, getState = null, last = "", lastT = 0, status = "off", sending = false, offset = 0, tag = null, letters = {}, stats = {}, match = null, cards = {};
  const pending = new Set(); // 아직 끝나지 않은 보내기 (방에서 나간 뒤에 도착하면 다시 지운다)
  const track = pr => { pending.add(pr); pr.finally(() => pending.delete(pr)).catch(() => { }); return pr; };
  const players = {}; // id → { d: 받은 데이터, seen: 마지막으로 소식이 온 시각 }
  const url = p => `${base}/rooms/${room}/${p}.json`;
  function apply(path, data, merge) {
    const all = path.split("/").filter(Boolean);
    if (!all.length) { // 방 전체: 처음 들어왔을 때
      if (merge) { for (const k in data || {}) apply("/" + k, data[k], true); return; }
      tag = data && data.tag || null; letters = { ...(data && data.letters || {}) }; stats = { ...(data && data.stats || {}) }; match = data && data.match || null; cards = { ...(data && data.cards || {}) }; return applyPlayers([], data && data.players, false, true);
    }
    if (all[0] === "tag") { // 술래잡기 판
      if (all.length === 1) tag = data ? (merge && tag ? { ...tag, ...data } : data) : null;
      else { tag = tag || {}; tag[all[1]] = data; }
      return;
    }
    if (all[0] === "match") { match = setDeep(match, all.slice(1), data, merge); return; } // 같이 하는 놀이
    if (all[0] === "stats") { // 게시판 기록
      if (all.length === 1) { if (!merge) stats = {}; for (const [k, v] of Object.entries(data || {})) if (v) stats[k] = v; else delete stats[k]; }
      else if (all.length === 2) { if (data) stats[all[1]] = merge && stats[all[1]] ? { ...stats[all[1]], ...data } : data; else delete stats[all[1]]; }
      else { const o = stats[all[1]] || (stats[all[1]] = {}); o[all[2]] = data; }
      return;
    }
    if (all[0] === "letters" || all[0] === "cards") { // 편지함, 트리 쪽지
      const box = all[0] === "letters" ? letters : cards;
      if (all.length === 1) { if (!merge) for (const k in box) delete box[k]; for (const [k, v] of Object.entries(data || {})) if (v) box[k] = v; else delete box[k]; }
      else if (all.length === 2) { if (data) box[all[1]] = merge && box[all[1]] ? { ...box[all[1]], ...data } : data; else delete box[all[1]]; }
      return;
    }
    if (all[0] === "players") applyPlayers(all.slice(1), data, merge, false);
  }
  function setDeep(o, path, data, merge) { // 경로 하나를 바꾼 새 객체 (patch 는 바로 아래 칸들만 바꾼다)
    if (!path.length) {
      if (!merge) return data == null ? null : data;
      let r = o && typeof o === "object" ? { ...o } : {};
      for (const [k, v] of Object.entries(data || {})) r = setDeep(r, k.split("/").filter(Boolean), v, false) || {};
      return r;
    }
    const r = o && typeof o === "object" ? { ...o } : {}, v = setDeep(r[path[0]], path.slice(1), data, merge);
    if (v == null) delete r[path[0]]; else r[path[0]] = v;
    return Object.keys(r).length ? r : null;
  }
  const svify = v => v === true ? { ".sv": "timestamp" } : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, svify(x)])) : v; // true 는 서버 시각으로
  function applyPlayers(parts, data, merge, first) {
    const now = Date.now();
    if (!parts.length) { // 모든 사람. 처음 들어왔을 때는 오래전에 나간 사람이 곧 사라지도록 조금 오래된 것으로 친다
      if (!merge) for (const k in players) delete players[k];
      for (const [k, v] of Object.entries(data || {})) if (k !== pid) { if (v) players[k] = { d: v, seen: first ? now - 6000 : now }; else delete players[k]; }
      return;
    }
    const id = parts[0]; if (id === pid) return;
    if (parts.length === 1) { if (!data) delete players[id]; else players[id] = { d: merge && players[id] ? { ...players[id].d, ...data } : data, seen: now }; return; }
    const p = players[id] || (players[id] = { d: {}, seen: now }); p.d[parts[1]] = data; p.seen = now;
  }
  async function push(force) {
    if (!room || sending) return; const s = getState(); if (!s) return;
    const j = JSON.stringify(s), now = Date.now(); if (!force && j === last && now - lastT < 2000) return; // 그대로면 2초마다 "나 여기 있어요"만
    last = j; lastT = now; sending = true;
    try {
      const t0 = Date.now(), r = await track(fetch(url("players/" + pid), { method: "PUT", body: JSON.stringify({ ...s, t: { ".sv": "timestamp" } }) })); status = r.ok ? "on" : "error";
      if (r.ok) { const back = await r.json(), t1 = Date.now(); if (back && typeof back.t === "number" && t1 - t0 < 3000) offset = back.t - (t0 + t1) / 2; } // 서버 시계와 내 시계 차이
    }
    catch (e) { status = "error"; } finally { sending = false; }
  }
  function stop() {
    if (es) es.close(); es = null; clearInterval(timer); timer = null;
    if (room && base) {
      const urls = [url("players/" + pid), url("stats/" + pid), ...(match && match.h === pid ? [url("match")] : [])], del = () => urls.forEach(u => { try { fetch(u, { method: "DELETE", keepalive: true }).catch(() => { }); } catch (e) { } });
      del(); if (pending.size) Promise.allSettled([...pending]).then(del); // 나가는 순간 보내던 것이 늦게 도착해도 지운다
    }
    room = ""; status = "off"; tag = null; letters = {}; stats = {}; match = null; cards = {}; for (const k in players) delete players[k];
  }
  function start(b, r, id, fn) {
    stop(); base = b.replace(/\/+$/, ""); room = r; pid = id; getState = fn; status = "connecting"; last = "";
    es = new EventSource(`${base}/rooms/${room}.json`);
    es.addEventListener("put", e => { try { const m = JSON.parse(e.data); apply(m.path, m.data, false); } catch (x) { } });
    es.addEventListener("patch", e => { try { const m = JSON.parse(e.data); apply(m.path, m.data, true); } catch (x) { } });
    es.addEventListener("cancel", () => { status = "error"; });
    es.onopen = () => { if (status !== "error") status = "on"; };
    es.onerror = () => { status = "error"; }; // EventSource 는 저절로 다시 연결해요
    timer = setInterval(push, 200); push(true);
  }
  addEventListener("pagehide", () => { if (room) try { fetch(url("players/" + pid), { method: "DELETE", keepalive: true }).catch(() => { }); fetch(url("stats/" + pid), { method: "DELETE", keepalive: true }).catch(() => { }); } catch (e) { } });
  addEventListener("pageshow", e => { if (e.persisted && room) push(true); });
  return {
    get ready() { return !!ONLINE_URL; }, get room() { return room; }, get status() { return status; },
    start, stop, push,
    get tag() { return tag; },
    now() { return Date.now() + offset; }, // 모두 같은 서버 시계
    // 술래잡기 판 바꾸기. 시각에 true 를 넣으면 서버 시각으로 채워진다
    async setTag(v) {
      if (!room) return false; const body = v && Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === true ? { ".sv": "timestamp" } : x]));
      try { const r = await fetch(`${base}/rooms/${room}/tag.json`, { method: body ? "PUT" : "DELETE", body: body ? JSON.stringify(body) : undefined }); if (r.ok) { tag = body ? await r.json() : null; } return r.ok; } catch (e) { return false; }
    },
    get match() { return match; },
    async setMatch(v) { // 놀이를 새로 열거나(객체) 없애기(null)
      if (!room) return false;
      try { const r = await track(fetch(url("match"), { method: v ? "PUT" : "DELETE", body: v ? JSON.stringify(svify(v)) : undefined })); if (r.ok) match = v ? await r.json() : null; return r.ok; } catch (e) { return false; }
    },
    async patchMatch(v) {
      if (!room) return false;
      try { const r = await track(fetch(url("match"), { method: "PATCH", body: JSON.stringify(svify(v)) })); if (r.ok) match = setDeep(match, [], await r.json(), true); return r.ok; } catch (e) { return false; }
    },
    async putMatch(path, v) { // match 아래 한 칸 (예: "r/내 id")
      if (!room) return false;
      try { const r = await track(fetch(url("match/" + path), { method: v == null ? "DELETE" : "PUT", body: v == null ? undefined : JSON.stringify(svify(v)) })); if (r.ok) match = setDeep(match, path.split("/"), v == null ? null : await r.json(), false); return r.ok; } catch (e) { return false; }
    },
    get stats() { return stats; },
    async setStats(v) { if (!room) return false; try { const r = await track(fetch(url("stats/" + pid), { method: "PUT", body: JSON.stringify({ ...v, t: { ".sv": "timestamp" } }) })); if (r.ok) stats[pid] = v; return r.ok; } catch (e) { return false; } },
    // 편지함: 오래된 편지부터
    get letters() { return Object.entries(letters).filter(([, v]) => v && typeof v.c === "string").map(([id, v]) => ({ id, ...v })).sort((a, b) => (a.t || 0) - (b.t || 0)); },
    async sendLetter(v) {
      if (!room) return false;
      try { const r = await fetch(url("letters"), { method: "POST", body: JSON.stringify({ ...v, p: pid, t: { ".sv": "timestamp" } }) }); if (r.ok) { const k = (await r.json()).name; if (k) letters[k] = { ...v, p: pid, t: Date.now() + offset }; } return r.ok; } catch (e) { return false; }
    },
    async delLetter(id) { if (!room) return false; try { const r = await fetch(url("letters/" + id), { method: "DELETE" }); if (r.ok) delete letters[id]; return r.ok; } catch (e) { return false; } },
    // 트리 쪽지 (크리스마스 카드): 오래된 것부터
    get cards() { return Object.entries(cards).filter(([, v]) => v && typeof v.c === "string").map(([id, v]) => ({ id, ...v })).sort((a, b) => (a.t || 0) - (b.t || 0)); },
    async sendCard(v) {
      if (!room) return false;
      try { const r = await track(fetch(url("cards"), { method: "POST", body: JSON.stringify({ ...v, p: pid, t: { ".sv": "timestamp" } }) })); if (r.ok) { const k = (await r.json()).name; if (k) cards[k] = { ...v, p: pid, t: Date.now() + offset }; } return r.ok; } catch (e) { return false; }
    },
    async delCard(id) { if (!room) return false; try { const r = await fetch(url("cards/" + id), { method: "DELETE" }); if (r.ok) delete cards[id]; return r.ok; } catch (e) { return false; } },
    // 7초 넘게 소식이 없는 사람은 나간 것으로 본다
    list() { const now = Date.now(); return Object.entries(players).filter(([, p]) => now - p.seen < 7000 && p.d && typeof p.d.x === "number").map(([id, p]) => ({ id, ...p.d, _seen: p.seen })); },
  };
})();

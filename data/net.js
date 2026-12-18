"use strict";
// ───────────────────────────────────────────────
//  같이 놀기 (여러 명이 한 마을에서)
//  Firebase Realtime Database 의 주소 하나만 있으면 돼요. SDK 없이 REST(fetch)와 스트리밍(EventSource)으로 주고받아요.
//  ONLINE_URL 에 데이터베이스 주소를 넣어 주세요. 예: "https://quizvillage-xxxx-default-rtdb.asia-southeast1.firebasedatabase.app"
//  데이터 모양: /rooms/{방 코드}/players/{기기마다 다른 id} = { n 이름, m 장소, x, y, d 방향, w 걷는 중, lk 모습, pt 펫, j 점프 횟수, e 이모티콘, t 시각 }
// ───────────────────────────────────────────────
const ONLINE_URL = "https://quizvillage-cde7e-default-rtdb.asia-southeast1.firebasedatabase.app";

const Net = (() => {
  let base = "", room = "", pid = "", es = null, timer = null, getState = null, last = "", lastT = 0, status = "off", sending = false;
  const players = {}; // id → { d: 받은 데이터, seen: 마지막으로 소식이 온 시각 }
  const url = p => `${base}/rooms/${room}/${p}.json`;
  function apply(path, data, merge) {
    const parts = path.split("/").filter(Boolean), now = Date.now();
    if (!parts.length) { // 방 전체: 처음 들어왔을 때. 오래전에 나간 사람은 곧 사라지도록 조금 오래된 것으로 친다
      if (!merge) for (const k in players) delete players[k];
      for (const [k, v] of Object.entries(data || {})) if (k !== pid) { if (v) players[k] = { d: v, seen: merge ? now : now - 6000 }; else delete players[k]; }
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
    try { const r = await fetch(url("players/" + pid), { method: "PUT", body: JSON.stringify({ ...s, t: { ".sv": "timestamp" } }) }); status = r.ok ? "on" : "error"; }
    catch (e) { status = "error"; } finally { sending = false; }
  }
  function stop() {
    if (es) es.close(); es = null; clearInterval(timer); timer = null;
    if (room && base) try { fetch(url("players/" + pid), { method: "DELETE", keepalive: true }); } catch (e) { }
    room = ""; status = "off"; for (const k in players) delete players[k];
  }
  function start(b, r, id, fn) {
    stop(); base = b.replace(/\/+$/, ""); room = r; pid = id; getState = fn; status = "connecting"; last = "";
    es = new EventSource(url("players"));
    es.addEventListener("put", e => { try { const m = JSON.parse(e.data); apply(m.path, m.data, false); } catch (x) { } });
    es.addEventListener("patch", e => { try { const m = JSON.parse(e.data); apply(m.path, m.data, true); } catch (x) { } });
    es.addEventListener("cancel", () => { status = "error"; });
    es.onopen = () => { if (status !== "error") status = "on"; };
    es.onerror = () => { status = "error"; }; // EventSource 는 저절로 다시 연결해요
    timer = setInterval(push, 200); push(true);
  }
  addEventListener("pagehide", () => { if (room) try { fetch(url("players/" + pid), { method: "DELETE", keepalive: true }); } catch (e) { } });
  addEventListener("pageshow", e => { if (e.persisted && room) push(true); });
  return {
    get ready() { return !!ONLINE_URL; }, get room() { return room; }, get status() { return status; },
    start, stop, push,
    // 7초 넘게 소식이 없는 사람은 나간 것으로 본다
    list() { const now = Date.now(); return Object.entries(players).filter(([, p]) => now - p.seen < 7000 && p.d && typeof p.d.x === "number").map(([id, p]) => ({ id, ...p.d })); },
  };
})();

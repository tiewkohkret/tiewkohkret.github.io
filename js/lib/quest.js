// โหมดภารกิจ: เดินตามเส้นทางเที่ยวทีละจุด (จุดที่ 1 → 2 → 3 …) เก็บความคืบหน้าไว้ในเครื่องนี้เท่านั้น
import { store } from '../data/store.js';
import { drawEvents, EVENTS } from './incidents.js';

const KEY = 'kohkret.quest';
const MINE_KEY = 'kohkret.myRoute';
const DONE_KEY = 'kohkret.questDone';
const SEEN_KEY = 'kohkret.eventsSeen';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } };

// เส้นทางที่ผู้ใช้จัดเอง เก็บในเครื่องนี้เส้นทางเดียว เล่นภารกิจได้เหมือนเส้นทางที่จัดไว้
export const MINE = 'mine';
const MINE_NAME = { th: 'เส้นทางที่จัดเอง', en: 'My own route', zh: '自定路线' };
export function myRoute() {
  const r = read(MINE_KEY, null);
  if (!r || !Array.isArray(r.stops)) return null;
  const stops = r.stops.filter((id) => store.place(id));
  return stops.length ? { id: MINE, name: MINE_NAME, mode: r.mode === 'bike' ? 'bike' : 'walk', stops, stats: r.stats, at: r.at } : null;
}
export function saveMyRoute({ stops, mode, stats }) { write(MINE_KEY, { stops, mode, stats, at: Date.now() }); }
/** เส้นทางตามรหัส: ที่จัดไว้ในเว็บ หรือที่ผู้ใช้จัดเอง */
export const routeOf = (id) => (id === MINE ? myRoute() : store.route(id));

/** ภารกิจที่กำลังเล่นอยู่ { routeId, i, done:[placeId], startedAt } หรือ null */
export function getQuest(routeId) {
  const q = read(KEY, null);
  if (!q || !routeOf(q.routeId)) return null;
  // ภารกิจที่ค้างจากเวอร์ชันเก่า หรือเส้นทางที่จำนวนจุดเปลี่ยนไป
  const n = questStops(q).length;
  if (!Array.isArray(q.ev) || q.ev.length < n || q.ev.some((id) => !EVENTS[id])) { q.ev = dealEvents(q.routeId); write(KEY, q); }
  return routeId && q.routeId !== routeId ? null : q;
}
export function questStops(q) {
  const r = q && routeOf(q.routeId);
  return r ? r.stops.map((id) => store.place(id)).filter(Boolean) : [];
}
/** สุ่มเหตุการณ์ชุดใหม่ และจำไว้ว่าเคยเจออะไรแล้ว รอบถัดไปจะได้เจอเรื่องอื่นก่อน */
function dealEvents(routeId) {
  let seen = read(SEEN_KEY, []);
  const stops = questStops({ routeId }), total = Object.keys(EVENTS).length;
  const ev = drawEvents(stops, seen);
  seen = [...new Set([...seen, ...ev])];
  write(SEEN_KEY, seen.length >= total ? [...new Set(ev)] : seen);
  return ev;
}
export function startQuest(routeId) {
  const q = { routeId, i: 0, ev: dealEvents(routeId), got: {}, done: [], helped: [], intro: false, startedAt: Date.now() };
  write(KEY, q); return q;
}
/** ทำจุดปัจจุบันเสร็จ (ถึงแล้ว หรือข้าม) → คืนภารกิจที่อัปเดตแล้ว พร้อม finished=true ถ้าครบทุกจุด */
export function completeStop(q, { skipped = false } = {}) {
  const stops = questStops(q);
  const cur = stops[q.i];
  if (cur && !skipped && !q.done.includes(cur.id)) q.done.push(cur.id);
  q.i += 1;
  if (q.i >= stops.length) {
    const all = read(DONE_KEY, {});
    const prev = all[q.routeId];
    all[q.routeId] = { at: Date.now(), visited: q.done.length, total: stops.length, helped: (q.helped || []).length, best: Math.max(prev?.best || 0, (q.helped || []).length), minutes: Math.round((Date.now() - q.startedAt) / 60000) };
    write(DONE_KEY, all);
    localStorage.removeItem(KEY);
    return { ...q, finished: true, total: stops.length };
  }
  write(KEY, q); return q;
}
export function saveQuest(q) { write(KEY, q); }
export const allDone = () => read(DONE_KEY, {});
export function endQuest() { try { localStorage.removeItem(KEY); } catch { /* */ } }
export function questDone(routeId) {
  const d = read(DONE_KEY, {})[routeId] || null;
  // จัดเส้นทางใหม่แล้ว ผลของเส้นทางเดิมไม่นับ (แต่ชุดที่ได้ยังอยู่)
  return d && routeId === MINE && d.at < (myRoute()?.at || 0) ? null : d;
}

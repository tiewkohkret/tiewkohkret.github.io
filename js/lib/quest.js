// โหมดภารกิจ: เดินตามเส้นทางเที่ยวทีละจุด (จุดที่ 1 → 2 → 3 …) เก็บความคืบหน้าไว้ในเครื่องนี้เท่านั้น
import { store } from '../data/store.js';

const KEY = 'kohkret.quest';
const DONE_KEY = 'kohkret.questDone';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } };

/** ภารกิจที่กำลังเล่นอยู่ { routeId, i, done:[placeId], startedAt } หรือ null */
export function getQuest(routeId) {
  const q = read(KEY, null);
  if (!q || !store.route(q.routeId)) return null;
  return routeId && q.routeId !== routeId ? null : q;
}
export function questStops(q) {
  const r = q && store.route(q.routeId);
  return r ? r.stops.map((id) => store.place(id)).filter(Boolean) : [];
}
export function startQuest(routeId) {
  const q = { routeId, i: 0, done: [], helped: [], bag: [], intro: false, startedAt: Date.now() };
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
export const questDone = (routeId) => read(DONE_KEY, {})[routeId] || null;

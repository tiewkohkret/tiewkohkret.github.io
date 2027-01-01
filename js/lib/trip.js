// ภารกิจเดินทางมาเกาะเกร็ด: เริ่มจากบ้าน ถึงเกาะแล้วได้อนิเมชันซ้อนฮาร์เลย์
// เก็บเฉพาะระยะห่างตอนเริ่ม ไม่เก็บตำแหน่งบ้าน และไม่ส่งข้อมูลออกจากเครื่อง
import { store } from '../data/store.js';
import { distance, islandSide } from './geo.js';
import { tracker } from './tracker.js';

const KEY = 'kohkret.trip', MAX_ACC_M = 100;
const ISLAND_PIER = 'p-pier-poramai';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* */ } };

/** null = ยังไม่เริ่ม, { at, from } = กำลังเดินทาง, มี done = ถึงแล้ว */
export const getTrip = () => read();
export const tripDone = () => !!read()?.done;
export const tripGoing = () => { const x = read(); return !!x && !x.done; };
export function startTrip() { write({ at: Date.now(), from: null }); }

/** ระยะเส้นตรงถึงท่าเรือบนเกาะ (เมตร) */
export function leftToGo(loc) {
  const d = distance(loc, store.place(ISLAND_PIER) || { lat: 13.9128, lng: 100.4905 }), x = read();
  if (x && !x.done && (x.from == null || d > x.from)) write({ ...x, from: Math.round(d) });
  return d;
}
export const onIsland = (loc) => (loc.acc || 0) <= MAX_ACC_M && islandSide(loc) !== 'main' && leftToGo(loc) < 6000;

export function finishTrip() {
  if (!tripGoing()) return false;
  write({ ...read(), done: Date.now() });
  window.dispatchEvent(new Event('trip:done'));
  return true;
}
/** ตรวจทุกครั้งที่ได้ตำแหน่งใหม่ ไม่ว่าผู้ใช้เปิดหน้าไหนอยู่ */
export function watchTrip() {
  tracker.subscribe(() => { if (tracker.active && tracker.loc && !tracker.stale && tripGoing() && onIsland(tracker.loc)) finishTrip(); });
}

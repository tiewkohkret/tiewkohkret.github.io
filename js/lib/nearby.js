// แจ้งเตือนเมื่อเข้าใกล้สถานที่ (ทำงานเฉพาะตอนเปิด "ติดตามตำแหน่ง" และเปิดการแจ้งเตือนไว้)
import { t, tl, fmtDistance } from '../i18n/index.js';
import { store, userPrefs } from '../data/store.js';
import { getCategory } from '../data/categories.js';
import { distance, islandSide } from './geo.js';
import { esc } from './dom.js';
import { icon } from './icons.js';
import { tracker } from './tracker.js';

// ระยะที่ถือว่า "ใกล้ถึง" (เมตร) — ร้านค้าตั้งติดกันจึงใช้ระยะสั้นกว่า
const RADIUS = { attraction: 80, temple: 80, viewpoint: 70, checkin: 60, pier: 80, village: 100, stay: 60, workshop: 50, bike: 50, restaurant: 40, cafe: 40, shop: 40, pottery: 40 };
const REPEAT_MS = 45 * 60e3; // ไม่เตือนที่เดิมซ้ำภายใน 45 นาที
const GAP_MS = 20e3;         // เว้นระยะระหว่างการเตือนแต่ละครั้ง
const MAX_ACC = 80;          // ตำแหน่งคลาดเคลื่อนเกินนี้ ไม่เตือน (กันเตือนผิด)

const seen = new Map();
const sideCache = new Map();
const placeSide = (p) => { const k = p.id + ':' + p.lat + ',' + p.lng; if (!sideCache.has(k)) sideCache.set(k, islandSide(p)); return sideCache.get(k); };
let lastAlert = 0;
let pop = null;

export const nearAlertsOn = () => userPrefs.get().nearAlerts !== false;
export function setNearAlerts(on) { userPrefs.set({ nearAlerts: on }); }

function showPop(p, d) {
  pop?.remove();
  const cat = getCategory(p.category);
  pop = document.createElement('div');
  pop.className = 'near-pop';
  pop.setAttribute('role', 'status');
  pop.innerHTML = `<span class="near-pop__ic" style="--c:${cat?.color || '#B5532A'}">${icon(cat?.icon || 'map-pin', 20)}</span>
    <a class="near-pop__txt" href="#/place/${esc(p.id)}"><small>${esc(t('track.near'))}</small><b>${esc(tl(p.name))}</b>
      <span>${esc(t('track.away', { d: fmtDistance(d) }))} · ${esc(t('track.tapToSee'))}</span></a>
    <button type="button" class="btn btn--ghost btn--icon" aria-label="${esc(t('c.close'))}">${icon('x', 18)}</button>`;
  pop.querySelector('button').addEventListener('click', () => pop?.remove());
  pop.querySelector('a').addEventListener('click', () => pop?.remove());
  document.body.appendChild(pop);
  const me = pop;
  setTimeout(() => { if (pop === me) { me.classList.add('out'); setTimeout(() => me.remove(), 300); } }, 12000);
  try { navigator.vibrate?.([60, 40, 60]); } catch { /* ignore */ }
}

function check(s) {
  if (!s.active || !s.loc || !nearAlertsOn()) return;
  if ((s.loc.acc || 999) > MAX_ACC) return;
  const now = Date.now();
  if (now - lastAlert < GAP_MS) return;
  if (/^#\/nav\//.test(location.hash)) return; // ระหว่างนำทาง ไม่เด้งเตือนสถานที่ใกล้ ๆ
  const here = location.hash.match(/^#\/place\/([^?#/]+)/)?.[1];
  let best = null;
  // อยู่คนละฝั่งแม่น้ำ → ไม่เตือน (เช่น ยืนฝั่งปากเกร็ด จะไม่เด้งร้านบนเกาะ แม้ระยะตรงจะใกล้)
  const side = islandSide(s.loc);
  for (const p of store.places()) {
    if (side !== 'edge') { const ps = placeSide(p); if (ps !== 'edge' && ps !== side) continue; }
    const r = RADIUS[p.category];
    if (!r || p.id === here || !Number.isFinite(p.lat)) continue;
    if (now - (seen.get(p.id) || 0) < REPEAT_MS) continue;
    const d = distance(s.loc, p);
    if (d <= r && (!best || d < best.d)) best = { p, d };
  }
  if (!best) return;
  seen.set(best.p.id, now); lastAlert = now;
  showPop(best.p, best.d);
}

export function initNearbyAlerts() { tracker.subscribe(check); }

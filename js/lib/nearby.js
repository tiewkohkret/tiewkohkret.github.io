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

// ── มาถึงฝั่งปากเกร็ดแล้ว → บอกว่าขึ้นเรือข้ามไปเกาะได้ที่ท่าไหน ──
const FERRY_KEY = 'kohkret.ferryHint';
const FERRY_NEAR_M = 1500;       // อยู่ฝั่งตรงข้ามเกาะในระยะนี้ = มาถึงย่านปากเกร็ดแล้ว
const FERRY_REPEAT_MS = 3 * 3600e3;
const MAIN_PIER = 'p-pier-sanam';
const weekendBkk = () => { const d = new Date(Date.now() + 7 * 3600e3).getUTCDay(); return d === 0 || d === 6; };
function ferryHint(s) {
  if (s.loc.acc > 150 || /^#\/nav\//.test(location.hash)) return false;
  if (islandSide(s.loc, 15) !== 'main') return false;
  let last = 0; try { last = +localStorage.getItem(FERRY_KEY) || 0; } catch { /* */ }
  if (Date.now() - last < FERRY_REPEAT_MS) return false;
  // ท่าเรือข้ามฟากฝั่งปากเกร็ดที่ใกล้ที่สุด (ไม่นับท่าเรือด่วน)
  let best = null;
  for (const p of store.places()) {
    if (p.category !== 'pier' || !p.ferry?.to || placeSide(p) === 'island') continue;
    if (p.id === 'p-pier-lopchai' && !weekendBkk()) continue; // ท่าลพชัยเปิดเฉพาะเสาร์–อาทิตย์/วันหยุด
    const d = distance(s.loc, p);
    const score = d - (p.id === MAIN_PIER ? 300 : 0); // ท่าหลัก เรือถี่ที่สุด เปิดทุกวัน → ให้น้ำหนักก่อน
    if (d < FERRY_NEAR_M && (!best || score < best.score)) best = { p, d, score };
  }
  if (!best) return false;
  try { localStorage.setItem(FERRY_KEY, String(Date.now())); } catch { /* */ }
  const to = store.place(best.p.ferry.to);
  pop?.remove();
  pop = document.createElement('div');
  pop.className = 'near-pop near-pop--ferry';
  pop.setAttribute('role', 'status');
  pop.innerHTML = `<span class="near-pop__ic" style="--c:#2C6E99">${icon('ship', 22)}</span>
    <div class="near-pop__txt"><small>${esc(t('ferryHint.title'))}</small>
      <b>${esc(t('ferryHint.board', { p: tl(best.p.name) }))}</b>
      <span>${esc(t('track.away', { d: fmtDistance(best.d) }))}${to ? ' · ' + esc(t('ferryHint.to', { p: tl(to.name) })) : ''}</span>
      ${best.p.hours ? `<span>${icon('clock', 13)} ${esc(tl(best.p.hours))}</span>` : ''}
      <span class="near-pop__btns"><a class="btn btn--sm btn--primary" href="#/nav/${esc(best.p.id)}">${icon('navigation', 16)}${esc(t('ferryHint.go'))}</a>
      <a class="btn btn--sm btn--outline" href="#/place/${esc(best.p.id)}">${esc(t('c.details'))}</a></span></div>
    <button type="button" class="btn btn--ghost btn--icon" aria-label="${esc(t('c.close'))}">${icon('x', 18)}</button>`;
  pop.querySelector('button').addEventListener('click', () => pop?.remove());
  pop.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => pop?.remove()));
  document.body.appendChild(pop);
  try { navigator.vibrate?.([60, 40, 60]); } catch { /* */ }
  lastAlert = Date.now();
  return true;
}

function check(s) {
  if (!s.active || !s.loc || !nearAlertsOn()) return;
  if (ferryHint(s)) return;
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

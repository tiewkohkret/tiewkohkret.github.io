// ระบบแนะนำเส้นทาง — ช่วยกระจายนักท่องเที่ยว
// แนวคิด: เริ่มจากท่าเรือ แล้วเลือกจุดถัดไปทีละจุดแบบ greedy โดยให้คะแนน
//   + ตรงกับความสนใจ   + สถานที่ที่ยังไม่ค่อยมีคนรู้จัก (hiddenGem / popularity ต่ำ)
//   − ระยะทางจากจุดก่อนหน้า   − ใกล้จุดน้ำท่วม (ระดับ 3–4 หรือสัญจรไม่ได้ → ตัดทิ้ง)
// จนกว่าเวลารวม (เดินทาง + แวะชม) จะเกินเวลาที่ผู้ใช้มี
import { CONFIG } from '../config.js';
import { distance } from './geo.js';
import { floodsNear } from './reports.js';

export const INTEREST_CATS = {
  pottery: ['pottery', 'workshop'],
  food: ['restaurant', 'cafe'],
  culture: ['temple', 'attraction'],
  photo: ['checkin', 'viewpoint'],
  community: ['shop', 'attraction', 'workshop'],
};
const VISITABLE = ['attraction', 'temple', 'restaurant', 'cafe', 'shop', 'pottery', 'workshop', 'checkin', 'viewpoint'];

function floodPenalty(p) {
  const near = floodsNear(p);
  if (!near.length) return { block: false, penalty: 0 };
  const severe = near.some((f) => ['orange', 'red'].includes(f.level) || ['closed', 'bike_no'].includes(f.passability));
  return { block: severe, penalty: severe ? 99 : 2 };
}

export function planRoute(places, { minutes, interests = [], mode = 'walk', avoidFlood = true, startId = 'p-pier-poramai' }) {
  const speed = (CONFIG.speedKmh[mode] * 1000) / 60; // m/min
  const travel = (a, b) => (distance(a, b) * CONFIG.pathFactor) / speed;
  const start = places.find((p) => p.id === startId) || places.find((p) => p.category === 'pier');
  const wanted = new Set(interests.flatMap((i) => INTEREST_CATS[i] || []));
  let avoided = 0;

  const pool = places.filter((p) => VISITABLE.includes(p.category) && p.id !== start?.id).filter((p) => {
    if (!avoidFlood) return true;
    const fp = floodPenalty(p);
    if (fp.block) { avoided++; return false; }
    return true;
  });

  const route = [];
  let cur = start, used = 0;
  while (pool.length) {
    let best = null;
    for (const p of pool) {
      const tr = travel(cur, p);
      const visit = mode === 'bike' ? Math.min(p.visitMinutes || 20, 20) : (p.visitMinutes || 20);
      const cost = tr + visit;
      if (used + cost > minutes) continue;
      const reasons = [];
      let score = 0;
      if (wanted.size === 0 || wanted.has(p.category)) { score += wanted.size ? 4 : 1; if (wanted.size) reasons.push('interest'); }
      if (p.hiddenGem) { score += 3; reasons.push('gem'); }
      score += (3 - (p.popularity || 2));
      if (avoidFlood) score -= floodPenalty(p).penalty;
      score -= tr / 6;
      if (tr < 5) reasons.push('near');
      if (!best || score > best.score) best = { p, score, tr, visit, reasons };
    }
    if (!best || best.score < -2) break;
    route.push({ place: best.p, travel: best.tr, visit: best.visit, reasons: best.reasons });
    used += best.tr + best.visit;
    cur = best.p;
    pool.splice(pool.indexOf(best.p), 1);
  }
  const meters = route.reduce((s, r, i) => s + distance(i ? route[i - 1].place : start, r.place) * CONFIG.pathFactor, 0);
  return { start, stops: route, minutes: Math.round(used), meters, avoided };
}

/** สถานที่ที่นำมาจัดเส้นทางเองได้ */
export const canVisit = (p) => VISITABLE.includes(p.category);

/** เวลาและระยะของเส้นทางที่ผู้ใช้จัดเอง (คิดแบบเดียวกับ planRoute) */
export function planStats(start, stops, mode) {
  const speed = (CONFIG.speedKmh[mode] * 1000) / 60;
  let meters = 0, minutes = 0;
  stops.forEach((p, i) => {
    const from = i ? stops[i - 1] : start, m = from ? distance(from, p) * CONFIG.pathFactor : 0, v = p.visitMinutes || 20;
    meters += m; minutes += m / speed + (mode === 'bike' ? Math.min(v, 20) : v);
  });
  return { meters, minutes: Math.round(minutes) };
}

/** ประมาณเวลาและระยะของเส้นทางที่ผู้ดูแลกำหนดไว้ */
export function routeStats(stops, mode = 'walk') {
  const speed = (CONFIG.speedKmh[mode] * 1000) / 60;
  let m = 0;
  for (let i = 1; i < stops.length; i++) m += distance(stops[i - 1], stops[i]) * CONFIG.pathFactor;
  const visit = stops.reduce((s, p) => s + (p.visitMinutes || 0), 0);
  return { meters: m, minutes: Math.round(m / speed + visit) };
}

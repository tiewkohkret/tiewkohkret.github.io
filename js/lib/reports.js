// กติกาความสดใหม่ของรายงาน — ใช้ร่วมกันทุกหน้า (แผนที่ / หน้าแรก / ผู้ดูแล / ระบบแนะนำเส้นทาง)
import { CONFIG } from '../config.js';
import { store, userPrefs } from '../data/store.js';
import { distance } from './geo.js';

/** 'fresh' | 'stale' | 'expired' โดยดูจากเวลาที่พบ (observedAt) */
export function freshness(kind, r) {
  const rule = CONFIG.reportFreshness[kind];
  const h = (Date.now() - new Date(r.observedAt || r.createdAt).getTime()) / 3600e3;
  if (h >= rule.expireAfterHours) return 'expired';
  if (h >= rule.staleAfterHours) return 'stale';
  return 'fresh';
}

const demoOk = (r) => !r.demo || userPrefs.get().showDemo;

/** รายงานน้ำท่วมที่ควรแสดงเป็น "สถานการณ์" (ไม่หมดอายุ ไม่ถูกปฏิเสธ ไม่ใช่น้ำลดแล้ว) */
export function activeFloods() {
  return store.floodReports().filter((r) => demoOk(r) && !['rejected', 'resolved'].includes(r.verify)
    && r.level !== 'green' && freshness('flood', r) !== 'expired');
}
export function visibleFloods({ includeExpired = false } = {}) {
  return store.floodReports().filter((r) => demoOk(r) && r.verify !== 'rejected'
    && (includeExpired || freshness('flood', r) !== 'expired'));
}
export function openWaste({ includeResolved = false } = {}) {
  return store.wasteReports().filter((r) => demoOk(r)
    && (includeResolved || (r.status !== 'resolved' && freshness('waste', r) !== 'expired')));
}

/** รายงานน้ำท่วมที่อยู่ใกล้จุดนี้ (ภายในรัศมีผลกระทบ) */
export function floodsNear(pt, radius = CONFIG.floodImpactRadius) {
  return activeFloods().filter((f) => distance(pt, f) <= radius);
}

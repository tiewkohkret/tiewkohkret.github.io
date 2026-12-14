// คำนวณระยะทาง (เมตร) แบบเส้นตรงบนผิวโลก
export function distance(a, b) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function nearest(origin, list, n = 5, exclude) {
  return list.filter((p) => p !== exclude && p.id !== exclude?.id)
    .map((p) => ({ item: p, d: distance(origin, p) }))
    .sort((x, y) => x.d - y.d).slice(0, n);
}

/** ลิงก์นำทางภายนอก (ผู้ใช้เลือกแอปเองได้) */
export function directionsUrl(p) {
  return `https://www.openstreetmap.org/directions?route=%3B${p.lat}%2C${p.lng}#map=17/${p.lat}/${p.lng}`;
}
export function geoUri(p, label) {
  return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
}

// ── อยู่บนเกาะหรือฝั่งปากเกร็ด (ใช้เส้นขอบเกาะจากแผนที่ฝังในเว็บ ข้อมูล OSM) ──
import { BASEMAP, BASEMAP_ORIGIN } from '../data/basemap.js';
let ring = null;
function islandRing() {
  if (!ring) {
    const [la0, ln0] = BASEMAP_ORIGIN, a = BASEMAP.island[0][0];
    ring = []; for (let i = 0; i < a.length; i += 2) ring.push([la0 + a[i] / 1e5, ln0 + a[i + 1] / 1e5]);
  }
  return ring;
}
/** 'island' = บนเกาะ, 'main' = ฝั่งตรงข้าม, 'edge' = ริมตลิ่ง/ท่าเรือ (ไม่แน่ใจ ให้ถือว่าได้ทั้งสองฝั่ง) */
export function islandSide(p, edgeM = 25) {
  const r = islandRing();
  let inside = false, best = Infinity;
  const kx = Math.cos(p.lat * Math.PI / 180) * 111320, ky = 110540;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [yi, xi] = r[i], [yj, xj] = r[j];
    if ((yi > p.lat) !== (yj > p.lat) && p.lng < (xj - xi) * (p.lat - yi) / (yj - yi) + xi) inside = !inside;
    const ax = (xi - p.lng) * kx, ay = (yi - p.lat) * ky, bx = (xj - p.lng) * kx, by = (yj - p.lat) * ky;
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best < edgeM ? 'edge' : inside ? 'island' : 'main';
}

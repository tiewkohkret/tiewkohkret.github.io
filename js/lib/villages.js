// จัดกลุ่มสถานที่บนเกาะตาม "หมู่บ้านที่อยู่ใกล้ที่สุด"
// (ยังไม่มีข้อมูลขอบเขตหมู่บ้าน จึงใช้จุดกลางหมู่บ้านจาก OSM เป็นตัวอ้างอิง — แสดงหมายเหตุนี้ให้ผู้ใช้เห็นเสมอ)
import { store } from '../data/store.js';
import { distance, islandSide } from './geo.js';

const ORDER = ['temple', 'attraction', 'checkin', 'viewpoint', 'pottery', 'workshop', 'shop', 'restaurant', 'cafe', 'stay', 'bike', 'pier', 'toilet', 'atm', 'office'];
const rank = (c) => { const i = ORDER.indexOf(c); return i < 0 ? 99 : i; };

export const villages = () => store.places().filter((p) => p.category === 'village' && p.villageNo && p.published !== false).sort((a, b) => a.villageNo - b.villageNo);

/** { villageId: [places] } */
export function placesByVillage() {
  const vs = villages(), out = Object.fromEntries(vs.map((v) => [v.id, []]));
  if (!vs.length) return out;
  for (const p of store.places()) {
    if (p.category === 'village' || p.category === 'bin' || p.published === false || !Number.isFinite(p.lat)) continue;
    if (p.mainland || islandSide(p) === 'main') continue;
    let best = vs[0], bd = Infinity;
    for (const v of vs) { const d = distance(p, v); if (d < bd) { bd = d; best = v; } }
    out[best.id].push(p);
  }
  for (const k of Object.keys(out)) out[k].sort((a, b) => rank(a.category) - rank(b.category) || (b.popularity || 2) - (a.popularity || 2));
  return out;
}

// เกม "ภารกิจช่วยน้องโอ่งอ่าง": ชิ้นส่วนที่เก็บได้และชุดที่ผู้เล่นแต่งให้น้อง เก็บในเครื่องนี้เท่านั้น
import { tl } from '../i18n/index.js';
import { allDone, saveQuest } from './quest.js';
import { PARTS, PART_IDS } from './parts.js';
import { EVENTS } from './incidents.js';

const PARTS_KEY = 'kohkret.parts', WEAR_KEY = 'kohkret.wear';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } };

// ชุดจากระบบเดิม (ได้เมื่อจบเส้นทาง) ให้เป็นชิ้นส่วนที่มีอยู่แล้ว
const OLD = { 'r-first': 'scarf', 'r-pottery': 'pattern', 'r-culture': 'garland', 'r-bike': 'helmet', 'r-quiet': 'hat' };
export function myParts() {
  let p = read(PARTS_KEY, null);
  if (!Array.isArray(p)) { p = [...new Set(Object.keys(allDone()).map((id) => OLD[id] || 'star'))]; write(PARTS_KEY, p); }
  return p.filter((id) => PARTS[id]);
}
/** ชิ้นส่วนที่น้องใส่อยู่ เช่น ['hat', 'scarf'] */
export function wearing() {
  const have = myParts();
  return Object.values(read(WEAR_KEY, {})).filter((id) => have.includes(id));
}
export function setWear(ids) { write(WEAR_KEY, Object.fromEntries(ids.filter((id) => PARTS[id]).map((id) => [PARTS[id].slot, id]))); }
/** ใส่หรือถอด ตำแหน่งเดียวกันใส่ได้ชิ้นเดียว */
export function toggleWear(id) {
  const now = wearing();
  setWear(now.includes(id) ? now.filter((x) => x !== id) : [...now.filter((x) => PARTS[x].slot !== PARTS[id].slot), id]);
}
/** สุ่มชิ้นส่วนที่ยังไม่มีให้หนึ่งชิ้นต่อหนึ่งจุด คืน null ถ้ามีครบแล้ว */
export function grantPart(quest, placeId) {
  quest.got ||= {};
  if (placeId in quest.got) return quest.got[placeId];
  const have = myParts(), left = PART_IDS.filter((id) => !have.includes(id));
  const id = left.length ? left[Math.floor(Math.random() * left.length)] : null;
  if (id) write(PARTS_KEY, [...have, id]);
  quest.got[placeId] = id; saveQuest(quest);
  return id;
}

export const eventOf = (quest, i = quest.i) => ({ id: quest.ev[i], ...EVENTS[quest.ev[i]] });
export const partName = (id) => tl(PARTS[id].name);

/** ดาว 1-3 ตามสัดส่วนจุดที่ช่วยน้องได้ */
export const starsFor = (helped, total) => (total && helped / total >= 0.9 ? 3 : total && helped / total >= 0.5 ? 2 : 1);

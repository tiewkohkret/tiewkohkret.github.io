// ชั้นข้อมูล (Data layer)
// ─────────────────────────────────────────────────────────────
// ข้อมูลทำงานในหน่วยความจำ + แคชใน localStorage (ใช้ได้แม้ออฟไลน์)
// เมื่อเปิดบน claude.ai จะซิงก์กับฐานข้อมูลกลางผ่าน cloud.js (setRemoteHooks / applyRemote)
// โครงสร้างตารางที่แนะนำสำหรับฐานข้อมูลจริง: ดู docs/DATABASE.md
// ─────────────────────────────────────────────────────────────
import { CONFIG } from '../config.js';
import { buildSeed, SEED_VERSION } from './seed.js';

class LocalAdapter {
  constructor(key) { this.key = key; }
  load() {
    try { const raw = localStorage.getItem(this.key); return raw ? JSON.parse(raw) : null; }
    catch { return null; }
  }
  save(db) {
    localStorage.setItem(this.key, JSON.stringify(db)); // อาจ throw QuotaExceededError
  }
  clear() { localStorage.removeItem(this.key); }
}

const adapter = new LocalAdapter(CONFIG.storageKey);
let db = migrate(adapter.load()) || buildSeed();

// อัปเกรดข้อมูลเก่าในเครื่องผู้ใช้เมื่อข้อมูลตั้งต้นเปลี่ยน (เช่น เปลี่ยนเป็นพิกัดจริงจาก OSM)
// เก็บสิ่งที่ผู้ใช้ส่ง/ผู้ดูแลสร้างไว้ แทนที่เฉพาะข้อมูลตั้งต้นเดิม
function migrate(old) {
  if (!old) return null;
  if ((old.version || 1) >= SEED_VERSION) return old;
  const fresh = buildSeed();
  // รหัสที่ระบบสร้างให้ (เช่น p-mj4x9a1bk3qz) = ของที่ผู้ดูแลเพิ่มเอง → เก็บไว้เสมอ
  const isUserMade = (id) => /^[a-zA-Z]-[0-9a-z]{11,13}$/.test(id) && !(id in seedIds);
  const seedIds = Object.fromEntries([...fresh.places, ...fresh.routes, ...fresh.news].map((x) => [x.id, 1]));
  const keepPlaces = (old.places || []).filter((p) => isUserMade(p.id));
  const keepRoutes = (old.routes || []).filter((r) => isUserMade(r.id));
  const merged = {
    ...fresh, ...old, version: SEED_VERSION,
    places: [...fresh.places, ...keepPlaces], routes: [...fresh.routes, ...keepRoutes],
    floodReports: [...fresh.floodReports, ...(old.floodReports || []).filter((r) => !r.demo)],
    wasteReports: [...fresh.wasteReports, ...(old.wasteReports || []).filter((r) => !r.demo)],
    voices: [...fresh.voices, ...(old.voices || []).filter((v) => !v.demo)],
    news: [...fresh.news, ...(old.news || []).filter((n) => isUserMade(n.id))],
  };
  try { adapter.save(merged); } catch { /* ignore */ }
  return merged;
}
const listeners = new Set();
const remoteListeners = new Set();

// ตัวเชื่อมฐานข้อมูลกลาง (ตั้งค่าโดย cloud.js) — ถ้าไม่มีจะทำงานแบบในเครื่องอย่างเดียว
let hooks = null;
export function setRemoteHooks(h) { hooks = h; }
const H = (name, ...args) => { try { hooks?.[name]?.(...args); } catch (e) { console.warn(e); } };

const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const nowIso = () => new Date().toISOString();

function commit(action) {
  if (action) {
    db.audit.unshift({ at: nowIso(), action });
    db.audit = db.audit.slice(0, 200);
  }
  try { adapter.save(db); }
  catch (e) {
    // พื้นที่จัดเก็บเต็ม (มักเกิดจากรูปภาพ) — แจ้งผู้ใช้ผ่านอีเวนต์
    window.dispatchEvent(new CustomEvent('store:quota', { detail: e }));
    throw e;
  }
  listeners.forEach((fn) => fn(db));
}

function findIn(list, id) { return db[list].find((x) => x.id === id); }

export const store = {
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  get db() { return db; },

  // ── สถานที่ ──
  places({ includeHidden = false } = {}) { return db.places.filter((p) => includeHidden || p.published); },
  place(id) { return findIn('places', id); },
  upsertPlace(data) {
    const existing = data.id && findIn('places', data.id);
    const rec = { ...data, updatedAt: nowIso() };
    if (existing) Object.assign(existing, rec);
    else db.places.push({ ...rec, id: data.id || uid('p') });
    const saved = existing || db.places[db.places.length - 1];
    commit(`${existing ? 'แก้ไข' : 'เพิ่ม'}สถานที่: ${rec.name?.th || rec.id}`);
    H('contentSaved', 'places', saved);
    return saved;
  },
  deletePlace(id) {
    const p = findIn('places', id);
    db.places = db.places.filter((x) => x.id !== id);
    const touched = db.routes.filter((r) => r.stops.includes(id));
    db.routes.forEach((r) => { r.stops = r.stops.filter((s) => s !== id); });
    commit(`ลบสถานที่: ${p?.name?.th || id}`);
    H('contentDeleted', 'places', id);
    touched.forEach((r) => H('contentSaved', 'routes', r));
  },

  // ── เส้นทาง ──
  routes({ includeHidden = false } = {}) { return db.routes.filter((r) => includeHidden || r.published); },
  route(id) { return findIn('routes', id); },
  upsertRoute(data) {
    const existing = data.id && findIn('routes', data.id);
    if (existing) Object.assign(existing, data);
    else db.routes.push({ ...data, id: uid('r') });
    commit(`บันทึกเส้นทาง: ${data.name?.th}`);
    H('contentSaved', 'routes', existing || db.routes[db.routes.length - 1]);
  },
  deleteRoute(id) { db.routes = db.routes.filter((r) => r.id !== id); commit(`ลบเส้นทาง ${id}`); H('contentDeleted', 'routes', id); },

  // ── รายงานน้ำท่วม ──
  floodReports() { return db.floodReports; },
  addFlood(data) {
    const rec = { ...data, id: uid('f'), createdAt: nowIso(), verify: 'unverified', adminNote: '' };
    db.floodReports.unshift(rec); commit('รายงานน้ำท่วมใหม่'); H('created', 'floodReports', rec); commit(); return rec;
  },
  updateFlood(id, patch) { Object.assign(findIn('floodReports', id), patch, { updatedAt: nowIso() }); commit(`อัปเดตรายงานน้ำท่วม ${id}`); H('updated', 'floodReports', id, patch); },
  deleteFlood(id) { db.floodReports = db.floodReports.filter((r) => r.id !== id); commit(`ลบรายงานน้ำท่วม ${id}`); H('deleted', 'floodReports', id); },

  // ── รายงานขยะ ──
  wasteReports() { return db.wasteReports; },
  addWaste(data) {
    const rec = { ...data, id: uid('w'), createdAt: nowIso(), status: 'pending', adminNote: '' };
    db.wasteReports.unshift(rec); commit('รายงานขยะใหม่'); H('created', 'wasteReports', rec); commit(); return rec;
  },
  updateWaste(id, patch) { Object.assign(findIn('wasteReports', id), patch, { updatedAt: nowIso() }); commit(`อัปเดตรายงานขยะ ${id}`); H('updated', 'wasteReports', id, patch); },
  deleteWaste(id) { db.wasteReports = db.wasteReports.filter((r) => r.id !== id); commit(`ลบรายงานขยะ ${id}`); H('deleted', 'wasteReports', id); },

  // ── คำขอแก้ไข / เพิ่มสถานที่ ──
  editRequests() { return db.editRequests; },
  addEditRequest(data) {
    const rec = { ...data, id: uid('E'), createdAt: nowIso(), status: 'pending', reason: '' };
    db.editRequests.unshift(rec); commit('คำขอแก้ไขข้อมูลใหม่'); H('created', 'editRequests', rec); commit(); return rec;
  },
  updateEditRequest(id, patch) { Object.assign(findIn('editRequests', id), patch, { updatedAt: nowIso() }); commit(`อัปเดตคำขอแก้ไข ${id}`); H('updated', 'editRequests', id, patch); },
  placeRequests() { return db.placeRequests; },
  addPlaceRequest(data) {
    const rec = { ...data, id: uid('A'), createdAt: nowIso(), status: 'pending', reason: '' };
    db.placeRequests.unshift(rec); commit('คำขอเพิ่มสถานที่ใหม่'); H('created', 'placeRequests', rec); commit(); return rec;
  },
  updatePlaceRequest(id, patch) { Object.assign(findIn('placeRequests', id), patch, { updatedAt: nowIso() }); commit(`อัปเดตคำขอเพิ่มสถานที่ ${id}`); H('updated', 'placeRequests', id, patch); },

  // ── ความคิดเห็นชุมชน ──
  voices() { return db.voices; },
  addVoice(data) {
    const rec = { ...data, id: uid('V'), createdAt: nowIso(), moderation: 'pending', status: 'received', agree: 0, adminNote: '' };
    db.voices.unshift(rec); commit('ความคิดเห็นใหม่'); H('created', 'voices', rec); commit(); return rec;
  },
  updateVoice(id, patch) { Object.assign(findIn('voices', id), patch, { updatedAt: nowIso() }); commit(`อัปเดตความคิดเห็น ${id}`); H('updated', 'voices', id, patch); },
  deleteVoice(id) { db.voices = db.voices.filter((v) => v.id !== id); commit(`ลบความคิดเห็น ${id}`); H('deleted', 'voices', id); },
  agreeVoice(id, on) {
    const v = findIn('voices', id); if (!v) return;
    v.agree = Math.max(0, (v.agree || 0) + (on ? 1 : -1)); commit();
    H('agreed', prefs.agreed);
  },

  // ── ความคิดเห็นต่อเว็บไซต์ (เห็นเฉพาะผู้ส่งและผู้ดูแล) ──
  feedback() { return (db.feedback ||= []); },
  addFeedback(data) {
    const rec = { ...data, id: uid('W'), createdAt: nowIso(), status: 'received', adminNote: '' };
    this.feedback().unshift(rec); commit('ความคิดเห็นต่อเว็บไซต์ใหม่'); H('created', 'feedback', rec); commit(); return rec;
  },
  updateFeedback(id, patch) { const r = this.feedback().find((x) => x.id === id); if (!r) return; Object.assign(r, patch, { updatedAt: nowIso() }); commit(`อัปเดตความคิดเห็นต่อเว็บไซต์ ${id}`); H('updated', 'feedback', id, patch); },
  deleteFeedback(id) { db.feedback = this.feedback().filter((x) => x.id !== id); commit(`ลบความคิดเห็นต่อเว็บไซต์ ${id}`); H('deleted', 'feedback', id); },

  // ── ประกาศ ──
  news({ includeHidden = false } = {}) {
    return db.news.filter((n) => n.kind !== 'slide' && (includeHidden || n.published))
      .sort((a, b) => (b.pinned - a.pinned) || b.createdAt.localeCompare(a.createdAt));
  },
  // สไลด์หน้าแรก: เก็บรวมใน news (kind = 'slide') เพื่อใช้สิทธิ์เดิมบนเซิร์ฟเวอร์
  slides({ includeHidden = false } = {}) {
    return db.news.filter((n) => n.kind === 'slide' && (includeHidden || n.published))
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || b.createdAt.localeCompare(a.createdAt));
  },
  upsertNews(data) {
    const existing = data.id && findIn('news', data.id);
    if (existing) Object.assign(existing, data);
    else db.news.unshift({ ...data, id: uid('n'), createdAt: nowIso() });
    commit(`บันทึกประกาศ: ${data.title?.th}`);
    H('contentSaved', 'news', existing || db.news[0]);
  },
  deleteNews(id) { db.news = db.news.filter((n) => n.id !== id); commit(`ลบประกาศ ${id}`); H('contentDeleted', 'news', id); },

  // ── สถิติการเปิดดูหน้าสถานที่บนเว็บไซต์ (ไม่ใช่จำนวนผู้เดินทางจริง) ──
  trackView(placeId) {
    db.stats.placeViews[placeId] = (db.stats.placeViews[placeId] || 0) + 1;
    try { adapter.save(db); } catch { /* ไม่สำคัญ */ }
  },

  // ── รับข้อมูลจากฐานข้อมูลกลาง (ไม่ส่งกลับขึ้นไปอีก) ──
  applyRemote(view) {
    Object.assign(db, view);
    try { adapter.save(db); } catch { /* แคชในเครื่องเต็ม ไม่เป็นไร */ }
    listeners.forEach((fn) => fn(db));
    remoteListeners.forEach((fn) => fn(db));
  },
  subscribeRemote(fn) { remoteListeners.add(fn); return () => remoteListeners.delete(fn); },

  // ── ระบบ ──
  exportJson() { return JSON.stringify(db, null, 2); },
  importJson(text) {
    const data = JSON.parse(text);
    if (!Array.isArray(data.places)) throw new Error('invalid');
    db = { ...buildSeed(), ...data }; commit('นำเข้าข้อมูลสำรอง');
  },
  removeDemoReports() {
    db.floodReports = db.floodReports.filter((r) => !r.demo);
    db.wasteReports = db.wasteReports.filter((r) => !r.demo);
    db.voices = db.voices.filter((r) => !r.demo);
    commit('ลบรายงานและความคิดเห็นสาธิต');
  },
  reset() { adapter.clear(); db = buildSeed(); commit('รีเซ็ตเป็นข้อมูลเริ่มต้น'); },
};

// ── ข้อมูลเฉพาะอุปกรณ์ (บันทึกสถานที่ / คำขอที่ฉันส่ง / ความคิดเห็นที่กดเห็นด้วย) ──
const PREF_KEY = 'kohkret.prefs.v1';
function loadPrefs() {
  try { return { saved: [], mine: [], agreed: [], lang: null, showDemo: true, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') }; }
  catch { return { saved: [], mine: [], agreed: [], lang: null, showDemo: true }; }
}
let prefs = loadPrefs();
export const userPrefs = {
  get: () => prefs,
  set(patch) { prefs = { ...prefs, ...patch }; localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); },
  toggleSaved(id) {
    const s = new Set(prefs.saved); s.has(id) ? s.delete(id) : s.add(id);
    this.set({ saved: [...s] }); return s.has(id);
  },
  addMine(kind, id) { this.set({ mine: [{ kind, id, at: nowIso() }, ...prefs.mine].slice(0, 100) }); },
};

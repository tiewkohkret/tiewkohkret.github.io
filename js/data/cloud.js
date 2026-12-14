// ชั้นเชื่อมฐานข้อมูลกลาง (Cloud sync)
// ─────────────────────────────────────────────────────────────
// เมื่อเปิดเว็บไซต์บน claude.ai จะได้ฐานข้อมูลกลาง (capability "db") — รายงานน้ำท่วม/ขยะ
// ความคิดเห็น และคำขอแก้ไขของทุกคนจะรวมอยู่ที่เดียว ผู้ดูแล (เจ้าของเว็บ/ผู้ที่ได้สิทธิ์แก้ไข)
// ตรวจสอบได้จริง สิทธิ์ทุกอย่างบังคับที่ฝั่งเซิร์ฟเวอร์ตามกฎใน declaration
//
// โครงสร้างข้อมูล:
//   flood|waste|voice|edit|add / {userId}  → { items: [...] }   รายการที่ผู้ใช้แต่ละคนส่ง (อ่านได้ทุกคน)
//   contacts / {userId}                     → { items: { [id]: {name, contact} } }  (เจ้าตัว + ผู้ดูแลเท่านั้น)
//   mod / {itemId}                          → สถานะที่ผู้ดูแลกำหนด (ตรวจสอบแล้ว / อนุมัติ / ลบ ฯลฯ)
//   agree / {userId}                        → { ids: [...] }  ความคิดเห็นที่กดเห็นด้วย
//   places|routes|news / {id}               → ข้อมูลที่ผู้ดูแลแก้ไข (ทับข้อมูลตั้งต้นในโค้ด)
//
// ถ้าไม่ได้เปิดบน claude.ai หรือยังไม่ได้เข้าสู่ระบบ → ทำงานแบบบันทึกในเครื่อง (local) ตามเดิม
// ─────────────────────────────────────────────────────────────
import { store, setRemoteHooks } from './store.js';
import { SEED_PLACES, SEED_ROUTES, SEED_NEWS } from './seed.js';
import { FIREBASE_CONFIG } from '../firebase-config.js';

const KINDS = { floodReports: 'flood', wasteReports: 'waste', voices: 'voice', editRequests: 'edit', placeRequests: 'add' };
// ความคิดเห็นต่อเว็บไซต์: อ่านได้เฉพาะเจ้าตัวและผู้ดูแล (ไม่ใช่ข้อมูลสาธารณะ)
const PRIVATE_KINDS = { feedback: 'feedback' };
const CONTENT = { places: SEED_PLACES, routes: SEED_ROUTES, news: SEED_NEWS };
const MAX_ITEMS_PER_USER = 40;

export const cloud = {
  mode: 'connecting', // connecting | cloud | local
  backend: 'local',   // firebase | claude | local
  uid: null, isAdmin: false, isOwner: false, canWrite: null,
  admin: null,        // ข้อมูลผู้ดูแลที่เข้าสู่ระบบ (เฉพาะ Firebase)
};
export let fb = null; // โมดูล Firebase (โหลดเมื่อมีการตั้งค่าเท่านั้น)

let db = null;
const snaps = {}; // ชื่อคอลเลกชัน → Map(docId → data)
const queues = new Map();
const ready = new Set();

function emit() { window.dispatchEvent(new CustomEvent('cloud:status', { detail: cloud })); }

// เขียนเอกสารทีละครั้งต่อเอกสาร
function queued(path, fn) {
  const prev = queues.get(path) || Promise.resolve();
  const next = prev.then(fn, fn);
  queues.set(path, next.catch(() => {}));
  return next;
}

async function readDoc(path) {
  const s = await db.doc(path).get();
  return s.exists ? { ...s.data() } : null;
}

function strip(rec) {
  const out = { ...rec };
  delete out._local; delete out._pending; delete out._owner;
  if (out.reporter) out.reporter = { role: out.reporter.role || '' };
  return out;
}

async function pushNew(kind, rec) {
  const coll = KINDS[kind] || PRIVATE_KINDS[kind];
  const path = `${coll}/${cloud.uid}`;
  await queued(path, async () => {
    const cur = (await readDoc(path)) || { items: [] };
    const items = [strip(rec), ...(cur.items || []).filter((x) => x.id !== rec.id)].slice(0, MAX_ITEMS_PER_USER);
    await db.doc(path).set({ items });
  });
  const name = rec.reporter?.name || '';
  const contact = rec.reporter?.contact || '';
  if (name || contact) {
    const cpath = `contacts/${cloud.uid}`;
    await queued(cpath, async () => {
      const cur = (await readDoc(cpath)) || { items: {} };
      await db.doc(cpath).set({ items: { ...(cur.items || {}), [rec.id]: { name, contact } } });
    });
  }
}

async function pushMod(id, patch) {
  const path = `mod/${id}`;
  await queued(path, async () => {
    const cur = (await readDoc(path)) || {};
    const clean = JSON.parse(JSON.stringify(patch));
    let by = '';
    try {
      const a = cloud.admin || JSON.parse(sessionStorage.getItem('kk.admin.session') || 'null');
      by = a ? [a.name, a.agency].filter(Boolean).join(' · ') : '';
    } catch { /* ignore */ }
    await db.doc(path).set({ ...cur, ...clean, at: new Date().toISOString(), by });
  });
}

async function pushContent(coll, rec) {
  const path = `${coll}/${rec.id}`;
  await queued(path, () => db.doc(path).set(JSON.parse(JSON.stringify(rec))));
}

function fail(e, rec) {
  console.warn('cloud write failed', e);
  if (rec) { rec._local = true; delete rec._pending; }
  window.dispatchEvent(new CustomEvent('cloud:writefail', { detail: e }));
}

// ── รวมข้อมูลจากเซิร์ฟเวอร์เข้ากับข้อมูลในเครื่อง ──
function rebuild() {
  if (!['flood', 'waste', 'voice', 'edit', 'add', 'mod', 'agree', 'places', 'routes', 'news'].every((c) => ready.has(c))) return;
  const mod = snaps.mod;
  const contacts = snaps.contacts || new Map();
  const agreeCount = new Map();
  for (const d of snaps.agree.values()) for (const id of d.ids || []) agreeCount.set(id, (agreeCount.get(id) || 0) + 1);
  const view = {};
  for (const [kind, coll] of Object.entries(KINDS)) {
    const items = [];
    for (const [owner, d] of snaps[coll]) {
      for (const it of d.items || []) {
        const m = mod.get(it.id) || {};
        if (m.deleted) continue;
        const c = contacts.get(owner)?.items?.[it.id];
        const rec = { ...it, ...m, _owner: owner };
        delete rec.at; delete rec.by;
        if (rec.reporter || c) rec.reporter = { ...(it.reporter || {}), name: c?.name || '', contact: c?.contact || '' };
        if (kind === 'voices') rec.agree = agreeCount.get(it.id) || 0;
        items.push(rec);
      }
    }
    // เก็บรายการที่ส่งไม่สำเร็จ/กำลังส่ง ไว้ในเครื่อง
    const ids = new Set(items.map((x) => x.id));
    for (const x of store.db[kind]) if ((x._local || x._pending) && !ids.has(x.id)) items.push(x);
    items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    view[kind] = items;
  }
  for (const [coll, seed] of Object.entries(CONTENT)) {
    const byId = new Map(seed.map((x) => [x.id, structuredClone(x)]));
    for (const [id, d] of snaps[coll]) { if (d.deleted) byId.delete(id); else byId.set(id, { ...d, id }); }
    view[coll] = [...byId.values()];
  }
  // ความคิดเห็นต่อเว็บไซต์: ผู้ดูแลเห็นของทุกคน / คนทั่วไปเห็นเฉพาะที่ตัวเองส่งจากเครื่องนี้
  const fbMine = store.feedback().filter((x) => !x._owner || x._owner === cloud.uid);
  let fbList;
  if (cloud.isAdmin && snaps.feedback) {
    fbList = [];
    for (const [owner, d] of snaps.feedback) for (const it of d.items || []) {
      const m = mod.get(it.id) || {}; if (m.deleted) continue;
      const c = contacts.get(owner)?.items?.[it.id];
      const rec = { ...it, ...m, _owner: owner }; delete rec.at; delete rec.by;
      if (c) rec.reporter = { ...(it.reporter || {}), name: c.name || '', contact: c.contact || '' };
      fbList.push(rec);
    }
    const ids = new Set(fbList.map((x) => x.id));
    for (const x of fbMine) if ((x._local || x._pending) && !ids.has(x.id)) fbList.push(x);
  } else {
    fbList = fbMine.filter((x) => !mod.get(x.id)?.deleted).map((x) => { const m = mod.get(x.id) || {}; const r = { ...x, ...m }; delete r.at; delete r.by; return r; });
  }
  view.feedback = fbList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  store.applyRemote(view);
}

const unsubs = {};
function listen(coll) {
  snaps[coll] = new Map();
  try { unsubs[coll]?.(); } catch { /* ignore */ }
  unsubs[coll] = db.collection(coll).onSnapshot((qs) => {
    const m = new Map();
    for (const d of qs.docs) m.set(d.id, d.data());
    snaps[coll] = m; ready.add(coll); retried.delete(coll); rebuild();
  }, (e) => {
    console.warn('listen', coll, e); ready.add(coll); rebuild();
    // สิทธิ์ผู้ดูแลอาจเพิ่งมีผล (เพิ่งเข้าสู่ระบบ) → ลองใหม่อีกครั้ง
    if ((coll === 'contacts' || coll === 'feedback') && cloud.isAdmin && !retried.has(coll)) { retried.add(coll); setTimeout(() => cloud.isAdmin && listen(coll), 2000); }
  });
}
const retried = new Set();

const COLLS = ['flood', 'waste', 'voice', 'edit', 'add', 'mod', 'agree', 'places', 'routes', 'news'];

function hooksFor() {
  return {
    created(kind, rec) {
      if (!cloud.uid || cloud.canWrite === false) { rec._local = true; return; }
      rec._pending = true;
      pushNew(kind, rec).then(() => { delete rec._pending; }).catch((e) => fail(e, rec));
    },
    updated(kind, id, patch) { if (cloud.isAdmin) pushMod(id, patch).catch((e) => fail(e)); },
    deleted(kind, id) { if (cloud.isAdmin) pushMod(id, { deleted: true }).catch((e) => fail(e)); },
    contentSaved(coll, rec) { if (cloud.isAdmin) pushContent(coll, rec).catch((e) => fail(e)); },
    contentDeleted(coll, id) { if (cloud.isAdmin) pushContent(coll, { id, deleted: true }).catch((e) => fail(e)); },
    agreed(ids) {
      if (!cloud.uid || cloud.canWrite === false) return;
      const path = `agree/${cloud.uid}`;
      queued(path, () => db.doc(path).set({ ids })).catch((e) => fail(e));
    },
  };
}

// ── Firebase: นักท่องเที่ยวเข้าแบบไม่ระบุตัวตน / ผู้ดูแลเข้าด้วยอีเมล ──
async function initFirebase(cfg) {
  fb = await import('./fb.js');
  db = await fb.startFirebase(cfg);
  cloud.backend = 'firebase';
  const refresh = async () => {
    const u = fb.fbUser();
    cloud.uid = u?.uid || null;
    cloud.admin = await fb.fbAdminInfo();
    cloud.isAdmin = !!cloud.admin;
    cloud.isOwner = cloud.admin?.role === 'owner';
    cloud.canWrite = !!u;
    if (cloud.isAdmin) { listen('contacts'); listen('feedback'); }
    else { for (const c of ['contacts', 'feedback']) { try { unsubs[c]?.(); } catch { /* ignore */ } } snaps.contacts = new Map(); snaps.feedback = null; }
    cloud.mode = 'cloud';
    rebuild();
    emit();
  };
  await refresh();
  countVisit();
  for (const coll of COLLS) listen(coll);
  setRemoteHooks(hooksFor());
  let first = true;
  fb.onFbUser(() => { if (first) { first = false; return; } refresh(); });
}

/** ให้หน้าผู้ดูแลเรียกหลังเข้าสู่ระบบ/ออกจากระบบ เพื่ออัปเดตสิทธิ์ทันที */
export async function refreshAdmin() {
  if (cloud.backend !== 'firebase') return;
  cloud.admin = await fb.fbAdminInfo();
  cloud.uid = fb.fbUser()?.uid || null;
  cloud.isAdmin = !!cloud.admin;
  cloud.isOwner = cloud.admin?.role === 'owner';
  if (cloud.isAdmin) { listen('contacts'); listen('feedback'); }
  emit();
}

export async function initCloud() {
  const cfg = window.KK_FIREBASE_CONFIG || FIREBASE_CONFIG;
  if (cfg) {
    const timer = setTimeout(() => { if (cloud.mode === 'connecting') { cloud.mode = 'local'; emit(); } }, 20000);
    try { await initFirebase(cfg); clearTimeout(timer); return; }
    catch (e) { clearTimeout(timer); console.warn('firebase init failed', e); cloud.mode = 'local'; cloud.backend = 'local'; emit(); return; }
  }
  const c = window.claude;
  if (!c?.use) { cloud.mode = 'local'; emit(); return; }
  const timer = setTimeout(() => { if (cloud.mode === 'connecting') { cloud.mode = 'local'; emit(); } }, 15000);
  try {
    db = await c.use('db');
    const user = await c.use('user');
    clearTimeout(timer);
    if (!db) { cloud.mode = 'local'; emit(); return; }
    cloud.backend = 'claude';
    cloud.uid = user ? await user.id() : null;
    cloud.isAdmin = user ? await user.canEdit() : false;
    cloud.isOwner = user ? await user.isOwner() : false;
    cloud.canWrite = user ? await user.can('data.write') : null;
    cloud.mode = 'cloud';
    for (const coll of COLLS) listen(coll);
    if (cloud.isAdmin) { listen('contacts'); listen('feedback'); }
    setRemoteHooks(hooksFor());
    emit();
  } catch (e) {
    clearTimeout(timer);
    console.warn('cloud init failed', e);
    cloud.mode = 'local'; emit();
  }
}

/** ข้อความบอกผู้ใช้ว่ารายงานไปที่ไหน (ตรงตามสถานะจริง) */
export function storageNoteKey() {
  if (cloud.mode === 'cloud' && cloud.uid && cloud.canWrite !== false) return 'c.cloudNote';
  if (cloud.mode === 'cloud') return 'c.cloudReadOnly';
  return 'c.localOnly';
}

// ── ค่าตั้งระบบที่อ่านได้เฉพาะผู้ดูแล (เช่น ค่าแฮชรหัสผ่านผู้ตรวจสอบ) ──
export async function getConfigDoc(name) {
  if (!db) return null;
  try { const s = await db.doc(`config/${name}`).get(); return s.exists ? { ...s.data() } : null; }
  catch (e) { console.warn('config read', e); return null; }
}
export async function setConfigDoc(name, data) {
  if (!db) throw new Error('no db');
  await queued(`config/${name}`, () => db.doc(`config/${name}`).set(data));
}

// ── สถิติผู้เข้าชม (Firebase เท่านั้น) ──
/** วันที่ตามเวลาประเทศไทย รูปแบบ YYYY-MM-DD */
export function bkkDay(d = new Date()) {
  return new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10);
}
function countVisit() {
  if (cloud.backend !== 'firebase' || cloud.isAdmin || navigator.webdriver) return;
  const day = bkkDay(), KEY = 'kohkret.visit';
  try { if (localStorage.getItem(KEY) === day) return; } catch { return; }
  fb.fbCountVisit(day).then(() => { try { localStorage.setItem(KEY, day); } catch { /* ignore */ } })
    .catch((e) => console.warn('visit count', e?.code || e));
}
/** ผู้เข้าชมย้อนหลัง n วัน → [{ day, v }] ครบทุกวัน (วันที่ไม่มีข้อมูล = 0) หรือ null ถ้าไม่มีระบบ */
export async function visitStats(n = 30) {
  if (cloud.backend !== 'firebase' || !cloud.isAdmin) return null;
  const days = [...Array(n)].map((_, i) => bkkDay(new Date(Date.now() - (n - 1 - i) * 86400e3)));
  const rows = await fb.fbVisitStats(days[0]);
  const m = new Map(rows.map((r) => [r.day, r.v]));
  return days.map((day) => ({ day, v: m.get(day) || 0 }));
}

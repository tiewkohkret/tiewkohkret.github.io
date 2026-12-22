// บัญชีผู้ดูแลระบบ (หลายคน · เฉพาะผู้มีสิทธิ์)
// ─────────────────────────────────────────────────────────────
// • เว็บไซต์สาธารณะ (Firebase): ผู้ดูแลแต่ละคนมีบัญชีอีเมล + รหัสผ่านของตัวเอง
//   เจ้าของระบบ (คนแรก) เป็นผู้สร้างบัญชีให้เจ้าหน้าที่/หน่วยงาน · สิทธิ์บังคับที่เซิร์ฟเวอร์ (firestore.rules)
// • บน claude.ai / เปิดไฟล์ในเครื่อง: เก็บรายชื่อบัญชี (ชื่อผู้ใช้ + ค่าแฮชรหัสผ่าน PBKDF2) ใน config/admins
//   บน claude.ai การบันทึกเข้าระบบกลางยังต้องเป็นบัญชีที่เจ้าของเว็บแชร์สิทธิ์ "ผู้แก้ไข" ให้ด้วย
// • เว็บไซต์สาธารณะที่ยังไม่ได้เชื่อม Firebase: ปิดหน้าผู้ดูแล (ไม่มีที่เก็บข้อมูลกลางให้ดูแล)
// ไม่เก็บรหัสผ่านจริงที่ใดเลย
// ─────────────────────────────────────────────────────────────
import { cloud, fb, getConfigDoc, setConfigDoc, refreshAdmin } from '../data/cloud.js';

const LOCAL_KEY = 'kohkret.admins.v2';
const SESSION_KEY = 'kk.admin.session';
const LOCK_KEY = 'kk.admin.lock';
const ITER = 210000;
const SESSION_HOURS = 8;
export const MIN_LEN = 8;

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const norm = (s) => String(s || '').trim().toLowerCase();

async function derive(pw, salt, iter) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
  return b64(bits);
}
async function hashPw(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { iter: ITER, salt: b64(salt), hash: await derive(pw, salt, ITER) };
}

/** วิธียืนยันตัวตนที่ใช้ได้ตอนนี้ */
export function authKind() {
  if (cloud.backend === 'firebase') return 'firebase';
  if (cloud.backend === 'claude') return 'accounts';
  const devHost = location.protocol === 'file:' || ['localhost', '127.0.0.1', ''].includes(location.hostname);
  return devHost ? 'accounts' : 'disabled';
}

// ── ที่เก็บรายชื่อบัญชี (โหมด accounts) ──
async function loadAccounts() {
  if (cloud.backend === 'claude') return (await getConfigDoc('admins'))?.accounts || [];
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch { return []; }
}
async function saveAccounts(list) {
  if (cloud.backend === 'claude') return setConfigDoc('admins', { accounts: list });
  localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
}

// ── ป้องกันการเดารหัส: ผิด 5 ครั้ง ล็อก 5 นาที ──
function lockState() { try { return JSON.parse(localStorage.getItem(LOCK_KEY) || '{"n":0,"until":0}'); } catch { return { n: 0, until: 0 }; } }
export const lockedForMs = () => Math.max(0, lockState().until - Date.now());
function bump() {
  const st = lockState(); st.n += 1;
  if (st.n >= 5) { st.n = 0; st.until = Date.now() + 5 * 60e3; }
  localStorage.setItem(LOCK_KEY, JSON.stringify(st));
}

/** ยังไม่มีเจ้าของระบบ → ต้องตั้งค่าครั้งแรก */
export async function needsSetup() {
  const k = authKind();
  if (k === 'firebase') return !(await fb.fbOwnerExists());
  if (k === 'accounts') return !(await loadAccounts()).length;
  return false;
}
/** บน claude.ai เฉพาะเจ้าของเว็บเท่านั้นที่ตั้งค่าครั้งแรกได้ */
export const canSetup = () => cloud.backend !== 'claude' || cloud.isOwner;

export async function setupOwner({ name, agency, login, password }) {
  if (password.length < MIN_LEN) throw new Error('short');
  if (authKind() === 'firebase') {
    await fb.fbSetupOwner({ email: login.trim(), password, name, agency });
    await refreshAdmin();
    return;
  }
  const acc = { id: crypto.randomUUID(), login: norm(login), name, agency, role: 'owner', active: true, createdAt: new Date().toISOString(), ...(await hashPw(password)) };
  await saveAccounts([acc]);
  startSession(acc);
}

/** เข้าสู่ระบบ → 'ok' | 'bad' | 'locked' | 'denied' */
export async function login(loginName, password) {
  if (lockedForMs()) return 'locked';
  if (authKind() === 'firebase') {
    try { await fb.fbLogin(loginName.trim(), password); }
    catch { bump(); return 'bad'; }
    await refreshAdmin();
    if (!cloud.isAdmin) { await fb.fbLogout(); await refreshAdmin(); return 'denied'; }
    localStorage.removeItem(LOCK_KEY);
    return 'ok';
  }
  const acc = (await loadAccounts()).find((a) => a.login === norm(loginName));
  const ok = acc && (await derive(password, unb64(acc.salt), acc.iter || ITER)) === acc.hash;
  if (!ok) { bump(); return 'bad'; }
  if (!acc.active) return 'denied';
  localStorage.removeItem(LOCK_KEY);
  startSession(acc);
  return 'ok';
}

function startSession(acc) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: acc.id, login: acc.login, name: acc.name, agency: acc.agency, role: acc.role, until: Date.now() + SESSION_HOURS * 3600e3 }));
}

export async function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  if (authKind() === 'firebase') { await fb.fbLogout(); await refreshAdmin(); }
}

/** ผู้ดูแลที่เข้าสู่ระบบอยู่ (null = ยังไม่ได้เข้า) */
export function session() {
  if (cloud.backend === 'firebase') return cloud.admin ? { ...cloud.admin, login: cloud.admin.email } : null;
  try {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (s && s.until > Date.now()) return s;
  } catch { /* ignore */ }
  return null;
}
export const isOwnerSession = () => session()?.role === 'owner';

// ── จัดการบัญชี (เฉพาะเจ้าของระบบ) ──
export async function listAccounts() {
  if (authKind() === 'firebase') return fb.fbListAdmins();
  return (await loadAccounts()).map(({ hash, salt, iter, ...rest }) => rest);
}

// ── ผู้ดูแลหลัก 2 คน: ผู้ตั้งระบบ + คนที่ 2 (ทั้งคู่เพิ่ม/ปิด/ลบบัญชีเจ้าหน้าที่ได้) ──
/** { owner, coowner, rulesOk } · rulesOk=false = ยังไม่ได้เผยแพร่กฎชุดใหม่ใน Firebase */
export async function ownerSlots() {
  if (authKind() === 'firebase') {
    const [s, rulesOk] = await Promise.all([fb.fbOwnerSlots(), fb.fbRulesV2()]);
    return { ...s, rulesOk };
  }
  const list = await loadAccounts();
  const owners = list.filter((a) => a.role === 'owner').sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  return { owner: owners[0]?.id || null, coowner: owners[1]?.id || null, rulesOk: true };
}
const myId = () => session()?.id;

export async function promoteCoOwner(id) {
  if (!isOwnerSession()) throw new Error('owner only');
  if ((await ownerSlots()).coowner) throw new Error('slot');
  if (authKind() === 'firebase') return fb.fbPromoteCoOwner(id);
  const list = await loadAccounts();
  const a = list.find((x) => x.id === id && x.role === 'staff');
  if (a) { a.role = 'owner'; a.active = true; a.createdAt = a.createdAt || new Date().toISOString(); await saveAccounts(list); }
}
export async function demoteCoOwner(id) {
  const slots = await ownerSlots();
  if (slots.owner !== myId() || slots.coowner !== id) throw new Error('founder only');
  if (authKind() === 'firebase') return fb.fbDemoteCoOwner(id);
  const list = await loadAccounts();
  const a = list.find((x) => x.id === id);
  if (a) { a.role = 'staff'; await saveAccounts(list); }
}

export async function addAccount({ name, agency, login: loginName, password, role = 'staff' }) {
  if (!isOwnerSession()) throw new Error('owner only');
  if (password.length < MIN_LEN) throw new Error('short');
  if (role === 'owner' && (await ownerSlots()).coowner) throw new Error('slot');
  if (authKind() === 'firebase') return fb.fbAddStaff({ email: loginName.trim(), password, name, agency, role });
  const list = await loadAccounts();
  if (list.some((a) => a.login === norm(loginName))) throw new Error('exists');
  list.push({ id: crypto.randomUUID(), login: norm(loginName), name, agency, role: role === 'owner' ? 'owner' : 'staff', active: true, createdAt: new Date().toISOString(), ...(await hashPw(password)) });
  await saveAccounts(list);
}

export async function setAccountActive(id, active) {
  if (!isOwnerSession()) throw new Error('owner only');
  if (authKind() === 'firebase') return fb.fbSetStaffActive(id, active);
  const list = await loadAccounts();
  const a = list.find((x) => x.id === id && x.role !== 'owner');
  if (a) { a.active = active; await saveAccounts(list); }
}

export async function removeAccount(id) {
  if (!isOwnerSession()) throw new Error('owner only');
  if (authKind() === 'firebase') return fb.fbRemoveStaff(id);
  await saveAccounts((await loadAccounts()).filter((a) => a.id !== id || a.role === 'owner'));
}

export async function changeMyPassword(oldPw, newPw) {
  if (newPw.length < MIN_LEN) throw new Error('short');
  if (authKind() === 'firebase') return fb.fbChangePassword(oldPw, newPw);
  const me = session(); const list = await loadAccounts();
  const a = list.find((x) => x.id === me?.id);
  if (!a || (await derive(oldPw, unb64(a.salt), a.iter || ITER)) !== a.hash) throw new Error('bad');
  Object.assign(a, await hashPw(newPw));
  await saveAccounts(list);
}

/** ลืมรหัสผ่าน (Firebase ส่งอีเมลตั้งรหัสใหม่ให้) */
export async function resetPassword(email) {
  if (authKind() !== 'firebase') throw new Error('unsupported');
  await fb.fbResetPassword(email.trim());
}

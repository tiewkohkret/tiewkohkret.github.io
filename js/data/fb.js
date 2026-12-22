// ตัวเชื่อม Firebase (ใช้เมื่อเปิดเว็บไซต์สาธารณะ และตั้งค่า js/firebase-config.js แล้ว)
// ─────────────────────────────────────────────────────────────
// • นักท่องเที่ยว: เข้าสู่ระบบแบบไม่ระบุตัวตน (Anonymous) อัตโนมัติ เพื่อส่งรายงานของตัวเองได้
// • ผู้ดูแล: เข้าสู่ระบบด้วยอีเมล + รหัสผ่าน ต้องมีเอกสาร admins/{uid} ที่ active จึงมีสิทธิ์
// • สิทธิ์ทั้งหมดบังคับที่เซิร์ฟเวอร์ด้วย firestore.rules (ไม่ใช่แค่ซ่อนปุ่มในหน้าเว็บ)
// ให้ API หน้าตาเหมือน db ของ claude.ai เพื่อใช้โค้ดซิงก์ชุดเดียวกัน (cloud.js)
// ─────────────────────────────────────────────────────────────
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, signOut,
  createUserWithEmailAndPassword, updatePassword, EmailAuthProvider, reauthenticateWithCredential,
  sendPasswordResetEmail, connectAuthEmulator, browserLocalPersistence, setPersistence,
} from 'firebase/auth';
import {
  initializeFirestore, doc, getDoc, setDoc, deleteDoc, collection, onSnapshot, writeBatch, getDocs, connectFirestoreEmulator,
  increment, query, where, documentId,
} from 'firebase/firestore';

let app, auth, fs, cfgSaved;

function snapOf(s) { return { exists: s.exists(), id: s.id, data: () => s.data() }; }

/** ฐานข้อมูลแบบเดียวกับ claude.use('db') */
const dbApi = {
  doc(path) {
    const ref = doc(fs, path);
    return {
      get: async () => snapOf(await getDoc(ref)),
      set: (data) => setDoc(ref, data),
      delete: () => deleteDoc(ref),
    };
  },
  collection(path) {
    return {
      onSnapshot(cb, err) {
        return onSnapshot(collection(fs, path), (qs) => cb({ docs: qs.docs.map(snapOf) }), err);
      },
    };
  },
};

export async function startFirebase(cfg) {
  cfgSaved = cfg;
  app = initializeApp(cfg);
  auth = getAuth(app);
  fs = initializeFirestore(app, { ignoreUndefinedProperties: true });
  if (cfg.emulator) {
    connectAuthEmulator(auth, `http://${cfg.emulator.auth}`, { disableWarnings: true });
    const [h, p] = cfg.emulator.firestore.split(':');
    connectFirestoreEmulator(fs, h, Number(p));
  }
  try { await setPersistence(auth, browserLocalPersistence); } catch { /* ignore */ }
  // รอสถานะผู้ใช้ครั้งแรก ถ้ายังไม่มี → เข้าแบบไม่ระบุตัวตน
  await new Promise((resolve) => { const off = onAuthStateChanged(auth, () => { off(); resolve(); }); });
  if (!auth.currentUser) await signInAnonymously(auth);
  return dbApi;
}

export const fbUser = () => auth?.currentUser || null;
export const onFbUser = (fn) => onAuthStateChanged(auth, fn);

/** ข้อมูลผู้ดูแลของผู้ใช้ปัจจุบัน (null = ไม่ใช่ผู้ดูแล) */
export async function fbAdminInfo() {
  const u = auth.currentUser;
  if (!u || u.isAnonymous) return null;
  try {
    const s = await getDoc(doc(fs, `admins/${u.uid}`));
    const d = s.exists() ? s.data() : null;
    return d && d.active ? { ...d, id: u.uid } : null;
  } catch { return null; }
}

export async function fbOwnerExists() {
  const s = await getDoc(doc(fs, 'config/owner'));
  return s.exists();
}

export async function fbLogin(email, password) {
  await signInWithEmailAndPassword(auth, email, password);
}

export async function fbLogout() {
  await signOut(auth);
  await signInAnonymously(auth); // กลับเป็นผู้ใช้ทั่วไป
}

/** สร้างเจ้าของระบบคนแรก (ทำได้ครั้งเดียว — กฎเซิร์ฟเวอร์ตรวจว่ายังไม่มี config/owner) */
export async function fbSetupOwner({ email, password, name, agency }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const uid = cred.user.uid;
  const b = writeBatch(fs);
  b.set(doc(fs, `admins/${uid}`), { role: 'owner', active: true, name, agency, email, createdAt: new Date().toISOString() });
  b.set(doc(fs, 'config/owner'), { uid, at: new Date().toISOString() });
  await b.commit();
}

/** ผู้ดูแลหลัก 2 คน: { owner: uid ผู้ตั้งระบบ, coowner: uid คนที่ 2 หรือ null } */
export async function fbOwnerSlots() {
  const [o, c] = await Promise.all([getDoc(doc(fs, 'config/owner')), getDoc(doc(fs, 'config/coowner'))]);
  return { owner: o.exists() ? o.data().uid : null, coowner: c.exists() ? c.data().uid : null };
}
/** กฎความปลอดภัยชุดที่รองรับผู้ดูแลหลัก 2 คน เผยแพร่แล้วหรือยัง */
export async function fbRulesV2() {
  try { await getDoc(doc(fs, 'meta/rules2')); return true; } catch { return false; }
}
// ตั้ง uid เป็นผู้ดูแลหลักคนที่ 2 (ในชุดคำสั่งเดียวกับ config/coowner)
function coOwnerBatch(uid, data) {
  const b = writeBatch(fs);
  b.set(doc(fs, `admins/${uid}`), data);
  b.set(doc(fs, 'config/coowner'), { uid, at: new Date().toISOString(), by: auth.currentUser.uid });
  return b.commit();
}
export async function fbPromoteCoOwner(id) {
  const s = await getDoc(doc(fs, `admins/${id}`));
  if (!s.exists()) throw new Error('missing');
  await coOwnerBatch(id, { ...s.data(), role: 'owner', active: true });
}
export async function fbDemoteCoOwner(id) {
  const s = await getDoc(doc(fs, `admins/${id}`));
  const b = writeBatch(fs);
  b.set(doc(fs, `admins/${id}`), { ...s.data(), role: 'staff' });
  b.delete(doc(fs, 'config/coowner'));
  await b.commit();
}

/** ผู้ดูแลหลักเพิ่มบัญชี (สร้างผ่านแอปสำรองเพื่อไม่ให้ตัวเองหลุดจากระบบ) · role 'owner' = ผู้ดูแลหลักคนที่ 2 */
export async function fbAddStaff({ email, password, name, agency, role = 'staff' }) {
  const tmp = initializeApp(cfgSaved, `tmp-${Date.now()}`);
  const tAuth = getAuth(tmp);
  if (cfgSaved.emulator) connectAuthEmulator(tAuth, `http://${cfgSaved.emulator.auth}`, { disableWarnings: true });
  try {
    const cred = await createUserWithEmailAndPassword(tAuth, email, password);
    const data = { role, active: true, name, agency, email, createdAt: new Date().toISOString(), by: auth.currentUser.uid };
    if (role === 'owner') await coOwnerBatch(cred.user.uid, data);
    else await setDoc(doc(fs, `admins/${cred.user.uid}`), data);
  } finally {
    try { await signOut(tAuth); } catch { /* ignore */ }
    await deleteApp(tmp);
  }
}

export async function fbSetStaffActive(id, active) {
  const ref = doc(fs, `admins/${id}`);
  const s = await getDoc(ref);
  if (!s.exists()) return;
  await setDoc(ref, { ...s.data(), active });
}

export async function fbRemoveStaff(id) { await deleteDoc(doc(fs, `admins/${id}`)); }

export async function fbChangePassword(oldPw, newPw) {
  const u = auth.currentUser;
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, oldPw));
  await updatePassword(u, newPw);
}

export async function fbResetPassword(email) { await sendPasswordResetEmail(auth, email); }

export async function fbListAdmins() {
  const qs = await getDocs(collection(fs, 'admins'));
  return qs.docs.map((d) => ({ ...d.data(), id: d.id }));
}

// ── นับผู้เข้าชม: 1 ครั้งต่อเครื่องต่อวัน ไม่เก็บข้อมูลส่วนตัว (เก็บแค่ตัวเลขรวมของแต่ละวัน) ──
export async function fbCountVisit(day) {
  await setDoc(doc(fs, `stats/${day}`), { v: increment(1) }, { merge: true });
}
/** ตัวเลขผู้เข้าชมรายวันตั้งแต่วันที่ fromDay (อ่านได้เฉพาะผู้ดูแล) */
export async function fbVisitStats(fromDay) {
  const qs = await getDocs(query(collection(fs, 'stats'), where(documentId(), '>=', fromDay)));
  return qs.docs.map((d) => ({ day: d.id, v: d.data().v || 0 }));
}

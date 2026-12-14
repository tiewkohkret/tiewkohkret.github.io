// ตั้งค่า Firebase สำหรับเว็บไซต์สาธารณะ "เที่ยวเกาะเกร็ด"
// ─────────────────────────────────────────────────────────────
// วางค่าจาก Firebase Console → Project settings → Your apps → Web app → firebaseConfig
// (ค่าเหล่านี้เปิดเผยได้ ไม่ใช่รหัสลับ ความปลอดภัยอยู่ที่ firestore.rules)
// ถ้าปล่อยเป็น null เว็บไซต์ยังเปิดดูได้ครบ แต่รายงาน/ความคิดเห็นจะเก็บในเครื่องผู้ใช้ และหน้าผู้ดูแลจะยังใช้ไม่ได้
// ─────────────────────────────────────────────────────────────
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCITNVSxIGZUE7wGtmrIQUOrbSYPfvLZ9E',
  authDomain: 'tiew-kohkret.firebaseapp.com',
  projectId: 'tiew-kohkret',
  storageBucket: 'tiew-kohkret.firebasestorage.app',
  messagingSenderId: '718922303441',
  appId: '1:718922303441:web:b8749dd96d27508e06c2f0',
};
/* ตัวอย่าง:
export const FIREBASE_CONFIG = {
  apiKey: 'AIza...',
  authDomain: 'tiew-kohkret.firebaseapp.com',
  projectId: 'tiew-kohkret',
  storageBucket: 'tiew-kohkret.appspot.com',
  messagingSenderId: '...',
  appId: '...',
};
*/

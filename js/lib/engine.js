// เสียงประกอบฉาก ตัดต่อจากเสียงที่อัดจริง (ที่มาอยู่ในหน้าเกี่ยวกับ) ชื่อไฟล์ตรงกับชื่อฉาก
// ใช้ Web Audio เพื่อให้เสียงตรงจังหวะภาพ เบราว์เซอร์ให้เล่นได้หลังผู้ใช้แตะหน้าจอแล้วเท่านั้น
let ctx = null, now = null;
const clips = {};

/** โหลดไว้ก่อน แตะแล้วจะได้ดังทันที */
export function loadSound(id) {
  return clips[id] ||= (async () => {
    const r = await fetch(`assets/snd/${id}.mp3`); if (!r.ok) throw 0;
    const data = await r.arrayBuffer();
    const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
    return new Promise((ok, no) => { c.decodeAudioData(data, ok, no); });
  })().catch(() => { delete clips[id]; return null; });
}
/** เล่นหนึ่งรอบ ถ้ากดซ้ำจะเริ่มใหม่ · onStart ถูกเรียกตอนเสียงเริ่มจริง */
export async function playSound(id, onStart) {
  if (document.hidden) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume?.();
    stopSound(); const me = now = ctx.createBufferSource(), buf = await loadSound(id);
    if (!buf || now !== me) return;
    me.buffer = buf; me.connect(ctx.destination); me.start(); onStart?.();
  } catch { /* เครื่องไม่รองรับ */ }
}
export function stopSound() { try { now?.stop(); } catch { /* ยังไม่ได้เริ่ม */ } now = null; }

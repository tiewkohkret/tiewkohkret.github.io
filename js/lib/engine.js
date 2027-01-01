// เสียงเครื่องยนต์ของฉากซ้อนฮาร์เลย์ ตัดต่อจากเสียงที่อัดจริง (ที่มาอยู่ในหน้าเกี่ยวกับ)
// ใช้ Web Audio เพื่อให้เสียงตรงจังหวะยกล้อ เบราว์เซอร์ให้เล่นได้หลังผู้ใช้แตะหน้าจอแล้วเท่านั้น
let ctx = null, clip = null, now = null;

/** โหลดไว้ก่อน แตะแล้วจะได้ดังทันที */
export function loadEngine() {
  return clip ||= (async () => {
    const data = await (await fetch('assets/snd/harley.mp3')).arrayBuffer();
    const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
    return new Promise((ok, no) => { c.decodeAudioData(data, ok, no); });
  })().catch(() => { clip = null; return null; });
}
/** เล่นหนึ่งรอบ ถ้ากดซ้ำจะเริ่มใหม่ */
export async function engineSound() {
  if (document.hidden) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume?.();
    stopEngine(); const me = now = ctx.createBufferSource(), buf = await loadEngine();
    if (!buf || now !== me) return;
    me.buffer = buf; me.connect(ctx.destination); me.start();
  } catch { /* เครื่องไม่รองรับ */ }
}
export function stopEngine() { try { now?.stop(); } catch { /* ยังไม่ได้เริ่ม */ } now = null; }

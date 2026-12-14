// ตัวช่วยจัดการ DOM แบบเบา ๆ (ไม่ใช้เฟรมเวิร์ก)
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** ป้องกัน XSS — ใช้กับข้อความที่ผู้ใช้กรอกทุกครั้ง */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** แปลง HTML string เป็น element ตัวแรก */
export function el(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html.trim();
  return tpl.content.firstElementChild;
}

/** event delegation: on(root, 'click', '[data-act]', fn) */
export function on(root, type, sel, fn) {
  root.addEventListener(type, (e) => {
    const target = e.target.closest(sel);
    if (target && root.contains(target)) fn(e, target);
  });
}

export function formData(form) {
  const fd = new FormData(form);
  const out = {};
  for (const [k, v] of fd.entries()) {
    if (k in out) out[k] = [].concat(out[k], v); else out[k] = v;
  }
  return out;
}

export async function download(filename, text, type = 'text/plain') {
  // บน claude.ai ใช้ระบบดาวน์โหลดของแพลตฟอร์ม (ลิงก์ดาวน์โหลดปกติถูกบล็อกในกรอบหน้าเว็บ)
  try {
    const dl = window.claude?.use ? await window.claude.use('downloads') : null;
    if (dl) { await dl.save({ filename, data: new Blob([text], { type }) }); return; }
  } catch (e) { console.warn('download', e); return; }
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

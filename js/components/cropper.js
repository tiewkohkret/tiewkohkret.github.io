// ปรับรูปเอง: ลากเพื่อเลื่อน ซูมด้วยแถบเลื่อนหรือสองนิ้ว แล้วตัดเป็นสัดส่วนเดียวกับสไลด์หน้าแรก
import { t } from '../i18n/index.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { openModal } from './modal.js';

/** เปิดหน้าต่างปรับรูป คืนค่า dataURL ที่ตัดแล้ว หรือ null ถ้ายกเลิก */
export function openCropper(src, { aspect = 16 / 10, outW = 1280, quality = 0.78 } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const wrap = document.createElement('div');
    wrap.className = 'crop';
    wrap.innerHTML = `<p class="hint">${esc(t('crop.hint'))}</p>
      <div class="crop__frame" style="aspect-ratio:${aspect}"><img alt="" draggable="false"><div class="crop__grid" aria-hidden="true"></div></div>
      <label class="crop__zoom">${icon('search', 16)}<input type="range" min="1" max="4" step="0.01" value="1" aria-label="${esc(t('crop.zoom'))}"></label>
      <div class="form-actions"><button type="button" class="btn btn--outline" data-reset>${icon('refresh-cw', 16)}${esc(t('crop.reset'))}</button>
        <button type="button" class="btn btn--primary" data-ok>${icon('check', 18)}${esc(t('crop.use'))}</button></div>`;
    const m = openModal({ title: t('crop.title'), body: wrap, wide: true, onClose: () => { if (!done) resolve(null); } });
    const frame = wrap.querySelector('.crop__frame'), img = wrap.querySelector('img'), zoomEl = wrap.querySelector('input[type=range]');
    let iw = 0, ih = 0, z = 1, x = 0, y = 0;
    const F = () => frame.getBoundingClientRect();
    const base = () => { const f = F(); return Math.max(f.width / iw, f.height / ih); };
    const clamp = () => {
      const f = F(), s = base() * z, w = iw * s, h = ih * s;
      x = Math.min(0, Math.max(f.width - w, x)); y = Math.min(0, Math.max(f.height - h, y));
    };
    const paint = () => { clamp(); const s = base() * z; img.style.width = `${iw * s}px`; img.style.height = `${ih * s}px`; img.style.transform = `translate(${x}px, ${y}px)`; };
    const center = () => { const f = F(), s = base() * z; x = (f.width - iw * s) / 2; y = (f.height - ih * s) / 2; paint(); };
    // ซูมโดยให้จุดที่กำหนด (กลางกรอบ หรือกลางสองนิ้ว) อยู่ที่เดิม
    const zoomTo = (nz, cx, cy) => {
      nz = Math.min(4, Math.max(1, nz));
      const f = F(); if (cx == null) { cx = f.width / 2; cy = f.height / 2; }
      const s0 = base() * z, s1 = base() * nz;
      x = cx - (cx - x) * (s1 / s0); y = cy - (cy - y) * (s1 / s0); z = nz; zoomEl.value = String(z); paint();
    };
    img.onload = () => { iw = img.naturalWidth; ih = img.naturalHeight; requestAnimationFrame(center); };
    img.src = src;

    const pts = new Map(); let pinch = null;
    frame.addEventListener('pointerdown', (e) => { frame.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z }; } e.preventDefault(); });
    frame.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 1) { x += e.clientX - p.x; y += e.clientY - p.y; paint(); }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()], f = F();
        zoomTo(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2 - f.left, (a.y + b.y) / 2 - f.top);
      }
    });
    const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
    frame.addEventListener('pointerup', up); frame.addEventListener('pointercancel', up);
    frame.addEventListener('wheel', (e) => { e.preventDefault(); const f = F(); zoomTo(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - f.left, e.clientY - f.top); }, { passive: false });
    zoomEl.addEventListener('input', () => zoomTo(+zoomEl.value));
    wrap.querySelector('[data-reset]').addEventListener('click', () => { z = 1; zoomEl.value = '1'; center(); });
    wrap.querySelector('[data-ok]').addEventListener('click', () => {
      if (!iw) return;
      const f = F(), s = base() * z, outH = Math.round(outW / aspect);
      const c = document.createElement('canvas'); c.width = outW; c.height = outH;
      const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, -x / s, -y / s, f.width / s, f.height / s, 0, 0, outW, outH);
      done = true; resolve(c.toDataURL('image/jpeg', quality)); m.close();
    });
  });
}

import { t } from '../i18n/index.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/** หน้าต่างโต้ตอบที่เข้าถึงได้ด้วยคีย์บอร์ด (ใช้ <dialog>) */
export function openModal({ title, body, wide = false, onClose }) {
  const root = document.getElementById('modal-root');
  const dlg = document.createElement('dialog');
  dlg.className = 'modal' + (wide ? ' modal--wide' : '');
  dlg.setAttribute('aria-labelledby', 'modal-title');
  dlg.innerHTML = `<div class="modal__head"><h2 id="modal-title">${esc(title)}</h2>
    <button type="button" class="btn btn--ghost btn--icon" data-close aria-label="${esc(t('c.close'))}">${icon('x', 22)}</button></div>
    <div class="modal__body"></div>`;
  const bodyEl = dlg.querySelector('.modal__body');
  if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.appendChild(body);
  root.appendChild(dlg);
  const close = () => { dlg.close(); };
  // ปิดหน้าต่างเองเมื่อผู้ใช้ไปหน้าอื่น (เช่น กดย้อนกลับ) ไม่ให้ค้างทับหน้าใหม่
  const pathOf = () => location.hash.split('?')[0];
  const openedAt = pathOf();
  const onNav = () => { if (pathOf() !== openedAt && dlg.open) close(); };
  window.addEventListener('hashchange', onNav);
  dlg.addEventListener('close', () => { window.removeEventListener('hashchange', onNav); dlg.remove(); onClose?.(); });
  dlg.querySelector('[data-close]').addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.showModal();
  return { el: dlg, body: bodyEl, close };
}

export function confirmDialog(message, { title, ok, danger = true } = {}) {
  return new Promise((resolve) => {
    const m = openModal({ title: title || t('c.delete'), body: `<p>${esc(message)}</p>
      <div class="form-actions"><button type="button" class="btn btn--outline" data-no>${esc(t('c.cancel'))}</button>
      <button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-yes>${esc(ok || t('c.delete'))}</button></div>`, onClose: () => resolve(false) });
    m.body.querySelector('[data-no]').onclick = () => m.close();
    m.body.querySelector('[data-yes]').onclick = () => { resolve(true); m.close(); };
  });
}

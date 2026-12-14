// ส่วนประกอบแบบฟอร์มที่ใช้ร่วมกัน
import { t } from '../i18n/index.js';
import { storageNoteKey } from '../data/cloud.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { resizeImage } from '../lib/photo.js';
import { toast } from '../lib/toast.js';
import { USER_GROUPS } from '../data/categories.js';

export const req = () => `<span class="req" aria-hidden="true">*</span>`;
export const opt = () => `<span class="opt">(${esc(t('c.optional'))})</span>`;

export function field(label, control, { required = false, hint = '', id } = {}) {
  return `<div class="field"><label ${id ? `for="${id}"` : ''}>${esc(label)} ${required ? req() : opt()}</label>${control}${hint ? `<p class="hint">${esc(hint)}</p>` : ''}</div>`;
}

export function radioCards(name, options, { checked, required = true } = {}) {
  return `<div class="radio-cards" role="radiogroup">${options.map((o) => `<label class="radio-card" ${o.style ? `style="${o.style}"` : ''}>
    <input type="radio" name="${name}" value="${esc(o.value)}" ${o.value === checked ? 'checked' : ''} ${required ? 'required' : ''}>
    <span class="radio-card__in">${o.lead || ''}<span><strong>${esc(o.label)}</strong>${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</span></span></label>`).join('')}</div>`;
}

export function roleSelect(name = 'role', selected = 'resident') {
  return `<div class="seg seg--wrap">${USER_GROUPS.map((g) => `<label><input type="radio" name="${name}" value="${g}" ${g === selected ? 'checked' : ''} required><span>${esc(t('role.' + g))}</span></label>`).join('')}</div>`;
}

/** ช่องแนบรูป 1 รูป พร้อมพรีวิว — คืนค่า getter */
export function photoInput(container, name = 'photo') {
  container.innerHTML = `<div class="photo-in">
    <label class="btn btn--outline">${icon('camera', 18)}<span>${esc(t('c.attachPhoto'))}</span>
      <input type="file" accept="image/*" class="sr-only" data-photo="${name}"></label>
    <div class="photo-in__preview" hidden><img alt=""><button type="button" class="btn btn--sm btn--ghost" data-remove>${icon('x', 16)}${esc(t('c.removePhoto'))}</button></div>
    <p class="hint">${esc(t('c.photoHint'))}</p></div>`;
  let value = null;
  const input = container.querySelector('input');
  const prev = container.querySelector('.photo-in__preview');
  input.addEventListener('change', async () => {
    const f = input.files[0]; if (!f) return;
    try {
      value = await resizeImage(f);
      prev.hidden = false; prev.querySelector('img').src = value;
    } catch { toast('ไม่สามารถอ่านไฟล์รูปได้ / Could not read image', 'error'); }
  });
  container.querySelector('[data-remove]').addEventListener('click', () => { value = null; input.value = ''; prev.hidden = true; });
  return { get: () => value };
}

/** ค่าเริ่มต้นของ datetime-local = เวลาปัจจุบัน (ตามเขตเวลาเครื่อง) */
export function nowLocalInput() {
  const d = new Date(); d.setSeconds(0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function successPanel({ title, message, ticket, actions = '' }) {
  return `<div class="success">
    <div class="success__ic">${icon('circle-check', 40)}</div>
    <h2>${esc(title)}</h2><p>${esc(message)}</p>
    ${ticket ? `<p class="ticket">${esc(t('c.ticket'))}: <b class="mono">${esc(ticket)}</b></p>` : ''}
    <p class="small muted">${esc(t(storageNoteKey()))}</p>
    <div class="action-row center">${actions}</div></div>`;
}

/** ตรวจช่องจำเป็น + โฟกัสช่องแรกที่ผิด */
export function validate(form) {
  if (form.checkValidity()) return true;
  form.reportValidity();
  toast(t('c.requiredMsg'), 'warn');
  return false;
}

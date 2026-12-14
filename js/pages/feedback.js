// ความคิดเห็นต่อเว็บไซต์: อยากให้เว็บมีฟังก์ชันอะไร ใช้งานแล้วติดตรงไหน พิมพ์มาได้เลย
// ไม่แสดงต่อสาธารณะ — เห็นเฉพาะผู้ส่ง (บนอุปกรณ์นี้) และทีมผู้ดูแล
import { t, fmtDateTime, getLang } from '../i18n/index.js';
import { storageNoteKey } from '../data/cloud.js';
import { store, userPrefs } from '../data/store.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { toast } from '../lib/toast.js';
import { pageHead } from '../components/ui.js';
import { field, radioCards, roleSelect, successPanel, validate } from '../components/forms.js';

export const FB_TYPES = ['feature', 'problem', 'info', 'praise', 'other'];
export const FB_TYPE_IC = { feature: 'lightbulb', problem: 'bug', info: 'info', praise: 'heart', other: 'message-circle' };
export const FB_STATUS = ['received', 'reviewing', 'planned', 'done', 'declined'];
export const FB_PAGES = ['all', 'home', 'map', 'place', 'explore', 'guide', 'report', 'other'];
export const FB_FACES = ['frown', 'annoyed', 'meh', 'smile', 'laugh'];

// หน้าที่ผู้ใช้เพิ่งเปิดก่อนมาหน้านี้ → เลือกให้อัตโนมัติ
const ROUTE_TO_PAGE = { '': 'home', map: 'map', place: 'place', explore: 'explore', route: 'explore', guide: 'guide', report: 'report', voice: 'report', edit: 'place', add: 'report', my: 'other', about: 'other' };

export function fbStatusBadge(s) {
  const tone = { received: '', reviewing: 'badge--stale', planned: 'badge--plan', done: 'badge--fresh', declined: 'badge--expired' }[s] || '';
  return `<span class="badge ${tone}">${esc(t('fb.status.' + s))}</span>`;
}

const deviceKind = () => (matchMedia('(max-width: 760px)').matches ? 'mobile' : matchMedia('(max-width: 1100px)').matches ? 'tablet' : 'desktop');

function mineList() {
  const mineIds = new Set(userPrefs.get().mine.filter((m) => m.kind === 'feedback').map((m) => m.id));
  const list = store.feedback().filter((f) => mineIds.has(f.id));
  if (!list.length) return '';
  return `<section class="card"><h2 class="h-sm">${icon('clipboard-list', 18)} ${esc(t('fb.mine'))}</h2>
    <ul class="sub-list">${list.map((f) => `<li class="sub-row"><div>
      <small class="muted">${icon(FB_TYPE_IC[f.type] || 'message-circle', 12)} ${esc(t('fb.type.' + f.type))} · ${esc(fmtDateTime(f.createdAt))}</small>
      <p class="fb-text">${esc(f.text)}</p><div class="badges">${fbStatusBadge(f.status)}</div>
      ${f.adminNote ? `<p class="admin-note">${icon('message-square-heart', 14)} <b>${esc(t('fb.reply'))}:</b> ${esc(f.adminNote)}</p>` : ''}
    </div></li>`).join('')}</ul></section>`;
}

export function render(root, { query = {} } = {}) {
  const from = FB_PAGES.includes(query.from) ? query.from : ROUTE_TO_PAGE[query.from] || 'all';
  const type = FB_TYPES.includes(query.type) ? query.type : 'feature';
  root.innerHTML = `<div class="page narrow">
    ${pageHead(t('fb.title'), t('fb.lead'))}
    <p class="notice">${icon('shield-check', 16)} ${esc(t('fb.privacy'))}</p>

    <section class="card anchor" id="fb-form-wrap">
      <form id="fbf" class="form" novalidate>
        ${field(t('fb.typeQ'), radioCards('type', FB_TYPES.map((v) => ({ value: v, label: t('fb.type.' + v), hint: t('fb.typeHint.' + v), lead: `<span class="rc-ic">${icon(FB_TYPE_IC[v], 20)}</span>` })), { checked: type }), { required: true })}
        <p class="small fb-info-hint" ${type === 'info' ? '' : 'hidden'}>${icon('info', 14)} ${esc(t('fb.infoHint'))} <a href="#/map">${esc(t('nav.map'))}</a></p>
        ${field(t('fb.textQ'), `<textarea id="fbt" name="text" rows="5" maxlength="1500" required placeholder="${esc(t('fb.ph.' + type))}"></textarea><small class="muted"><span id="fbn">0</span>/1500</small>`, { required: true, id: 'fbt' })}
        ${field(t('fb.pageQ'), `<select id="fbp" name="page">${FB_PAGES.map((p) => `<option value="${p}" ${p === from ? 'selected' : ''}>${esc(t('fb.page.' + p))}</option>`).join('')}</select>`, { id: 'fbp' })}
        <fieldset class="field fb-rate"><legend>${esc(t('fb.rateQ'))} <span class="opt">(${esc(t('c.optional'))})</span></legend>
          <div class="faces" role="radiogroup">${FB_FACES.map((f, i) => `<label class="face" title="${esc(t('fb.rate.' + (i + 1)))}">
            <input type="radio" name="rating" value="${i + 1}"><span>${icon(f, 30)}<small>${esc(t('fb.rate.' + (i + 1)))}</small></span></label>`).join('')}</div></fieldset>
        ${field(t('voice.who'), roleSelect('group', 'tourist'))}
        <details class="disclose"><summary>${icon('send', 16)} ${esc(t('fb.contactQ'))}</summary>
          <div class="grid-2">
            ${field(t('c.name'), `<input id="fbnm" name="name" maxlength="60" autocomplete="name">`, { id: 'fbnm' })}
            ${field(t('fb.contact'), `<input id="fbc" name="contact" maxlength="80" placeholder="${esc(t('fb.contactPh'))}">`, { id: 'fbc' })}
          </div>
          <p class="small muted">${icon('lock', 12)} ${esc(t('fb.contactPrivate'))}</p>
        </details>
        <p class="small muted">${esc(t('fb.deviceNote'))} · ${esc(t(storageNoteKey()))}</p>
        <div class="form-actions"><button type="submit" class="btn btn--primary btn--lg">${icon('send', 18)}${esc(t('fb.send'))}</button></div>
      </form>
    </section>
    <div id="fb-mine">${mineList()}</div>
    <p class="small muted center">${esc(t('fb.alsoVoice'))} <a href="#/voice">${esc(t('voice.title'))}</a></p>
  </div>`;

  const form = root.querySelector('#fbf');
  const ta = form.querySelector('#fbt');
  ta.addEventListener('input', () => { root.querySelector('#fbn').textContent = ta.value.length; });
  form.addEventListener('change', (e) => {
    if (e.target.name !== 'type') return;
    ta.placeholder = t('fb.ph.' + e.target.value);
    root.querySelector('.fb-info-hint').hidden = e.target.value !== 'info';
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!ta.value.trim()) ta.value = '';
    if (!validate(form)) return;
    const fd = new FormData(form);
    const name = (fd.get('name') || '').trim(); const contact = (fd.get('contact') || '').trim();
    try {
      const rec = store.addFeedback({
        type: fd.get('type'), text: fd.get('text').trim(), page: fd.get('page'), rating: Number(fd.get('rating')) || null,
        group: fd.get('group') || 'tourist', device: deviceKind(), lang: getLang(),
        reporter: name || contact ? { role: fd.get('group') || 'tourist', name, contact } : null,
      });
      userPrefs.addMine('feedback', rec.id);
      root.querySelector('#fb-form-wrap').innerHTML = successPanel({ title: t('fb.thanks'), message: t('fb.done'), ticket: rec.id,
        actions: `<a class="btn btn--outline" href="#/feedback?again=${Date.now()}">${icon('plus', 16)}${esc(t('fb.again'))}</a><a class="btn btn--ghost" href="#/">${esc(t('c.goHome'))}</a>` });
      root.querySelector('#fb-mine').innerHTML = mineList();
      root.querySelector('#fb-form-wrap').scrollIntoView({ block: 'start' });
      toast(t('c.sent'), 'ok');
    } catch { /* พื้นที่เก็บในเครื่องเต็ม */ }
  });
}

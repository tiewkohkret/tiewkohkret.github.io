// ของฉัน: สถานที่ที่บันทึก + ติดตามสถานะรายการที่ส่ง + ส่วนสำหรับเจ้าของร้าน
import { t, tl, fmtDateTime } from '../i18n/index.js';
import { store, userPrefs } from '../data/store.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { fbStatusBadge } from './feedback.js';
import { COSTUMES, costumeFor, closet } from '../lib/story.js';
import { ongSvg } from '../components/ong.js';

// ตู้เสื้อผ้าน้องโอ่งอ่าง: ชุดที่ได้จากการทำภารกิจจบแต่ละเส้นทาง
function closetSection() {
  const have = closet();
  const routes = store.routes().filter((r) => r.published !== false);
  const rows = Object.keys(COSTUMES).map((k) => {
    const from = routes.find((r) => costumeFor(r) === k);
    if (!from && !have.includes(k)) return '';
    const got = have.includes(k);
    return `<li class="closet__item${got ? ' is-got' : ''}"><span class="closet__emo">${icon(got ? COSTUMES[k].ic : 'lock', got ? 22 : 18)}</span>
      <span><b>${esc(tl(COSTUMES[k].name))}</b><small>${got ? '' : esc(t('story.locked')) + ' · '}${from ? `<a href="#/route/${esc(from.id)}">${esc(t('story.from', { r: tl(from.name) }))}</a>` : ''}</small></span></li>`;
  }).join('');
  return `<section class="anchor closet" id="closet"><h2>${esc(t('story.closet'))}</h2>
    <div class="closet__box"><div class="closet__ong">${ongSvg({ size: 110, yay: have.length > 0, wear: have })}</div>
      <div><p class="muted small">${esc(t('story.closetSub'))}</p><ul class="closet__list">${rows}</ul></div></div></section>`;
}
import { pageHead, placeRow, reqStatusBadge, wasteStatusBadge, verifyBadge, voiceStatusBadge, floodLevelChip } from '../components/ui.js';

function subRow(m) {
  const db = store.db;
  let rec, title = '', status = '', extra = '';
  if (m.kind === 'edit') { rec = db.editRequests.find((x) => x.id === m.id); if (rec) { title = `${tl(store.place(rec.placeId)?.name)} · ${t('edit.f.' + rec.field)}`; status = reqStatusBadge(rec.status); } }
  if (m.kind === 'add') { rec = db.placeRequests.find((x) => x.id === m.id); if (rec) { title = rec.placeName; status = reqStatusBadge(rec.status); } }
  if (m.kind === 'flood') { rec = db.floodReports.find((x) => x.id === m.id); if (rec) { title = t('flood.pass.' + rec.passability); status = floodLevelChip(rec.level) + verifyBadge(rec.verify); } }
  if (m.kind === 'waste') { rec = db.wasteReports.find((x) => x.id === m.id); if (rec) { title = `${t('waste.type.' + rec.type)} · ${t('waste.amount.' + rec.amount)}`; status = wasteStatusBadge(rec.status); } }
  if (m.kind === 'voice') { rec = db.voices.find((x) => x.id === m.id); if (rec) { title = tl(rec.title); status = `<span class="badge">${esc(t('voice.mod.' + rec.moderation))}</span>` + voiceStatusBadge(rec.status); } }
  if (m.kind === 'feedback') { rec = store.feedback().find((x) => x.id === m.id); if (rec) { title = rec.text.length > 80 ? rec.text.slice(0, 80) + '…' : rec.text; status = fbStatusBadge(rec.status); } }
  if (!rec) return '';
  if (rec.status === 'rejected' && rec.reason) extra = `<p class="small"><b>${esc(t('req.reason'))}:</b> ${esc(rec.reason)}</p>`;
  if (rec.adminNote) extra += `<p class="admin-note">${icon(m.kind === 'feedback' ? 'message-square-heart' : 'info', 14)} ${m.kind === 'feedback' ? `<b>${esc(t('fb.reply'))}:</b> ` : ''}${esc(rec.adminNote)}</p>`;
  return `<li class="sub-row"><div><small class="muted">${esc(t('my.kind.' + m.kind))} · <span class="mono">${esc(m.id)}</span> · ${esc(fmtDateTime(rec.createdAt))}</small>
    <strong>${esc(title)}</strong><div class="badges">${status}</div>${extra}</div></li>`;
}

export function render(root) {
  const prefs = userPrefs.get();
  const saved = prefs.saved.map((id) => store.place(id)).filter(Boolean);
  const subs = prefs.mine.map(subRow).filter(Boolean);
  const places = store.places().filter((p) => !['bin', 'toilet'].includes(p.category));
  root.innerHTML = `<div class="page narrow">
    ${pageHead(t('my.title'), t('my.deviceNote'))}
    ${closetSection()}
    <section><h2>${icon('bookmark', 20)} ${esc(t('my.saved'))}</h2>
      ${saved.length ? `<div class="place-list">${saved.map((p) => placeRow(p)).join('')}</div>` : `<p class="muted">${esc(t('my.noSaved'))}</p>`}</section>
    <section><h2>${icon('clipboard-list', 20)} ${esc(t('my.submissions'))}</h2>
      ${subs.length ? `<ul class="sub-list">${subs.join('')}</ul>` : `<p class="muted">${esc(t('my.noSubs'))}</p>`}</section>
    <a class="fb-cta" href="#/feedback?from=my">${icon('message-square-heart', 26)}
      <span><b>${esc(t('fb.ctaTitle'))}</b><small>${esc(t('fb.ctaSub'))}</small></span>${icon('chevron-right', 18)}</a>
    <section class="card">
      <h2>${icon('store', 20)} ${esc(t('my.ownerTitle'))}</h2>
      <p>${esc(t('my.ownerLead'))}</p>
      <label class="sr-only" for="owner-q">${esc(t('c.search'))}</label>
      <input id="owner-q" type="search" placeholder="${esc(t('map.searchPh'))}">
      <div class="place-list" id="owner-list"></div>
      <div class="action-row"><a class="btn btn--outline" href="#/add?as=owner">${icon('plus', 18)}${esc(t('report.addPlace'))}</a></div>
    </section>
  </div>`;
  const list = root.querySelector('#owner-list');
  const draw = (q = '') => {
    const ql = q.toLowerCase();
    const res = q ? places.filter((p) => [p.name.th, p.name.en, p.name.zh].some((s) => s?.toLowerCase().includes(ql))).slice(0, 8) : [];
    list.innerHTML = res.map((p) => placeRow(p)).join('');
  };
  root.querySelector('#owner-q').addEventListener('input', (e) => draw(e.target.value.trim()));
  on(root, 'click', '[data-place]', (e, b) => { location.hash = `#/place/${b.dataset.place}`; });
}

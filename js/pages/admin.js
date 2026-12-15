// ระบบผู้ดูแล (Admin Dashboard) — อยู่ในเว็บไซต์เดียวกัน เข้าสู่ระบบด้วยบัญชีที่ได้รับสิทธิ์
// บนเว็บไซต์สาธารณะ (Firebase) สิทธิ์บังคับที่เซิร์ฟเวอร์ด้วย firestore.rules
import { CONFIG } from '../config.js';
import { cloud, storageNoteKey, visitStats } from '../data/cloud.js';
import { session, authKind, needsSetup, canSetup, setupOwner, login, logout, lockedForMs, isOwnerSession, listAccounts, addAccount, setAccountActive, removeAccount, changeMyPassword, resetPassword, MIN_LEN } from '../lib/adminAuth.js';
import { t, tl, fmtDateTime, timeAgo, LANGS } from '../i18n/index.js';
import { STRINGS } from '../i18n/strings.js';
import { store } from '../data/store.js';
import { CATEGORIES, FLOOD_LEVELS, PASSABILITY, WASTE_STATUS, VOICE_CATEGORIES, VOICE_STATUS, USER_GROUPS, ACCESS_STATUS, REQUEST_STATUS, getCategory } from '../data/categories.js';
import { esc, on, download } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { freshness } from '../lib/reports.js';
import { toast } from '../lib/toast.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { locationPicker } from '../components/map.js';
import { FB_TYPES, FB_TYPE_IC, FB_STATUS, FB_FACES, fbStatusBadge } from './feedback.js';
import { catBadge, floodLevelChip, verifyBadge, freshnessBadge, wasteStatusBadge, reqStatusBadge, voiceStatusBadge, demoBadge } from '../components/ui.js';
import { resizeImage } from '../lib/photo.js';
import { openCropper } from '../components/cropper.js';
import qrcode from '../lib/qrcode.js';
import { isEvent, eventStatus, fmtRange } from '../lib/events.js';

const TABS = [
  ['overview', 'bar-chart-3'], ['places', 'map-pin'], ['requests', 'clipboard-list'], ['flood', 'waves'], ['waste', 'trash-2'],
  ['voice', 'message-circle'], ['feedback', 'message-square-heart'], ['routes', 'route'], ['news', 'megaphone'], ['slides', 'image'], ['i18n', 'languages'], ['stats', 'chart-column'], ['qr', 'qr-code'], ['system', 'settings'],
];
// เข้าหน้าผู้ดูแลด้วยรหัสผ่านอย่างเดียว (เจ้าของเว็บตั้งไว้ เก็บเป็นค่าแฮช)
// หมายเหตุ: บนเว็บไซต์ การ "บันทึกเข้าระบบกลาง" ยังตรวจสิทธิ์ที่เซิร์ฟเวอร์อีกชั้น — บัญชีที่มีสิทธิ์แก้ไข
// (เจ้าของเว็บ หรือคนที่เจ้าของแชร์ให้เป็นผู้แก้ไข) จึงจะบันทึกได้ บัญชีอื่นเข้าดูได้แต่บันทึกไม่ได้
const isAuthed = () => !!session();
const readOnlyCloud = () => cloud.mode === 'cloud' && !cloud.isAdmin;
const whoName = () => { const s = session(); return s ? [s.name, s.agency].filter(Boolean).join(' · ') : t('admin.cloudWho'); };
const rerender = () => window.dispatchEvent(new Event('app:rerender'));
const langs = LANGS.map((l) => l.code);

// ── ตัวช่วยแบบฟอร์มหลายภาษา ──
const tri = (label, key, obj = {}, { area = false, rows = 2 } = {}) => `<fieldset class="tri"><legend>${esc(label)}</legend>
  ${LANGS.map((l) => `<label><span class="tri__lang">${l.short}</span>${area
    ? `<textarea name="${key}.${l.code}" rows="${rows}" lang="${l.html}">${esc(obj?.[l.code] || '')}</textarea>`
    : `<input name="${key}.${l.code}" value="${esc(obj?.[l.code] || '')}" lang="${l.html}">`}</label>`).join('')}</fieldset>`;
const readTri = (fd, key) => Object.fromEntries(langs.map((l) => [l, (fd.get(`${key}.${l}`) || '').trim()]));
const triLines = (label, key, arr = []) => tri(label, key, Object.fromEntries(langs.map((l) => [l, (arr || []).map((x) => x?.[l] || '').join('\n')])), { area: true, rows: 3 });
const readTriLines = (fd, key) => {
  const cols = Object.fromEntries(langs.map((l) => [l, (fd.get(`${key}.${l}`) || '').split('\n').map((s) => s.trim())]));
  const n = Math.max(...langs.map((l) => cols[l].filter(Boolean).length ? cols[l].length : 0));
  const out = [];
  for (let i = 0; i < n; i++) { const o = Object.fromEntries(langs.map((l) => [l, cols[l][i] || ''])); if (o.th || o.en || o.zh) out.push(o); }
  return out;
};
const nullIfEmpty = (o) => (o.th || o.en || o.zh ? o : null);
const missingLangs = (o) => (o && typeof o === 'object' ? langs.filter((l) => !o[l]) : []);

function csv(rows) {
  const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return '﻿' + rows.map((r) => r.map(escCsv).join(',')).join('\r\n');
}
const reporterBox = (r) => r ? `<p class="private">${icon('lock', 14)} <b>${esc(t('admin.reporter'))}:</b> ${esc(r.name || '-')} · ${esc(t('role.' + r.role))} · ${esc(r.contact || '-')}</p>` : '';
const selectOpts = (list, cur, lab) => list.map((v) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(lab(v))}</option>`).join('');
const BAD_WORDS = ['ควาย', 'เหี้ย', 'สัส', 'fuck', 'shit', 'idiot', '傻'];
const looksBad = (v) => BAD_WORDS.some((w) => (tl(v.title) + ' ' + tl(v.detail)).toLowerCase().includes(w));

function bars(items) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return `<ul class="bars">${items.map((i) => `<li><span class="bars__label">${esc(i.label)}</span>
    <span class="bars__track" aria-hidden="true"><span class="bars__fill" style="width:${(i.value / max) * 100}%"></span></span>
    <b class="bars__val">${i.value}</b></li>`).join('')}</ul>`;
}

export function render(root, { params, query }) {
  if (cloud.mode === 'connecting') {
    root.innerHTML = `<div class="page narrow"><div class="card login"><p>${icon('loader', 20)} ${esc(t('admin.connecting'))}</p></div></div>`;
    const h = () => rerender(); window.addEventListener('cloud:status', h, { once: true });
    return () => window.removeEventListener('cloud:status', h);
  }
  if (!isAuthed()) return renderGate(root);
  const tab = TABS.some(([k]) => k === params[0]) ? params[0] : 'overview';
  root.innerHTML = `<div class="admin">
    <aside class="admin__nav" aria-label="${esc(t('nav.admin'))}">
      <div class="admin__who">${icon('shield-check', 18)}<span>${esc(whoName())}</span></div>
      <nav>${TABS.map(([k, ic]) => `<a href="#/admin/${k}" class="${k === tab ? 'is-on' : ''}" ${k === tab ? 'aria-current="page"' : ''}>${icon(ic, 18)}<span>${esc(t('admin.tab.' + k))}</span>${badgeCount(k)}</a>`).join('')}</nav>
      <button type="button" class="btn btn--ghost btn--sm" data-act="logout">${icon('log-out', 16)}${esc(t('admin.signOut'))}</button>
    </aside>
    <section class="admin__main">${tab !== 'overview' ? `<a class="admin-back" href="#/admin">${icon('chevron-left', 18)}${esc(t('admin.menuTitle'))}</a>` : ''}<div id="admin-ro"></div><div id="admin-main"></div></section>
  </div>`;
  if (readOnlyCloud()) root.querySelector('#admin-ro').innerHTML = `<p class="notice notice--demo">${icon('info', 16)} ${esc(t('admin.readOnly'))}</p>`;
  on(root, 'click', '[data-act="logout"]', async () => { await logout(); toast(t('admin.signedOut'), 'ok'); location.hash = '#/'; });
  const main = root.querySelector('#admin-main');
  const view = VIEWS[tab];
  return view(main, query);
}

function badgeCount(k) {
  const db = store.db;
  const n = {
    requests: db.editRequests.filter((r) => ['pending', 'reviewing'].includes(r.status)).length + db.placeRequests.filter((r) => ['pending', 'reviewing'].includes(r.status)).length,
    flood: db.floodReports.filter((r) => r.verify === 'unverified' && freshness('flood', r) !== 'expired').length,
    waste: db.wasteReports.filter((r) => r.status === 'pending').length,
    voice: db.voices.filter((v) => v.moderation === 'pending').length,
    feedback: store.feedback().filter((f) => f.status === 'received').length,
  }[k];
  return n ? `<span class="count">${n}</span>` : '';
}

// ── ประตูเข้าหน้าผู้ดูแล: ตั้งค่าเจ้าของระบบครั้งแรก / เข้าสู่ระบบด้วยบัญชีของตัวเอง ──
const card = (inner) => `<div class="page narrow"><div class="card login">${inner}</div></div>`;
const isEmailMode = () => authKind() === 'firebase';

function renderGate(root) {
  if (authKind() === 'disabled') {
    root.innerHTML = card(`<h1>${icon('lock', 24)} ${esc(t('admin.login'))}</h1><p>${esc(t('admin.noBackend'))}</p>
      <a class="btn btn--outline" href="#/">${esc(t('c.goHome'))}</a>`);
    return;
  }
  root.innerHTML = card(`<p>${icon('loader', 20)} ${esc(t('admin.connecting'))}</p>`);
  let alive = true;
  needsSetup().then((need) => {
    if (!alive) return;
    if (need) return canSetup() ? renderSetup(root) : renderUnset(root);
    renderLogin(root);
  }).catch(() => alive && renderLogin(root));
  return () => { alive = false; };
}

function renderUnset(root) {
  root.innerHTML = card(`<h1>${icon('lock', 24)} ${esc(t('admin.login'))}</h1><p>${esc(t('admin.pwUnset'))}</p>
    <a class="btn btn--outline" href="#/">${esc(t('c.goHome'))}</a>`);
}

const loginField = (id) => isEmailMode()
  ? `<div class="field"><label for="${id}">${esc(t('admin.email'))}</label><input id="${id}" name="login" type="email" autocomplete="username" required></div>`
  : `<div class="field"><label for="${id}">${esc(t('admin.username'))}</label><input id="${id}" name="login" autocomplete="username" required autocapitalize="off" spellcheck="false"></div>`;

function renderSetup(root) {
  root.innerHTML = card(`
    <h1>${icon('key-round', 24)} ${esc(t('admin.setupTitle'))}</h1>
    <p class="muted">${esc(t('admin.setupHelp'))}</p>
    <form id="setup" class="form">
      <div class="field"><label for="sn">${esc(t('admin.fullName'))}</label><input id="sn" name="name" required autocomplete="name"></div>
      <div class="field"><label for="sa">${esc(t('admin.agency'))}</label><input id="sa" name="agency" required placeholder="${esc(t('admin.agencyPh'))}"></div>
      ${loginField('sl')}
      <div class="field"><label for="sp">${esc(t('admin.newPass'))}</label><input id="sp" name="p" type="password" minlength="${MIN_LEN}" required autocomplete="new-password"><small class="muted">${esc(t('admin.pwRule', { n: MIN_LEN }))}</small></div>
      <div class="field"><label for="sp2">${esc(t('admin.confirmPass'))}</label><input id="sp2" name="p2" type="password" minlength="${MIN_LEN}" required autocomplete="new-password"></div>
      <button class="btn btn--primary btn--lg" type="submit">${icon('shield-check', 18)}${esc(t('admin.createOwner'))}</button>
    </form>`);
  root.querySelector('#setup').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const p = fd.get('p');
    if (p.length < MIN_LEN) return toast(t('admin.pwRule', { n: MIN_LEN }), 'error');
    if (p !== fd.get('p2')) return toast(t('admin.pwMismatch'), 'error');
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      await setupOwner({ name: fd.get('name').trim(), agency: fd.get('agency').trim(), login: fd.get('login').trim(), password: p });
      toast(t('admin.pwSet'), 'ok'); rerender();
    } catch (err) { btn.disabled = false; toast(authError(err), 'error', 6000); }
  });
}

function authError(err) {
  const c = String(err?.code || err?.message || '');
  if (c.includes('email-already-in-use') || c.includes('exists')) return t('admin.errExists');
  if (c.includes('invalid-email')) return t('admin.errEmail');
  if (c.includes('weak-password') || c.includes('short')) return t('admin.pwRule', { n: MIN_LEN });
  if (c.includes('permission')) return t('admin.errPerm');
  return t('c.cloudFail');
}

function renderLogin(root) {
  root.innerHTML = card(`
    <h1>${icon('lock', 24)} ${esc(t('admin.login'))}</h1>
    <p class="muted">${esc(t('admin.loginHelp'))}</p>
    <form id="login" class="form">
      ${loginField('au')}
      <div class="field"><label for="ap">${esc(t('admin.pass'))}</label><input id="ap" name="p" type="password" autocomplete="current-password" required></div>
      <button class="btn btn--primary btn--lg" type="submit">${icon('log-in', 18)}${esc(t('admin.signIn'))}</button>
    </form>
    ${isEmailMode() ? `<button type="button" class="btn btn--ghost btn--sm" data-act="forgot">${esc(t('admin.forgot'))}</button>` : ''}
    <p class="notice">${icon('shield-check', 16)} ${esc(t('admin.staffOnly'))}</p>`);
  const form = root.querySelector('#login');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const btn = form.querySelector('button'); btn.disabled = true;
    const res = await login(fd.get('login'), fd.get('p'));
    btn.disabled = false;
    if (res === 'ok') { rerender(); return; }
    if (res === 'locked') { toast(t('admin.locked', { n: Math.ceil(lockedForMs() / 60000) }), 'error', 6000); return; }
    if (res === 'denied') { toast(t('admin.denied'), 'error', 6000); return; }
    toast(t('admin.bad'), 'error');
  });
  on(root, 'click', '[data-act="forgot"]', async () => {
    const email = form.querySelector('#au').value.trim();
    if (!email) { toast(t('admin.forgotNeedEmail'), 'warn'); form.querySelector('#au').focus(); return; }
    try { await resetPassword(email); } catch { /* ไม่บอกว่ามีบัญชีหรือไม่ */ }
    toast(t('admin.forgotSent'), 'ok', 6000);
  });
}

// ═════════ ภาพรวม ═════════
function viewOverview(main) {
  const db = store.db;
  const pendReq = db.editRequests.filter((r) => r.status === 'pending').length + db.placeRequests.filter((r) => r.status === 'pending').length;
  const openReports = db.floodReports.filter((r) => !['rejected', 'resolved'].includes(r.verify) && freshness('flood', r) !== 'expired').length
    + db.wasteReports.filter((r) => r.status !== 'resolved').length;
  const kpi = (n, k, href, ic) => `<a class="kpi" href="${href}">${icon(ic, 22)}<b>${n}</b><span>${esc(t(k))}</span></a>`;
  const work = [
    ['requests', db.editRequests.filter((r) => r.status === 'pending').length + db.placeRequests.filter((r) => r.status === 'pending').length, 'admin.tab.requests'],
    ['flood', db.floodReports.filter((r) => r.verify === 'unverified' && freshness('flood', r) !== 'expired').length, 'admin.tab.flood'],
    ['waste', db.wasteReports.filter((r) => r.status === 'pending').length, 'admin.tab.waste'],
    ['voice', db.voices.filter((v) => v.moderation === 'pending').length, 'admin.tab.voice'],
    ['feedback', store.feedback().filter((f) => f.status === 'received').length, 'admin.tab.feedback'],
  ];
  const MENU = [
    ['menu.g.work', [['requests', 'clipboard-list', 'clay'], ['flood', 'waves', 'river'], ['waste', 'trash-2', 'green'], ['voice', 'message-circle', 'clay'], ['feedback', 'message-square-heart', 'clay']]],
    ['menu.g.site', [['slides', 'image', 'river'], ['news', 'megaphone', 'clay'], ['places', 'map-pin', 'clay'], ['routes', 'route', 'green'], ['i18n', 'languages', 'clay']]],
    ['menu.g.tools', [['stats', 'chart-column', 'clay'], ['qr', 'qr-code', 'clay'], ['system', 'settings', 'clay']]],
  ];
  main.innerHTML = `<h1>${esc(t('admin.menuTitle'))}</h1>
    <div class="kpis kpis--sm">
      ${kpi(store.places().length, 'admin.countPlaces', '#/admin/places', 'map-pin')}
      ${kpi(pendReq, 'admin.countReq', '#/admin/requests', 'clipboard-list')}
      ${kpi(openReports, 'admin.countReports', '#/admin/flood', 'triangle-alert')}
      ${kpi(db.voices.length, 'admin.countVoice', '#/admin/voice', 'message-circle')}
    </div>
    ${MENU.map(([g, items]) => `<section class="amenu"><h2 class="amenu__h">${esc(t(g))}</h2>
      ${items.map(([k, ic, tone]) => `<a class="amenu__item" href="#/admin/${k}"><span class="amenu__ic amenu__ic--${tone}">${icon(ic, 22)}</span>
        <span class="amenu__txt"><strong>${esc(t('admin.tab.' + k))}</strong><small>${esc(t('menu.d.' + k))}</small></span>${badgeCount(k)}${icon('chevron-right', 18, 'muted')}</a>`).join('')}
    </section>`).join('')}
    <details class="card amenu__recent"><summary>${esc(t('admin.recent'))}</summary>
      <ul class="audit">${db.audit.slice(0, 10).map((a) => `<li><small class="muted">${esc(timeAgo(a.at))}</small> ${esc(a.action)}</li>`).join('') || `<li class="muted">${esc(t('c.empty'))}</li>`}</ul></details>
    <p class="notice">${icon('info', 16)} ${esc(t(storageNoteKey()))}</p>`;
}

// ═════════ สถานที่และร้านค้า ═════════
function viewPlaces(main, query) {
  let q = query.q || '', cat = '';
  main.innerHTML = `<div class="admin-head"><h1>${esc(t('admin.tab.places'))}</h1>
    <button type="button" class="btn btn--primary" data-act="new">${icon('plus', 18)}${esc(t('admin.newPlace'))}</button></div>
    <div class="toolbar"><input type="search" id="pq" placeholder="${esc(t('map.searchPh'))}" value="${esc(q)}" aria-label="${esc(t('c.search'))}">
      <select id="pc" aria-label="${esc(t('add.category'))}"><option value="">${esc(t('c.all'))}</option>${CATEGORIES.map((c) => `<option value="${c.id}">${esc(t('cat.' + c.id))}</option>`).join('')}</select></div>
    <div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('c.name'))}</th><th>${esc(t('add.category'))}</th><th>${esc(t('c.status'))}</th><th class="num">${esc(t('admin.views'))}</th><th><span class="sr-only">actions</span></th></tr></thead><tbody id="ptb"></tbody></table></div>`;
  const tb = main.querySelector('#ptb');
  const draw = () => {
    const ql = q.toLowerCase();
    const list = store.places({ includeHidden: true }).filter((p) => (!cat || p.category === cat) && (!q || langs.some((l) => p.name?.[l]?.toLowerCase().includes(ql))));
    tb.innerHTML = list.map((p) => `<tr>
      <td><strong>${esc(tl(p.name))}</strong>${missingLangs(p.name).length ? ` <span class="badge badge--stale">${esc(t('admin.missing'))}: ${missingLangs(p.name).join(', ').toUpperCase()}</span>` : ''}</td>
      <td>${catBadge(p.category)}</td>
      <td><div class="badges">${p.published ? `<span class="badge badge--v-verified">${esc(t('admin.published'))}</span>` : `<span class="badge badge--stale">${esc(t('admin.hidden'))}</span>`}
        ${p.demo ? demoBadge() : ''}${p.featured ? `<span class="badge">${icon('star', 12)}</span>` : ''}${p.hiddenGem ? `<span class="badge badge--gem">${icon('sparkles', 12)}</span>` : ''}
        ${p.coordStatus === 'verified' ? `<span class="badge badge--v-verified">${icon('map-pin', 12)}✓</span>` : `<span class="badge">${icon('map-pin', 12)}~</span>`}</div></td>
      <td class="num" title="${esc(t('admin.viewStats'))}">${icon('eye', 14)} ${store.db.stats.placeViews[p.id] || 0}</td>
      <td class="row-actions">
        <button type="button" class="btn btn--sm btn--outline" data-edit="${esc(p.id)}">${icon('pencil', 14)}${esc(t('c.edit'))}</button>
        <button type="button" class="btn btn--sm btn--ghost" data-toggle="${esc(p.id)}">${icon(p.published ? 'eye-off' : 'eye', 14)}${esc(t(p.published ? 'admin.unpublish' : 'admin.publish'))}</button>
        <a class="btn btn--sm btn--ghost" href="#/place/${esc(p.id)}">${icon('external-link', 14)}</a>
        <button type="button" class="btn btn--sm btn--ghost danger" data-del="${esc(p.id)}" aria-label="${esc(t('c.delete'))}">${icon('trash', 14)}</button></td></tr>`).join('')
      || `<tr><td colspan="5" class="muted">${esc(t('c.empty'))}</td></tr>`;
  };
  draw();
  main.querySelector('#pq').addEventListener('input', (e) => { q = e.target.value.trim(); draw(); });
  main.querySelector('#pc').addEventListener('change', (e) => { cat = e.target.value; draw(); });
  on(main, 'click', '[data-act="new"]', () => placeEditor(null, draw));
  on(main, 'click', '[data-edit]', (e, b) => placeEditor(store.place(b.dataset.edit), draw));
  on(main, 'click', '[data-toggle]', (e, b) => { const p = store.place(b.dataset.toggle); store.upsertPlace({ ...p, published: !p.published }); draw(); });
  on(main, 'click', '[data-del]', async (e, b) => { if (await confirmDialog(t('admin.confirmDelete'))) { store.deletePlace(b.dataset.del); draw(); } });
  if (query.edit) placeEditor(store.place(query.edit), draw);
}

function placeEditor(p, done) {
  const isNew = !p;
  p = p || { category: 'attraction', access: 'unknown', popularity: 2, visitMinutes: 20, published: false, coordStatus: 'approx', infoStatus: 'unverified', contact: {} };
  const c = p.contact || {};
  const form = document.createElement('form');
  form.className = 'form editor';
  form.innerHTML = `
    <p class="hint">${esc(t('admin.translateHint'))}</p>
    ${tri(t('c.name'), 'name', p.name)}
    <div class="grid-2">
      <div class="field"><label for="pe-cat">${esc(t('add.category'))}</label><select id="pe-cat" name="category">${selectOpts(CATEGORIES.map((x) => x.id), p.category, (v) => t('cat.' + v))}</select></div>
      <div class="field"><label for="pe-acc">${esc(t('place.access'))}</label><select id="pe-acc" name="access">${selectOpts(ACCESS_STATUS, p.access, (v) => t('access.' + v))}</select></div>
      <div class="field"><label for="pe-pop">${esc(t('admin.popularity'))}</label><select id="pe-pop" name="popularity">${selectOpts(['1', '2', '3'], String(p.popularity), (v) => v)}</select></div>
      <div class="field"><label for="pe-vm">${esc(t('admin.visitMinutes'))}</label><input id="pe-vm" name="visitMinutes" type="number" min="0" max="480" value="${esc(p.visitMinutes ?? 20)}"></div>
    </div>
    ${tri(t('admin.summary'), 'summary', p.summary)}
    ${tri(t('admin.description'), 'description', p.description, { area: true })}
    ${tri(t('admin.historyField'), 'history', p.history, { area: true })}
    ${triLines(t('admin.productsField'), 'products', p.products)}
    ${triLines(t('admin.activitiesField'), 'activities', p.activities)}
    ${tri(t('place.hours'), 'hours', p.hours)}
    ${tri(t('place.price'), 'price', p.price)}
    <div class="grid-3">
      <div class="field"><label for="pe-ph">${esc(t('admin.phone'))}</label><input id="pe-ph" name="phone" value="${esc(c.phone || '')}" inputmode="tel"></div>
      <div class="field"><label for="pe-ln">${esc(t('admin.line'))}</label><input id="pe-ln" name="line" value="${esc(c.line || '')}"></div>
      <div class="field"><label for="pe-fb">${esc(t('admin.facebook'))}</label><input id="pe-fb" name="facebook" value="${esc(c.facebook || '')}" type="url"></div>
    </div>
    ${tri(t('admin.sourceField'), 'source', p.source)}
    <div class="field"><label>${esc(t('admin.photos'))}</label><p class="hint">${esc(t('admin.photosHint'))}</p>
      <div class="pe-photos" id="pe-photos"></div>
      <label class="btn btn--outline" id="pe-addph">${icon('camera', 18)}<span>${esc(t('admin.addPhotos'))}</span>
        <input type="file" accept="image/*" multiple class="sr-only" id="pe-phin"></label></div>
    <div class="field"><label for="pe-cr">${esc(t('admin.photoCredit'))}</label><input id="pe-cr" name="photoCredit" maxlength="120" value="${esc(p.photoCredit || '')}"></div>
    <div class="field"><label>${esc(t('c.location'))}</label><p class="hint">${esc(t('admin.pickCoord'))}</p><div id="pe-pick"></div></div>
    <div class="checks">
      ${[['published', 'admin.published', p.published], ['featured', 'admin.featured', p.featured], ['hiddenGem', 'admin.hiddenGem', p.hiddenGem],
        ['coordVerified', 'admin.coordVerified', p.coordStatus === 'verified'], ['infoVerified', 'admin.infoVerified', p.infoStatus === 'verified'], ['demo', 'admin.isDemo', p.demo]]
        .map(([n, k, v]) => `<label class="check"><input type="checkbox" name="${n}" ${v ? 'checked' : ''}><span>${esc(t(k))}</span></label>`).join('')}
    </div>
    <div class="form-actions sticky-actions"><button type="button" class="btn btn--outline" data-cancel>${esc(t('c.cancel'))}</button>
      <button type="submit" class="btn btn--primary">${icon('check', 18)}${esc(t('c.save'))}</button></div>`;
  const m = openModal({ title: t(isNew ? 'admin.newPlace' : 'admin.editPlace'), body: form, wide: true });
  const picker = locationPicker(form.querySelector('#pe-pick'), { initial: p.lat ? p : null, context: store.places().filter((x) => x.id !== p.id) });
  form.querySelector('[data-cancel]').onclick = () => m.close();
  // รูปภาพ: ย่อขนาดในเครื่องแล้วเก็บในเอกสารของสถานที่ (รวมกันต้องไม่เกินขนาดเอกสารของฐานข้อมูล)
  let photos = [...(p.photos || [])];
  const MAX_PHOTOS = 4, MAX_CHARS = 850000;
  const phBox = form.querySelector('#pe-photos'), phIn = form.querySelector('#pe-phin');
  const drawPhotos = () => {
    phBox.innerHTML = photos.map((src, i) => `<figure class="pe-photo${i === 0 ? ' pe-photo--main' : ''}"><img src="${esc(src)}" alt="">
      <div class="pe-photo__acts">${i ? `<button type="button" class="btn btn--sm btn--ghost" data-main="${i}">${icon('star', 14)}${esc(t('admin.makeMain'))}</button>` : ''}
      <button type="button" class="btn btn--sm btn--ghost" data-rm="${i}" aria-label="${esc(t('c.removePhoto'))}">${icon('trash-2', 14)}</button></div></figure>`).join('');
    form.querySelector('#pe-addph').hidden = photos.length >= MAX_PHOTOS;
  };
  drawPhotos();
  phBox.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]'), mn = e.target.closest('[data-main]');
    if (rm) { photos.splice(+rm.dataset.rm, 1); drawPhotos(); }
    if (mn) { const [x] = photos.splice(+mn.dataset.main, 1); photos.unshift(x); drawPhotos(); }
  });
  phIn.addEventListener('change', async () => {
    for (const f of [...phIn.files]) {
      if (photos.length >= MAX_PHOTOS) { toast(t('admin.photosMax'), 'warn'); break; }
      try {
        const src = await resizeImage(f, 1000, 0.7);
        if (photos.join('').length + src.length > MAX_CHARS) { toast(t('admin.photosTooBig'), 'warn'); break; }
        photos.push(src);
      } catch { toast('ไม่สามารถอ่านไฟล์รูปได้ / Could not read image', 'error'); }
    }
    phIn.value = ''; drawPhotos();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = readTri(fd, 'name');
    const loc = picker.get();
    if (!name.th) { toast(t('admin.field.nameTh') + ' — ' + t('c.required'), 'warn'); return; }
    if (!loc) { toast(t('c.noPin'), 'warn'); return; }
    store.upsertPlace({
      ...p, name, category: fd.get('category'), access: fd.get('access'), popularity: +fd.get('popularity'), visitMinutes: +fd.get('visitMinutes') || 0,
      summary: readTri(fd, 'summary'), description: readTri(fd, 'description'), history: nullIfEmpty(readTri(fd, 'history')),
      products: readTriLines(fd, 'products'), activities: readTriLines(fd, 'activities'),
      hours: nullIfEmpty(readTri(fd, 'hours')), price: nullIfEmpty(readTri(fd, 'price')), source: readTri(fd, 'source'),
      contact: { phone: fd.get('phone').trim(), line: fd.get('line').trim(), facebook: fd.get('facebook').trim() },
      lat: loc.lat, lng: loc.lng, published: fd.get('published') === 'on', featured: fd.get('featured') === 'on', hiddenGem: fd.get('hiddenGem') === 'on',
      coordStatus: fd.get('coordVerified') === 'on' ? 'verified' : 'approx', infoStatus: fd.get('infoVerified') === 'on' ? 'verified' : 'unverified',
      demo: fd.get('demo') === 'on', photos, photoCredit: fd.get('photoCredit').trim(),
    });
    toast(t('c.saved'), 'ok'); m.close(); done?.();
  });
}

// ═════════ คำขอแก้ไข / เพิ่มสถานที่ ═════════
const APPLY = {
  name: (p, r) => ({ name: { th: r.newValue, en: '', zh: '' } }),
  hours: (p, r) => ({ hours: { th: r.newValue, en: '', zh: '' } }),
  price: (p, r) => ({ price: { th: r.newValue, en: '', zh: '' } }),
  description: (p, r) => ({ description: { th: r.newValue, en: '', zh: '' } }),
  history: (p, r) => ({ history: { th: r.newValue, en: '', zh: '' } }),
  products: (p, r) => ({ products: r.newValue.split(/[,\n]/).map((s) => s.trim()).filter(Boolean).map((s) => ({ th: s, en: '', zh: '' })) }),
  location: (p, r) => (r.location ? { lat: r.location.lat, lng: r.location.lng, coordStatus: 'approx' } : null),
  closed: () => ({ access: 'closed' }),
};

function askReason() {
  return new Promise((resolve) => {
    const m = openModal({ title: t('admin.reject'), body: `<form class="form"><div class="field"><label for="rr">${esc(t('admin.rejectReason'))} <span class="req">*</span></label>
      <textarea id="rr" name="reason" rows="3" required></textarea></div><div class="form-actions"><button class="btn btn--danger" type="submit">${esc(t('admin.reject'))}</button></div></form>`,
    onClose: () => resolve(null) });
    m.body.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const v = e.target.reason.value.trim(); if (!v) return; resolve(v); m.close(); });
  });
}

function viewRequests(main) {
  let filter = 'open';
  const draw = () => {
    const keep = (r) => filter === 'all' || (filter === 'open' ? ['pending', 'reviewing'].includes(r.status) : r.status === filter);
    const edits = store.editRequests().filter(keep);
    const adds = store.placeRequests().filter(keep);
    main.innerHTML = `<h1>${esc(t('admin.tab.requests'))}</h1>
      <div class="toolbar"><select id="rf" aria-label="${esc(t('c.status'))}">
        <option value="open" ${filter === 'open' ? 'selected' : ''}>${esc(t('req.status.pending'))} / ${esc(t('req.status.reviewing'))}</option>
        <option value="all" ${filter === 'all' ? 'selected' : ''}>${esc(t('admin.filterAll'))}</option>
        ${REQUEST_STATUS.map((s) => `<option value="${s}" ${filter === s ? 'selected' : ''}>${esc(t('req.status.' + s))}</option>`).join('')}</select></div>
      <h2 class="h-sm">${esc(t('edit.title'))} (${edits.length})</h2>
      <div class="card-grid">${edits.map((r) => {
        const p = store.place(r.placeId);
        const canApply = APPLY[r.field] && (r.field !== 'location' || r.location);
        return `<article class="admin-card">
          <div class="badges">${reqStatusBadge(r.status)}<span class="mono small">${esc(r.id)}</span></div>
          <h3>${esc(tl(p?.name) || r.placeId)} · ${esc(t('edit.f.' + r.field))}</h3>
          <dl class="facts"><dt>${esc(t('edit.old'))}</dt><dd>${esc(r.oldValue || '-')}</dd><dt>${esc(t('edit.new'))}</dt><dd><b>${esc(r.newValue)}</b></dd>
            <dt>${esc(t('edit.why'))}</dt><dd>${esc(r.why)}</dd></dl>
          ${r.evidence ? `<img class="review-img" src="${r.evidence}" alt="">` : ''}
          ${reporterBox(r.reporter)}
          <p class="small muted">${esc(fmtDateTime(r.createdAt))}</p>
          ${r.reason ? `<p class="small"><b>${esc(t('req.reason'))}:</b> ${esc(r.reason)}</p>` : ''}
          ${['pending', 'reviewing'].includes(r.status) ? `<div class="action-row">
            ${r.status === 'pending' ? `<button type="button" class="btn btn--sm btn--outline" data-er="review" data-id="${r.id}">${esc(t('admin.startReview'))}</button>` : ''}
            ${canApply ? `<button type="button" class="btn btn--sm btn--primary" data-er="apply" data-id="${r.id}">${icon('check', 14)}${esc(t('admin.approveApply'))}</button>` : ''}
            <button type="button" class="btn btn--sm ${canApply ? 'btn--outline' : 'btn--primary'}" data-er="approve" data-id="${r.id}">${esc(t('admin.approve'))}</button>
            <button type="button" class="btn btn--sm btn--danger" data-er="reject" data-id="${r.id}">${esc(t('admin.reject'))}</button>
            ${p ? `<a class="btn btn--sm btn--ghost" href="#/admin/places?edit=${esc(p.id)}">${icon('pencil', 14)}${esc(t('admin.editPlace'))}</a>` : ''}
          </div>${canApply ? '' : `<p class="hint">${esc(t('admin.notApplicable'))}</p>`}` : ''}
        </article>`;
      }).join('') || `<p class="muted">${esc(t('c.empty'))}</p>`}</div>
      <h2 class="h-sm">${esc(t('add.title'))} (${adds.length})</h2>
      <div class="card-grid">${adds.map((r) => `<article class="admin-card">
          <div class="badges">${reqStatusBadge(r.status)}<span class="mono small">${esc(r.id)}</span></div>
          <h3>${esc(r.placeName)}</h3>${catBadge(r.category)}
          <dl class="facts"><dt>${esc(t('add.desc'))}</dt><dd>${esc(r.desc)}</dd><dt>${esc(t('add.products'))}</dt><dd>${esc(r.products || '-')}</dd>
            <dt>${esc(t('add.hours'))}</dt><dd>${esc(r.hours || '-')}</dd><dt>${esc(t('place.contact'))}</dt><dd>${esc(r.placeContact || '-')}</dd>
            <dt>${esc(t('c.location'))}</dt><dd class="mono">${r.lat}, ${r.lng}</dd></dl>
          ${r.photo ? `<img class="review-img" src="${r.photo}" alt="">` : ''}
          ${reporterBox(r.reporter)}
          ${['pending', 'reviewing'].includes(r.status) ? `<p class="notice">${icon('phone', 16)} ${esc(t('admin.ownerCheck'))}</p>` : ''}
          ${r.reason ? `<p class="small"><b>${esc(t('req.reason'))}:</b> ${esc(r.reason)}</p>` : ''}
          ${['pending', 'reviewing'].includes(r.status) ? `<div class="action-row">
            ${r.status === 'pending' ? `<button type="button" class="btn btn--sm btn--outline" data-ar="review" data-id="${r.id}">${esc(t('admin.startReview'))}</button>` : ''}
            <button type="button" class="btn btn--sm btn--primary" data-ar="approve" data-id="${r.id}">${icon('check', 14)}${esc(t('admin.approve'))}</button>
            <button type="button" class="btn btn--sm btn--danger" data-ar="reject" data-id="${r.id}">${esc(t('admin.reject'))}</button></div>` : ''}
          ${r.createdPlaceId ? `<a class="btn btn--sm btn--ghost" href="#/admin/places?edit=${esc(r.createdPlaceId)}">${icon('pencil', 14)}${esc(t('admin.editPlace'))}</a>` : ''}
        </article>`).join('') || `<p class="muted">${esc(t('c.empty'))}</p>`}</div>`;
    main.querySelector('#rf').addEventListener('change', (e) => { filter = e.target.value; draw(); });
  };
  draw();
  on(main, 'click', '[data-er]', async (e, b) => {
    const r = store.editRequests().find((x) => x.id === b.dataset.id); const act = b.dataset.er;
    if (act === 'review') store.updateEditRequest(r.id, { status: 'reviewing' });
    if (act === 'approve') store.updateEditRequest(r.id, { status: 'approved' });
    if (act === 'apply') {
      const p = store.place(r.placeId); const patch = APPLY[r.field]?.(p, r);
      if (p && patch) { store.upsertPlace({ ...p, ...patch }); toast(t('admin.applied'), 'ok'); }
      store.updateEditRequest(r.id, { status: 'approved' });
    }
    if (act === 'reject') { const reason = await askReason(); if (!reason) return; store.updateEditRequest(r.id, { status: 'rejected', reason }); }
    draw();
  });
  on(main, 'click', '[data-ar]', async (e, b) => {
    const r = store.placeRequests().find((x) => x.id === b.dataset.id); const act = b.dataset.ar;
    if (act === 'review') store.updatePlaceRequest(r.id, { status: 'reviewing' });
    if (act === 'approve') {
      // สร้างสถานที่แบบซ่อนไว้ก่อน ให้ผู้ดูแลตรวจพิกัด แปลภาษา แล้วจึงกดเผยแพร่
      const T = (s) => (s ? { th: s, en: '', zh: '' } : null);
      const np = store.upsertPlace({
        name: T(r.placeName), category: r.category, lat: r.lat, lng: r.lng, summary: T(r.desc.slice(0, 120)), description: T(r.desc),
        history: null, products: r.products ? r.products.split(/[,\n]/).map((s) => T(s.trim())).filter(Boolean) : [], activities: [],
        hours: T(r.hours), price: null, contact: { phone: r.placeContact }, access: 'unknown', coordStatus: 'approx', infoStatus: 'unverified',
        photos: r.photo ? [r.photo] : [], featured: false, hiddenGem: true, popularity: 1, visitMinutes: 20, published: false,
        source: { th: 'ข้อมูลจากคำขอของผู้ใช้ ' + r.id, en: 'From user request ' + r.id, zh: '来自用户请求 ' + r.id },
      });
      store.updatePlaceRequest(r.id, { status: 'approved', createdPlaceId: np.id });
      toast(t('admin.createdPlace'), 'ok', 6000);
    }
    if (act === 'reject') { const reason = await askReason(); if (!reason) return; store.updatePlaceRequest(r.id, { status: 'rejected', reason }); }
    draw();
  });
}

// ═════════ รายงานน้ำท่วม ═════════
function viewFlood(main) {
  let filter = 'active';
  const draw = () => {
    const list = store.floodReports().filter((r) => filter === 'all' || (filter === 'active' ? freshness('flood', r) !== 'expired' && !['rejected', 'resolved'].includes(r.verify) : r.verify === filter));
    main.innerHTML = `<h1>${esc(t('admin.tab.flood'))}</h1>
      <div class="toolbar"><select id="ff" aria-label="${esc(t('c.status'))}">
        <option value="active" ${filter === 'active' ? 'selected' : ''}>${esc(t('fresh.fresh'))} / ${esc(t('fresh.stale'))}</option>
        <option value="all" ${filter === 'all' ? 'selected' : ''}>${esc(t('admin.filterAll'))}</option>
        ${['unverified', 'verified', 'rejected', 'resolved'].map((s) => `<option value="${s}" ${filter === s ? 'selected' : ''}>${esc(t('flood.verify.' + s))}</option>`).join('')}</select>
        <button type="button" class="btn btn--outline btn--sm" data-act="csv">${icon('download', 16)}${esc(t('admin.export'))}</button></div>
      <p class="hint">${esc(t('flood.safetyNote'))}</p>
      <div class="card-grid">${list.map((r) => `<article class="admin-card">
        <div class="badges">${r.demo ? demoBadge() : ''}${verifyBadge(r.verify)}${freshnessBadge('flood', r)}<span class="mono small">${esc(r.id)}</span></div>
        <div class="grid-2">
          <div class="field"><label>${esc(t('flood.level'))}</label><select data-fl="level" data-id="${r.id}">${selectOpts(FLOOD_LEVELS.map((l) => l.id), r.level, (v) => t('flood.level.' + v))}</select></div>
          <div class="field"><label>${esc(t('flood.pass'))}</label><select data-fl="passability" data-id="${r.id}">${selectOpts(PASSABILITY, r.passability, (v) => t('flood.pass.' + v))}</select></div>
        </div>
        <p class="small">${esc(t('flood.observedAt'))}: ${esc(fmtDateTime(r.observedAt))} (${esc(timeAgo(r.observedAt))}) · <span class="mono">${r.lat}, ${r.lng}</span></p>
        ${r.detail ? `<p>${esc(r.detail)}</p>` : ''}${r.photo ? `<img class="review-img" src="${r.photo}" alt="">` : ''}
        ${reporterBox(r.reporter)}
        <div class="field"><label>${esc(t('admin.note'))}</label><input data-fl="adminNote" data-id="${r.id}" value="${esc(r.adminNote || '')}"></div>
        <div class="action-row">
          <button type="button" class="btn btn--sm btn--primary" data-fv="verified" data-id="${r.id}">${icon('shield-check', 14)}${esc(t('admin.verify'))}</button>
          <button type="button" class="btn btn--sm btn--outline" data-fv="resolved" data-id="${r.id}">${esc(t('admin.markResolved'))}</button>
          <button type="button" class="btn btn--sm btn--danger" data-fv="rejected" data-id="${r.id}">${esc(t('admin.reject'))}</button>
          <a class="btn btn--sm btn--ghost" href="#/map?at=${r.lat},${r.lng}&layers=flood">${icon('map', 14)}</a>
          <button type="button" class="btn btn--sm btn--ghost danger" data-fdel="${r.id}" aria-label="${esc(t('c.delete'))}">${icon('trash', 14)}</button></div>
      </article>`).join('') || `<p class="muted">${esc(t('c.empty'))}</p>`}</div>`;
    main.querySelector('#ff').addEventListener('change', (e) => { filter = e.target.value; draw(); });
  };
  draw();
  on(main, 'change', '[data-fl]', (e, el) => { store.updateFlood(el.dataset.id, { [el.dataset.fl]: el.value.trim() }); toast(t('c.saved'), 'ok', 1500); });
  on(main, 'click', '[data-fv]', (e, b) => { store.updateFlood(b.dataset.id, { verify: b.dataset.fv }); draw(); });
  on(main, 'click', '[data-fdel]', async (e, b) => { if (await confirmDialog(t('admin.confirmDelete'))) { store.deleteFlood(b.dataset.fdel); draw(); } });
  on(main, 'click', '[data-act="csv"]', () => download('flood-reports.csv', csv([
    ['id', 'demo', 'lat', 'lng', 'level', 'passability', 'verify', 'freshness', 'observedAt', 'createdAt', 'detail', 'adminNote'],
    ...store.floodReports().map((r) => [r.id, r.demo ? 1 : 0, r.lat, r.lng, r.level, r.passability, r.verify, freshness('flood', r), r.observedAt, r.createdAt, r.detail, r.adminNote]),
  ]), 'text/csv'));
}

// ═════════ รายงานขยะ ═════════
function viewWaste(main) {
  let filter = '';
  const draw = () => {
    const list = store.wasteReports().filter((r) => !filter || r.status === filter);
    main.innerHTML = `<h1>${esc(t('admin.tab.waste'))}</h1>
      <div class="toolbar"><select id="wf" aria-label="${esc(t('c.status'))}"><option value="">${esc(t('admin.filterAll'))}</option>
        ${WASTE_STATUS.map((s) => `<option value="${s}" ${filter === s ? 'selected' : ''}>${esc(t('waste.status.' + s))}</option>`).join('')}</select>
        <button type="button" class="btn btn--outline btn--sm" data-act="csv">${icon('download', 16)}${esc(t('admin.export'))}</button></div>
      <div class="card-grid">${list.map((r) => `<article class="admin-card">
        <div class="badges">${r.demo ? demoBadge() : ''}${wasteStatusBadge(r.status)}${freshnessBadge('waste', r)}<span class="mono small">${esc(r.id)}</span></div>
        <h3>${esc(t('waste.type.' + r.type))} · ${esc(t('waste.amount.' + r.amount))}</h3>
        <p class="small">${esc(fmtDateTime(r.observedAt))} · <span class="mono">${r.lat}, ${r.lng}</span></p>
        ${r.detail ? `<p>${esc(r.detail)}</p>` : ''}${r.photo ? `<img class="review-img" src="${r.photo}" alt="">` : ''}
        ${reporterBox(r.reporter)}
        <div class="grid-2"><div class="field"><label>${esc(t('c.status'))}</label><select data-wl="status" data-id="${r.id}">${selectOpts(WASTE_STATUS, r.status, (v) => t('waste.status.' + v))}</select></div>
        <div class="field"><label>${esc(t('admin.note'))}</label><input data-wl="adminNote" data-id="${r.id}" value="${esc(r.adminNote || '')}"></div></div>
        <div class="action-row"><a class="btn btn--sm btn--ghost" href="#/map?at=${r.lat},${r.lng}&layers=waste,bins">${icon('map', 14)}${esc(t('c.viewOnMap'))}</a>
          <button type="button" class="btn btn--sm btn--ghost danger" data-wdel="${r.id}" aria-label="${esc(t('c.delete'))}">${icon('trash', 14)}</button></div>
      </article>`).join('') || `<p class="muted">${esc(t('c.empty'))}</p>`}</div>`;
    main.querySelector('#wf').addEventListener('change', (e) => { filter = e.target.value; draw(); });
  };
  draw();
  on(main, 'change', '[data-wl]', (e, el) => { store.updateWaste(el.dataset.id, { [el.dataset.wl]: el.value.trim() }); toast(t('c.saved'), 'ok', 1500); if (el.dataset.wl === 'status') draw(); });
  on(main, 'click', '[data-wdel]', async (e, b) => { if (await confirmDialog(t('admin.confirmDelete'))) { store.deleteWaste(b.dataset.wdel); draw(); } });
  on(main, 'click', '[data-act="csv"]', () => download('waste-reports.csv', csv([
    ['id', 'demo', 'lat', 'lng', 'type', 'amount', 'status', 'observedAt', 'detail', 'adminNote'],
    ...store.wasteReports().map((r) => [r.id, r.demo ? 1 : 0, r.lat, r.lng, r.type, r.amount, r.status, r.observedAt, r.detail, r.adminNote]),
  ]), 'text/csv'));
}

// ═════════ ความคิดเห็นชุมชน ═════════
function viewVoice(main) {
  let mod = 'pending', onlyBad = false;
  const draw = () => {
    const all = store.voices();
    const approved = all.filter((v) => v.moderation === 'approved');
    const byCat = VOICE_CATEGORIES.map((c) => ({ label: t('voice.cat.' + c), value: all.filter((v) => v.category === c).length }));
    const byGroup = USER_GROUPS.map((g) => {
      const mine = all.filter((v) => v.group === g);
      const top = VOICE_CATEGORIES.map((c) => [c, mine.filter((v) => v.category === c).reduce((s, v) => s + 1 + (v.agree || 0), 0)]).sort((a, b) => b[1] - a[1]).filter((x) => x[1]).slice(0, 3);
      return `<tr><th scope="row">${esc(t('role.' + g))}</th><td class="num">${mine.length}</td><td>${top.map(([c]) => esc(t('voice.cat.' + c))).join(', ') || '-'}</td></tr>`;
    }).join('');
    const list = all.filter((v) => (mod === 'all' || v.moderation === mod) && (!onlyBad || looksBad(v)));
    main.innerHTML = `<div class="admin-head"><h1>${esc(t('admin.tab.voice'))}</h1>
      <button type="button" class="btn btn--outline btn--sm" data-act="csv">${icon('download', 16)}${esc(t('admin.export'))}</button></div>
      <div class="two-col">
        <section class="card"><h2 class="h-sm">${esc(t('admin.byCategory'))}</h2>${bars(byCat)}</section>
        <section class="card"><h2 class="h-sm">${esc(t('admin.byGroup'))}</h2>
          <table class="table"><thead><tr><th></th><th class="num">#</th><th>${esc(t('admin.topIdeas'))}</th></tr></thead><tbody>${byGroup}</tbody></table>
          <h3 class="h-sm">${esc(t('admin.topIdeas'))}</h3>
          <ol class="small">${approved.slice().sort((a, b) => b.agree - a.agree).slice(0, 5).map((v) => `<li>${esc(tl(v.title))} — <b>${v.agree}</b> ${esc(t('voice.agree'))}${v.demo ? ' ' + demoBadge() : ''}</li>`).join('')}</ol>
        </section>
      </div>
      <div class="toolbar"><select id="vm" aria-label="${esc(t('admin.moderation'))}">
        ${['pending', 'approved', 'hidden', 'all'].map((s) => `<option value="${s}" ${mod === s ? 'selected' : ''}>${esc(s === 'all' ? t('admin.filterAll') : t('voice.mod.' + s))}</option>`).join('')}</select>
        <label class="check"><input type="checkbox" id="vbad" ${onlyBad ? 'checked' : ''}><span>${esc(t('admin.inappropriate'))}</span></label></div>
      <div class="card-grid">${list.map((v) => `<article class="admin-card ${looksBad(v) ? 'is-flag' : ''}">
        <div class="badges">${v.demo ? demoBadge() : ''}<span class="badge">${esc(t('voice.mod.' + v.moderation))}</span>${voiceStatusBadge(v.status)}${looksBad(v) ? `<span class="badge badge--expired">${icon('triangle-alert', 12)}${esc(t('admin.inappropriate'))}</span>` : ''}</div>
        <h3>${esc(tl(v.title))}</h3><p>${esc(tl(v.detail))}</p>
        ${v.photo ? `<img class="review-img" src="${v.photo}" alt="">` : ''}
        <p class="small muted">${esc(t('role.' + v.group))} · ${esc(v.anonymous ? t('c.anonymous') : v.name)} · ${esc(fmtDateTime(v.createdAt))} · ${icon('thumbs-up', 12)} ${v.agree}</p>
        <div class="grid-2">
          <div class="field"><label>${esc(t('voice.category'))}</label><select data-vl="category" data-id="${v.id}">${selectOpts(VOICE_CATEGORIES, v.category, (c) => t('voice.cat.' + c))}</select></div>
          <div class="field"><label>${esc(t('c.status'))}</label><select data-vl="status" data-id="${v.id}">${selectOpts(VOICE_STATUS, v.status, (s) => t('voice.status.' + s))}</select></div></div>
        <div class="field"><label>${esc(t('admin.note'))}</label><input data-vl="adminNote" data-id="${v.id}" value="${esc(v.adminNote || '')}"></div>
        <div class="action-row">
          ${v.moderation !== 'approved' ? `<button type="button" class="btn btn--sm btn--primary" data-vm="approved" data-id="${v.id}">${icon('check', 14)}${esc(t('admin.publish'))}</button>` : ''}
          ${v.moderation !== 'hidden' ? `<button type="button" class="btn btn--sm btn--outline" data-vm="hidden" data-id="${v.id}">${icon('eye-off', 14)}${esc(t('admin.unpublish'))}</button>` : ''}
          <button type="button" class="btn btn--sm btn--ghost danger" data-vdel="${v.id}" aria-label="${esc(t('c.delete'))}">${icon('trash', 14)}</button></div>
      </article>`).join('') || `<p class="muted">${esc(t('c.empty'))}</p>`}</div>`;
    main.querySelector('#vm').addEventListener('change', (e) => { mod = e.target.value; draw(); });
    main.querySelector('#vbad').addEventListener('change', (e) => { onlyBad = e.target.checked; draw(); });
  };
  draw();
  on(main, 'change', '[data-vl]', (e, el) => { store.updateVoice(el.dataset.id, { [el.dataset.vl]: el.value.trim() }); toast(t('c.saved'), 'ok', 1500); });
  on(main, 'click', '[data-vm]', (e, b) => { store.updateVoice(b.dataset.id, { moderation: b.dataset.vm }); draw(); });
  on(main, 'click', '[data-vdel]', async (e, b) => { if (await confirmDialog(t('admin.confirmDelete'))) { store.deleteVoice(b.dataset.vdel); draw(); } });
  on(main, 'click', '[data-act="csv"]', () => download('community-voice.csv', csv([
    ['id', 'demo', 'group', 'category', 'title', 'detail', 'agree', 'moderation', 'status', 'createdAt', 'lat', 'lng', 'adminNote'],
    ...store.voices().map((v) => [v.id, v.demo ? 1 : 0, v.group, v.category, tl(v.title), tl(v.detail), v.agree, v.moderation, v.status, v.createdAt, v.lat ?? '', v.lng ?? '', v.adminNote]),
  ]), 'text/csv'));
}

// ═════════ ความคิดเห็นต่อเว็บไซต์ ═════════
function viewFeedback(main) {
  let type = '', status = 'open';
  const draw = () => {
    const all = store.feedback();
    const rated = all.filter((f) => f.rating);
    const avg = rated.length ? (rated.reduce((s, f) => s + f.rating, 0) / rated.length) : 0;
    const list = all.filter((f) => (!type || f.type === type) && (status === 'all' || (status === 'open' ? !['done', 'declined'].includes(f.status) : f.status === status)));
    const face = (n) => (n ? `<span class="fb-face" title="${esc(t('fb.rate.' + n))}">${icon(FB_FACES[n - 1], 18)} ${esc(t('fb.rate.' + n))}</span>` : '');
    main.innerHTML = `<div class="admin-head"><h1>${esc(t('admin.tab.feedback'))}</h1>
      <button type="button" class="btn btn--outline btn--sm" data-act="csv">${icon('download', 16)}${esc(t('admin.export'))}</button></div>
      <p class="notice">${icon('shield-check', 16)} ${esc(t('admin.fbPrivate'))}</p>
      <div class="kpis">
        <div class="kpi">${icon('message-square-heart', 22)}<b>${all.length}</b><span>${esc(t('admin.fbTotal'))}</span></div>
        <div class="kpi">${icon('sparkles', 22)}<b>${all.filter((f) => f.status === 'received').length}</b><span>${esc(t('admin.fbNew'))}</span></div>
        <div class="kpi">${icon('lightbulb', 22)}<b>${all.filter((f) => f.type === 'feature').length}</b><span>${esc(t('admin.fbFeature'))}</span></div>
        <div class="kpi">${icon(avg ? FB_FACES[Math.round(avg) - 1] : 'meh', 22)}<b>${avg ? avg.toFixed(1) + '/5' : '-'}</b><span>${esc(t('admin.fbAvg'))} (${rated.length})</span></div>
      </div>
      <section class="card"><h2 class="h-sm">${esc(t('admin.fbType'))}</h2>${bars(FB_TYPES.map((x) => ({ label: t('fb.type.' + x), value: all.filter((f) => f.type === x).length })))}</section>
      <div class="toolbar">
        <select id="fbty" aria-label="${esc(t('admin.fbType'))}"><option value="">${esc(t('admin.filterAll'))}</option>${FB_TYPES.map((x) => `<option value="${x}" ${type === x ? 'selected' : ''}>${esc(t('fb.type.' + x))}</option>`).join('')}</select>
        <select id="fbst" aria-label="${esc(t('c.status'))}">${['open', ...FB_STATUS, 'all'].map((x) => `<option value="${x}" ${status === x ? 'selected' : ''}>${esc(x === 'all' ? t('admin.filterAll') : x === 'open' ? t('fb.status.received') + ' + ' + t('fb.status.reviewing') + ' + ' + t('fb.status.planned') : t('fb.status.' + x))}</option>`).join('')}</select>
      </div>
      <div class="card-grid">${list.map((f) => `<article class="admin-card">
        <div class="badges"><span class="badge">${icon(FB_TYPE_IC[f.type] || 'message-circle', 12)} ${esc(t('fb.type.' + f.type))}</span>${fbStatusBadge(f.status)}</div>
        <p class="fb-text">${esc(f.text)}</p>
        <p class="small muted">${esc(t('fb.page.' + (f.page || 'all')))} · ${esc(t('role.' + (f.group || 'tourist')))} · ${esc(t('device.' + (f.device || 'mobile')))} · ${esc((f.lang || '').toUpperCase())} · ${esc(fmtDateTime(f.createdAt))}</p>
        ${face(f.rating)}
        ${f.reporter && (f.reporter.name || f.reporter.contact) ? `<p class="small">${icon('lock', 12)} ${esc(f.reporter.name || '')} ${f.reporter.contact ? '· <span class="mono">' + esc(f.reporter.contact) + '</span>' : ''}</p>` : ''}
        <div class="field"><label>${esc(t('c.status'))}</label><select data-fl="status" data-id="${f.id}">${selectOpts(FB_STATUS, f.status, (x) => t('fb.status.' + x))}</select></div>
        <div class="field"><label>${esc(t('fb.reply'))}</label><textarea rows="2" data-fl="adminNote" data-id="${f.id}" maxlength="600">${esc(f.adminNote || '')}</textarea><small class="muted">${esc(t('admin.fbReplyHint'))}</small></div>
        <div class="action-row"><button type="button" class="btn btn--sm btn--ghost danger" data-fdel="${f.id}" aria-label="${esc(t('c.delete'))}">${icon('trash', 14)}</button></div>
      </article>`).join('') || `<p class="muted">${esc(t('c.empty'))}</p>`}</div>`;
    main.querySelector('#fbty').addEventListener('change', (e) => { type = e.target.value; draw(); });
    main.querySelector('#fbst').addEventListener('change', (e) => { status = e.target.value; draw(); });
  };
  draw();
  on(main, 'change', '[data-fl]', (e, el) => { store.updateFeedback(el.dataset.id, { [el.dataset.fl]: el.value.trim() }); toast(t('c.saved'), 'ok', 1500); });
  on(main, 'click', '[data-fdel]', async (e, b) => { if (await confirmDialog(t('admin.confirmDelete'))) { store.deleteFeedback(b.dataset.fdel); draw(); } });
  on(main, 'click', '[data-act="csv"]', () => download('website-feedback.csv', csv([
    ['id', 'type', 'status', 'text', 'page', 'rating', 'group', 'device', 'lang', 'createdAt', 'reply'],
    ...store.feedback().map((f) => [f.id, f.type, f.status, f.text, f.page, f.rating ?? '', f.group, f.device, f.lang, f.createdAt, f.adminNote || '']),
  ]), 'text/csv'));
}

// ═════════ เส้นทาง ═════════
function viewRoutes(main) {
  const draw = () => {
    main.innerHTML = `<div class="admin-head"><h1>${esc(t('admin.tab.routes'))}</h1>
      <button type="button" class="btn btn--primary" data-act="new">${icon('plus', 18)}${esc(t('admin.newRoute'))}</button></div>
      <div class="card-grid">${store.routes({ includeHidden: true }).map((r) => `<article class="admin-card">
        <div class="badges">${r.published ? `<span class="badge badge--v-verified">${esc(t('admin.published'))}</span>` : `<span class="badge badge--stale">${esc(t('admin.hidden'))}</span>`}</div>
        <h3>${esc(tl(r.name))}</h3><p class="small">${esc(tl(r.summary))}</p>
        <ol class="small">${r.stops.map((id) => `<li>${esc(tl(store.place(id)?.name) || id)}</li>`).join('')}</ol>
        <div class="action-row"><button type="button" class="btn btn--sm btn--outline" data-redit="${r.id}">${icon('pencil', 14)}${esc(t('c.edit'))}</button>
          <a class="btn btn--sm btn--ghost" href="#/route/${esc(r.id)}">${icon('external-link', 14)}</a>
          <button type="button" class="btn btn--sm btn--ghost danger" data-rdel="${r.id}" aria-label="${esc(t('c.delete'))}">${icon('trash', 14)}</button></div>
      </article>`).join('')}</div>`;
  };
  draw();
  on(main, 'click', '[data-act="new"]', () => routeEditor(null, draw));
  on(main, 'click', '[data-redit]', (e, b) => routeEditor(store.route(b.dataset.redit), draw));
  on(main, 'click', '[data-rdel]', async (e, b) => { if (await confirmDialog(t('admin.confirmDelete'))) { store.deleteRoute(b.dataset.rdel); draw(); } });
}

function routeEditor(r, done) {
  r = r ? structuredClone(r) : { theme: 'culture', mode: 'walk', duration: 120, published: false, stops: [] };
  const places = store.places({ includeHidden: true }).filter((p) => p.category !== 'bin');
  const form = document.createElement('form'); form.className = 'form editor';
  const stopsHtml = () => r.stops.map((id, i) => `<li><span>${i + 1}. ${esc(tl(store.place(id)?.name) || id)}</span>
    <span><button type="button" class="btn btn--sm btn--ghost" data-up="${i}" aria-label="up" ${i === 0 ? 'disabled' : ''}>↑</button>
    <button type="button" class="btn btn--sm btn--ghost" data-down="${i}" aria-label="down" ${i === r.stops.length - 1 ? 'disabled' : ''}>↓</button>
    <button type="button" class="btn btn--sm btn--ghost danger" data-rm="${i}" aria-label="${esc(t('c.delete'))}">${icon('x', 14)}</button></span></li>`).join('');
  form.innerHTML = `${tri(t('c.name'), 'name', r.name)}${tri(t('admin.summary'), 'summary', r.summary)}
    <div class="grid-3">
      <div class="field"><label for="re-th">Theme</label><select id="re-th" name="theme">${selectOpts(['pottery', 'food', 'culture', 'bike', 'photo'], r.theme, (v) => t('explore.c.' + v))}</select></div>
      <div class="field"><label for="re-md">${esc(t('explore.mode'))}</label><select id="re-md" name="mode">${selectOpts(['walk', 'bike'], r.mode, (v) => t(v === 'bike' ? 'explore.bikeMode' : 'explore.walk'))}</select></div>
      <label class="check"><input type="checkbox" name="published" ${r.published ? 'checked' : ''}><span>${esc(t('admin.published'))}</span></label>
    </div>
    <div class="field"><label>${esc(t('admin.stopsHint'))}</label><ol class="stop-edit" id="se">${stopsHtml()}</ol>
      <div class="toolbar"><select id="add-stop" aria-label="${esc(t('c.add'))}">${places.map((p) => `<option value="${p.id}">${esc(tl(p.name))}</option>`).join('')}</select>
      <button type="button" class="btn btn--sm btn--outline" data-add>${icon('plus', 14)}${esc(t('c.add'))}</button></div></div>
    <div class="form-actions"><button type="submit" class="btn btn--primary">${icon('check', 18)}${esc(t('c.save'))}</button></div>`;
  const m = openModal({ title: t(r.id ? 'c.edit' : 'admin.newRoute'), body: form, wide: true });
  const redraw = () => { form.querySelector('#se').innerHTML = stopsHtml(); };
  on(form, 'click', '[data-add]', () => { r.stops.push(form.querySelector('#add-stop').value); redraw(); });
  on(form, 'click', '[data-up]', (e, b) => { const i = +b.dataset.up; [r.stops[i - 1], r.stops[i]] = [r.stops[i], r.stops[i - 1]]; redraw(); });
  on(form, 'click', '[data-down]', (e, b) => { const i = +b.dataset.down; [r.stops[i + 1], r.stops[i]] = [r.stops[i], r.stops[i + 1]]; redraw(); });
  on(form, 'click', '[data-rm]', (e, b) => { r.stops.splice(+b.dataset.rm, 1); redraw(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const fd = new FormData(form);
    const name = readTri(fd, 'name'); if (!name.th) { toast(t('c.requiredMsg'), 'warn'); return; }
    store.upsertRoute({ ...r, name, summary: readTri(fd, 'summary'), theme: fd.get('theme'), mode: fd.get('mode'), published: fd.get('published') === 'on' });
    m.close(); done();
  });
}

// ═════════ ประกาศ ═════════
function viewNews(main) {
  const draw = () => {
    main.innerHTML = `<div class="admin-head"><h1>${esc(t('admin.tab.news'))}</h1>
      <button type="button" class="btn btn--primary" data-act="new">${icon('plus', 18)}${esc(t('admin.newNews'))}</button></div>
      <div class="card-grid">${store.news({ includeHidden: true }).map((n) => `<article class="admin-card">
        <div class="badges">${n.published ? `<span class="badge badge--v-verified">${esc(t('admin.published'))}</span>` : `<span class="badge badge--stale">${esc(t('admin.hidden'))}</span>`}
          ${n.pinned ? `<span class="badge">${esc(t('admin.pinned'))}</span>` : ''}<span class="badge">${esc(t('admin.level.' + n.level))}</span>
          ${isEvent(n) ? `<span class="badge">${icon('calendar', 12)}${esc(t('ev.kind.event'))}</span>${eventStatus(n) === 'past' ? `<span class="badge badge--stale">${esc(t('ev.past'))}</span>` : ''}` : ''}</div>
        <h3>${esc(tl(n.title))}</h3>${isEvent(n) ? `<p class="small"><b>${esc(fmtRange(n))}</b></p>` : ''}<p class="small">${esc(tl(n.body))}</p><p class="small muted">${esc(fmtDateTime(n.createdAt))}</p>
        <div class="action-row"><button type="button" class="btn btn--sm btn--outline" data-nedit="${n.id}">${icon('pencil', 14)}${esc(t('c.edit'))}</button>
          <button type="button" class="btn btn--sm btn--ghost danger" data-ndel="${n.id}" aria-label="${esc(t('c.delete'))}">${icon('trash', 14)}</button></div>
      </article>`).join('') || `<p class="muted">${esc(t('c.empty'))}</p>`}</div>`;
  };
  draw();
  const editor = (n) => {
    n = n || { level: 'info', pinned: false, published: true, kind: 'news' };
    const places = store.places().slice().sort((a, b) => tl(a.name).localeCompare(tl(b.name), 'th'));
    const form = document.createElement('form'); form.className = 'form editor';
    form.innerHTML = `<div class="field"><label>${esc(t('ev.kindLabel'))}</label>
        <div class="seg">${['news', 'event'].map((k) => `<label class="seg__opt"><input type="radio" name="kind" value="${k}" ${(n.kind || 'news') === k ? 'checked' : ''}><span>${icon(k === 'event' ? 'calendar' : 'megaphone', 16)}${esc(t('ev.kind.' + k))}</span></label>`).join('')}</div></div>
      ${tri(t('voice.topic'), 'title', n.title)}
      <div class="ev-fields">
        <div class="grid-2">
          <div class="field"><label for="ne-s">${esc(t('ev.start'))} <span class="req">*</span></label><input id="ne-s" name="startDate" type="date" value="${esc(n.startDate || '')}"></div>
          <div class="field"><label for="ne-e">${esc(t('ev.end'))}</label><input id="ne-e" name="endDate" type="date" value="${esc(n.endDate || '')}"></div>
        </div>
        ${tri(t('ev.time'), 'timeText', n.timeText)}
        <div class="field"><label for="ne-p">${esc(t('ev.place'))}</label><select id="ne-p" name="placeId"><option value="">${esc(t('ev.placeNone'))}</option>
          ${places.map((p) => `<option value="${esc(p.id)}" ${n.placeId === p.id ? 'selected' : ''}>${esc(tl(p.name))}</option>`).join('')}</select></div>
        ${tri(t('ev.where'), 'where', n.where)}
        <p class="hint">${esc(t('ev.hint'))}</p>
      </div>
      ${tri(t('voice.detail'), 'body', n.body, { area: true, rows: 3 })}
      <div class="grid-3"><div class="field"><label for="ne-l">${esc(t('c.status'))}</label><select id="ne-l" name="level">${selectOpts(['info', 'warning'], n.level, (v) => t('admin.level.' + v))}</select></div>
      <label class="check"><input type="checkbox" name="pinned" ${n.pinned ? 'checked' : ''}><span>${esc(t('admin.pinned'))}</span></label>
      <label class="check"><input type="checkbox" name="published" ${n.published ? 'checked' : ''}><span>${esc(t('admin.published'))}</span></label></div>
      <div class="form-actions"><button type="submit" class="btn btn--primary">${icon('check', 18)}${esc(t('c.save'))}</button></div>`;
    const m = openModal({ title: t(n.id ? 'c.edit' : 'admin.newNews'), body: form, wide: true });
    const evBox = form.querySelector('.ev-fields');
    const syncKind = () => { evBox.hidden = form.querySelector('[name=kind]:checked').value !== 'event'; };
    form.querySelectorAll('[name=kind]').forEach((r) => r.addEventListener('change', syncKind)); syncKind();
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const fd = new FormData(form); const title = readTri(fd, 'title');
      if (!title.th) { toast(t('c.requiredMsg'), 'warn'); return; }
      const kind = fd.get('kind') || 'news';
      let ev = { kind: 'news', startDate: null, endDate: null, timeText: null, where: null, placeId: null };
      if (kind === 'event') {
        const startDate = fd.get('startDate'), endDate = fd.get('endDate') || null;
        if (!startDate) { toast(t('ev.start') + ' — ' + t('c.required'), 'warn'); return; }
        if (endDate && endDate < startDate) { toast(t('ev.badRange'), 'warn'); return; }
        ev = { kind, startDate, endDate, timeText: nullIfEmpty(readTri(fd, 'timeText')), where: nullIfEmpty(readTri(fd, 'where')), placeId: fd.get('placeId') || null };
      }
      store.upsertNews({ ...n, ...ev, title, body: readTri(fd, 'body'), level: fd.get('level'), pinned: fd.get('pinned') === 'on', published: fd.get('published') === 'on' });
      m.close(); draw();
    });
  };
  on(main, 'click', '[data-act="new"]', () => editor(null));
  on(main, 'click', '[data-nedit]', (e, b) => editor(store.db.news.find((n) => n.id === b.dataset.nedit)));
  on(main, 'click', '[data-ndel]', async (e, b) => { if (await confirmDialog(t('admin.confirmDelete'))) { store.deleteNews(b.dataset.ndel); draw(); } });
}

// ═════════ สไลด์หน้าแรก (รูปประชาสัมพันธ์) ═════════
function viewSlides(main) {
  const draw = () => {
    const list = store.slides({ includeHidden: true });
    const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const state = (n) => !n.published ? t('sl.hidden') : (n.endDate && n.endDate < today) ? t('sl.ended') : (n.startDate && n.startDate > today) ? t('sl.waiting') : t('sl.showing');
    main.innerHTML = `<div class="admin-head"><h1>${esc(t('admin.tab.slides'))}</h1>
      <button type="button" class="btn btn--primary" data-act="new">${icon('plus', 18)}${esc(t('sl.new'))}</button></div>
      <p class="hint">${esc(t('sl.intro'))}</p>
      <div class="slide-list">${list.map((n, i) => `<article class="slide-row">
        <img src="${esc(n.photo || '')}" alt="">
        <div class="slide-row__txt"><b>${esc(tl(n.title) || '-')}</b>
          <small class="muted">${esc(state(n))}${n.startDate || n.endDate ? ` · ${esc(n.startDate || '…')} – ${esc(n.endDate || '…')}` : ''}</small>
          ${n.newsId ? `<small class="slide-row__link">${icon('megaphone', 12)} ${esc(tl(store.db.news.find((x) => x.id === n.newsId)?.title) || t('nd.notFound'))}</small>` : ''}</div>
        <div class="slide-row__acts">
          <button type="button" class="btn btn--sm btn--ghost" data-up="${n.id}" ${i ? '' : 'disabled'} aria-label="${esc(t('sl.up'))}">${icon('arrow-up', 16)}</button>
          <button type="button" class="btn btn--sm btn--outline" data-sedit="${n.id}">${icon('pencil', 14)}${esc(t('c.edit'))}</button>
          <button type="button" class="btn btn--sm btn--outline danger" data-sdel="${n.id}">${icon('trash', 14)}${esc(t('sl.delete'))}</button></div>
      </article>`).join('') || `<p class="muted">${esc(t('sl.empty'))}</p>`}</div>`;
  };
  draw();
  const editor = (n) => {
    n = n || { kind: 'slide', published: true };
    const places = store.places().slice().sort((a, b) => tl(a.name).localeCompare(tl(b.name), 'th'));
    const form = document.createElement('form'); form.className = 'form editor';
    form.innerHTML = `<div class="field"><label>${esc(t('sl.photo'))} <span class="req">*</span></label><p class="hint">${esc(t('sl.photoHint'))}</p>
        <div class="ne-photo" id="sl-photo"></div>
        <label class="btn btn--outline" id="sl-addph">${icon('image', 18)}${esc(t('c.attachPhoto'))}<input type="file" accept="image/*" class="sr-only" id="sl-phin"></label></div>
      ${tri(t('sl.title'), 'title', n.title)}
      ${tri(t('sl.sub'), 'sub', n.sub)}
      ${tri(t('sl.tag'), 'tag', n.tag)}
      <div class="field"><label for="sl-n">${esc(t('sl.news'))}</label><p class="hint">${esc(t('sl.newsHint'))}</p>
        <select id="sl-n" name="newsId"><option value="">${esc(t('sl.newsNone'))}</option>
        ${store.news({ includeHidden: true }).map((x) => `<option value="${esc(x.id)}" ${n.newsId === x.id ? 'selected' : ''}>${esc((isEvent(x) ? '📅 ' : '📢 ') + tl(x.title))}${x.published ? '' : ' (' + esc(t('sl.hidden')) + ')'}</option>`).join('')}</select></div>
      <div class="sl-own">${tri(t('sl.body'), 'body', n.body, { area: true, rows: 4 })}</div>
      <div class="field"><label for="sl-p">${esc(t('sl.place'))}</label><select id="sl-p" name="placeId"><option value="">${esc(t('sl.placeNone'))}</option>
        ${places.map((p) => `<option value="${esc(p.id)}" ${n.placeId === p.id ? 'selected' : ''}>${esc(tl(p.name))}</option>`).join('')}</select></div>
      <div class="field"><label for="sl-l">${esc(t('sl.link'))}</label><input id="sl-l" name="link" inputmode="url" placeholder="https://… หรือ #/report" value="${esc(n.link || '')}"></div>
      <div class="grid-2">
        <div class="field"><label for="sl-s">${esc(t('sl.start'))}</label><input id="sl-s" name="startDate" type="date" value="${esc(n.startDate || '')}"></div>
        <div class="field"><label for="sl-e">${esc(t('sl.end'))}</label><input id="sl-e" name="endDate" type="date" value="${esc(n.endDate || '')}"></div></div>
      <div class="field"><label for="sl-cr">${esc(t('admin.photoCredit'))}</label><input id="sl-cr" name="photoCredit" maxlength="120" value="${esc(n.photoCredit || '')}"></div>
      <label class="check"><input type="checkbox" name="published" ${n.published !== false ? 'checked' : ''}><span>${esc(t('sl.show'))}</span></label>
      <div class="form-actions">${n.id ? `<button type="button" class="btn btn--outline danger" data-sdel-in>${icon('trash', 16)}${esc(t('sl.delete'))}</button>` : ''}<button type="submit" class="btn btn--primary">${icon('check', 18)}${esc(t('c.save'))}</button></div>`;
    const m = openModal({ title: t(n.id ? 'c.edit' : 'sl.new'), body: form, wide: true });
    let photo = n.photo || null;
    const phBox = form.querySelector('#sl-photo');
    const syncNews = () => { form.querySelector('.sl-own').hidden = !!form.querySelector('#sl-n').value; };
    form.querySelector('#sl-n').addEventListener('change', syncNews); syncNews();
    const drawPh = () => {
      phBox.innerHTML = photo ? `<figure class="pe-photo pe-photo--main sl-prev"><img src="${esc(photo)}" alt=""><div class="pe-photo__acts"><button type="button" class="btn btn--sm btn--outline" data-crop>${icon('pencil', 14)}${esc(t('crop.adjust'))}</button><button type="button" class="btn btn--sm btn--ghost danger" data-rmph>${icon('trash', 14)}${esc(t('c.removePhoto'))}</button></div></figure>` : '';
      form.querySelector('#sl-addph').hidden = !!photo;
    };
    drawPh();
    phBox.addEventListener('click', async (e) => {
      if (e.target.closest('[data-rmph]')) { photo = null; drawPh(); }
      if (e.target.closest('[data-crop]')) { const c = await openCropper(srcFull || photo); if (c) { photo = c; drawPh(); } }
    });
    let srcFull = null; // รูปเต็มก่อนตัด เก็บไว้ให้กลับมาปรับใหม่ได้ระหว่างที่ยังเปิดหน้านี้อยู่
    form.querySelector('#sl-phin').addEventListener('change', async (e) => {
      const f = e.target.files[0]; e.target.value = '';
      try { srcFull = await resizeImage(f, 2400, 0.9); const c = await openCropper(srcFull); if (c) { photo = c; drawPh(); } }
      catch { toast('ไม่สามารถอ่านไฟล์รูปได้ / Could not read image', 'error'); }
    });
    form.querySelector('[data-sdel-in]')?.addEventListener('click', async () => {
      if (await confirmDialog(t('sl.confirmDel'))) { store.deleteNews(n.id); m.close(); draw(); toast(t('sl.deleted'), 'ok'); }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const fd = new FormData(form); const title = readTri(fd, 'title');
      if (!photo) { toast(t('sl.needPhoto'), 'warn'); return; }
      if (!title.th) { toast(t('c.requiredMsg'), 'warn'); return; }
      const startDate = fd.get('startDate') || null, endDate = fd.get('endDate') || null;
      if (startDate && endDate && endDate < startDate) { toast(t('ev.badRange'), 'warn'); return; }
      let link = (fd.get('link') || '').trim();
      if (link && !/^(#\/|https?:\/\/)/.test(link)) link = 'https://' + link;
      const order = n.order ?? (store.slides({ includeHidden: true }).length);
      store.upsertNews({ ...n, kind: 'slide', photo, title, sub: readTri(fd, 'sub'), tag: readTri(fd, 'tag'), body: readTri(fd, 'body'), newsId: fd.get('newsId') || null, placeId: fd.get('placeId') || null, link: link || null,
        startDate, endDate, photoCredit: (fd.get('photoCredit') || '').trim(), published: fd.get('published') === 'on', pinned: false, level: 'info', order });
      m.close(); draw();
    });
  };
  on(main, 'click', '[data-act="new"]', () => editor(null));
  on(main, 'click', '[data-sedit]', (e, b) => editor(store.db.news.find((n) => n.id === b.dataset.sedit)));
  on(main, 'click', '[data-sdel]', async (e, b) => { if (await confirmDialog(t('sl.confirmDel'))) { store.deleteNews(b.dataset.sdel); draw(); toast(t('sl.deleted'), 'ok'); } });
  on(main, 'click', '[data-up]', (e, b) => {
    const list = store.slides({ includeHidden: true }); const i = list.findIndex((n) => n.id === b.dataset.up); if (i < 1) return;
    [list[i - 1], list[i]] = [list[i], list[i - 1]];
    list.forEach((n, k) => { if (n.order !== k) store.upsertNews({ ...n, order: k }); });
    draw();
  });
}

// ═════════ ข้อมูล 3 ภาษา ═════════
function viewI18n(main) {
  const rows = [];
  for (const p of store.places({ includeHidden: true })) {
    const miss = ['name', 'summary', 'description'].flatMap((f) => missingLangs(p[f]).map((l) => `${f}:${l}`));
    rows.push({ kind: t('admin.tab.places'), name: tl(p.name), miss, href: `#/admin/places?edit=${p.id}` });
  }
  for (const r of store.routes({ includeHidden: true })) rows.push({ kind: t('admin.tab.routes'), name: tl(r.name), miss: ['name', 'summary'].flatMap((f) => missingLangs(r[f]).map((l) => `${f}:${l}`)), href: '#/admin/routes' });
  for (const n of store.news({ includeHidden: true })) rows.push({ kind: t('admin.tab.news'), name: tl(n.title), miss: ['title', 'body'].flatMap((f) => missingLangs(n[f]).map((l) => `${f}:${l}`)), href: '#/admin/news' });
  const ui = Object.values(STRINGS);
  const uiCov = LANGS.map((l) => ({ label: l.label, value: ui.filter((r) => r[l.idx]).length }));
  rows.sort((a, b) => b.miss.length - a.miss.length);
  main.innerHTML = `<h1>${esc(t('admin.tab.i18n'))}</h1>
    <section class="card"><h2 class="h-sm">UI (${ui.length})</h2>${bars(uiCov)}<p class="hint">js/i18n/strings.js</p></section>
    <div class="table-wrap"><table class="table"><thead><tr><th></th><th>${esc(t('c.name'))}</th><th>${esc(t('c.status'))}</th><th></th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td class="small muted">${esc(r.kind)}</td><td>${esc(r.name)}</td>
        <td>${r.miss.length ? `<span class="badge badge--stale">${esc(t('admin.missing'))}: ${esc(r.miss.join(', '))}</span>` : `<span class="badge badge--v-verified">${esc(t('admin.complete'))}</span>`}</td>
        <td><a class="btn btn--sm btn--ghost" href="${r.href}">${icon('pencil', 14)}${esc(t('c.edit'))}</a></td></tr>`).join('')}</tbody></table></div>`;
}

// ═════════ สถิติ ═════════
function viewStats(main) {
  const views = store.db.stats.placeViews;
  const items = store.places({ includeHidden: true }).map((p) => ({ label: tl(p.name), value: views[p.id] || 0 })).sort((a, b) => b.value - a.value);
  const db = store.db;
  main.innerHTML = `<h1>${esc(t('admin.tab.stats'))}</h1>
    <section class="card" id="visits"><h2 class="h-sm">${esc(t('admin.visitors'))}</h2><p class="muted">${esc(t('c.loading'))}</p></section>
    <section class="card"><h2 class="h-sm">${esc(t('admin.viewStats'))}</h2>
      <p class="notice">${icon('info', 16)} ${esc(t('admin.viewStatsNote'))}</p>${bars(items.slice(0, 15))}</section>
    <div class="two-col">
      <section class="card"><h2 class="h-sm">${esc(t('admin.tab.flood'))}</h2>${bars(['unverified', 'verified', 'rejected', 'resolved'].map((s) => ({ label: t('flood.verify.' + s), value: db.floodReports.filter((r) => r.verify === s).length })))}</section>
      <section class="card"><h2 class="h-sm">${esc(t('admin.tab.waste'))}</h2>${bars(WASTE_STATUS.map((s) => ({ label: t('waste.status.' + s), value: db.wasteReports.filter((r) => r.status === s).length })))}</section>
    </div>`;
  drawVisits(main.querySelector('#visits'));
}

async function drawVisits(box) {
  const head = `<h2 class="h-sm">${esc(t('admin.visitors'))}</h2>`;
  let rows;
  try { rows = await visitStats(30); } catch (e) { console.warn(e); rows = undefined; }
  if (!box.isConnected) return;
  if (rows === null) { box.innerHTML = `${head}<p class="notice">${icon('info', 16)} ${esc(t('admin.visitorsOff'))}</p>`; return; }
  if (!rows) { box.remove(); return; } // อ่านยอดไม่ได้ (เช่น ยังไม่ได้อัปเดตกฎ Firebase) → ซ่อนกล่องนี้ไปเลย
  const sum = (n) => rows.slice(-n).reduce((a, r) => a + r.v, 0);
  const max = Math.max(1, ...rows.map((r) => r.v));
  box.innerHTML = `${head}
    <div class="kpis kpis--3">
      <div class="kpi">${icon('users', 22)}<b>${sum(1)}</b><span>${esc(t('admin.visToday'))}</span></div>
      <div class="kpi">${icon('calendar', 22)}<b>${sum(7)}</b><span>${esc(t('admin.vis7'))}</span></div>
      <div class="kpi">${icon('chart-column', 22)}<b>${sum(30)}</b><span>${esc(t('admin.vis30'))}</span></div>
    </div>
    <div class="vchart" role="img" aria-label="${esc(t('admin.vis30'))}">${rows.map((r) => `<div class="vchart__col" title="${esc(r.day)}: ${r.v}"><span style="height:${Math.round((r.v / max) * 100)}%"></span></div>`).join('')}</div>
    <div class="vchart__axis"><small>${esc(rows[0].day.slice(5))}</small><small>${esc(rows.at(-1).day.slice(5))}</small></div>
    <p class="hint">${esc(t('admin.visitorsNote'))}</p>`;
}

// ═════════ QR Code สำหรับพิมพ์ติดท่าเรือ / ร้านค้า ═════════
/** ลิงก์หลักของเว็บไซต์ (ใช้ได้ทุกโดเมน) */
const siteBase = () => location.origin + location.pathname.replace(/index\.html$/, '');

function viewQr(main) {
  const places = store.places().slice().sort((a, b) => tl(a.name).localeCompare(tl(b.name), 'th'));
  main.innerHTML = `<h1>${esc(t('admin.tab.qr'))}</h1>
    <p class="hint">${esc(t('admin.qrHint'))}</p>
    <div class="toolbar"><label class="sr-only" for="qrt">${esc(t('admin.qrTarget'))}</label>
      <select id="qrt"><option value="">${esc(t('admin.qrSite'))}</option>
        ${places.map((p) => `<option value="${esc(p.id)}">${esc(tl(p.name))}</option>`).join('')}</select></div>
    <div class="qr-wrap"><canvas id="qrc" width="1240" height="1754" class="qr-poster" aria-label="${esc(t('admin.tab.qr'))}"></canvas></div>
    <p class="mono small" id="qru"></p>
    <div class="action-row">
      <button type="button" class="btn btn--primary" data-act="qr-print">${icon('printer', 18)}${esc(t('admin.qrPrint'))}</button>
      <button type="button" class="btn btn--outline" data-act="qr-png">${icon('download', 18)}${esc(t('admin.qrDownload'))}</button></div>
    <p class="notice">${icon('info', 16)} ${esc(t('admin.qrPermission'))}</p>`;
  const sel = main.querySelector('#qrt'), cv = main.querySelector('#qrc');
  const draw = () => {
    const p = sel.value ? store.place(sel.value) : null;
    const url = p ? `${siteBase()}#/place/${p.id}` : siteBase();
    main.querySelector('#qru').textContent = url;
    drawQrPoster(cv, url, p ? p.name : null);
  };
  sel.addEventListener('change', draw);
  draw();
  const fileName = () => `qr-${sel.value || 'tiewkohkret'}.png`;
  on(main, 'click', '[data-act=qr-png]', () => {
    const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = fileName(); document.body.append(a); a.click(); a.remove();
  });
  on(main, 'click', '[data-act=qr-print]', () => {
    const box = document.createElement('div'); box.className = 'qr-print';
    box.innerHTML = `<img src="${cv.toDataURL('image/png')}" alt="">`;
    document.body.append(box); document.body.classList.add('printing-qr');
    const done = () => { box.remove(); document.body.classList.remove('printing-qr'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => window.print(), 50);
  });
}

/** วาดโปสเตอร์ A4 (1240×1754) : หัวเว็บ ชื่อสถานที่ 3 ภาษา QR ใหญ่ และลิงก์ */
function drawQrPoster(cv, url, name) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const text = (s, y, size, { color = '#3B2A22', weight = 400, max = W - 160 } = {}) => {
    let fs = size; g.font = `${weight} ${fs}px ${font}`;
    while (g.measureText(s).width > max && fs > 18) { fs -= 2; g.font = `${weight} ${fs}px ${font}`; }
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(s, W / 2, y);
  };
  g.fillStyle = '#FFF8F1'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#BC5735'; g.fillRect(0, 0, W, 250);
  text('เที่ยวเกาะเกร็ด', 135, 92, { color: '#fff', weight: 700 });
  text('Koh Kret Travel Map · 格叻岛旅游地图', 205, 38, { color: '#FFE9DC' });
  let y = 350;
  if (name) {
    text(name.th || name.en || '', y, 66, { weight: 700 }); y += 58;
    const sub = [name.en, name.zh].filter((x) => x && x !== name.th).join(' · ');
    if (sub) { text(sub, y, 34, { color: '#7A6255' }); y += 30; }
  } else {
    text('แผนที่ ท่าเรือ ร้านค้า และเส้นทางเที่ยว', y, 52, { weight: 700 }); y += 58;
    text('Map · Ferry piers · Shops · Routes', y, 34, { color: '#7A6255' }); y += 30;
  }
  // QR
  const q = qrcode(0, 'M'); q.addData(url); q.make();
  const n = q.getModuleCount(), size = 800, quiet = 4, cell = Math.floor(size / (n + quiet * 2)), qs = cell * (n + quiet * 2);
  const qx = Math.round((W - qs) / 2), qy = y + 40;
  g.fillStyle = '#fff'; g.fillRect(qx, qy, qs, qs);
  g.fillStyle = '#1F1410';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(qx + (c + quiet) * cell, qy + (r + quiet) * cell, cell, cell);
  y = qy + qs + 90;
  text('สแกนเพื่อเปิดแผนที่และข้อมูล', y, 54, { weight: 700, color: '#BC5735' }); y += 60;
  text('Scan for the map & info · 扫码查看地图与信息', y, 34, { color: '#5A463B' }); y += 70;
  text(url.replace(/^https?:\/\//, ''), y, 30, { color: '#7A6255' });
  text('ฟรี ไม่ต้องโหลดแอป · Free, no app needed · 免费，无需下载应用', H - 70, 28, { color: '#7A6255' });
}

// ═════════ ระบบ ═════════
function viewSystem(main) {
  const owner = isOwnerSession();
  const me = session();
  main.innerHTML = `<h1>${esc(t('admin.tab.system'))}</h1>
    <p class="notice">${icon('info', 16)} ${esc(t(storageNoteKey()))}</p>

    <section class="card">
      <h2 class="h-sm">${icon('users', 18)} ${esc(t('admin.accounts'))}</h2>
      <p class="small muted">${esc(t(owner ? 'admin.accountsHelp' : 'admin.accountsStaff'))}</p>
      <div id="acc-list"><p class="muted">${icon('loader', 16)}</p></div>
      ${owner ? `<details class="acc-add"><summary class="btn btn--outline btn--sm">${icon('plus', 16)}${esc(t('admin.addAccount'))}</summary>
        <form id="acc-form" class="form">
          <div class="field"><label for="an1">${esc(t('admin.fullName'))}</label><input id="an1" name="name" required></div>
          <div class="field"><label for="an2">${esc(t('admin.agency'))}</label><input id="an2" name="agency" required placeholder="${esc(t('admin.agencyPh'))}"></div>
          ${loginField('an3')}
          <div class="field"><label for="an4">${esc(t('admin.tempPass'))}</label><input id="an4" name="p" type="text" minlength="${MIN_LEN}" required autocomplete="off"><small class="muted">${esc(t('admin.tempPassHelp', { n: MIN_LEN }))}</small></div>
          <button class="btn btn--primary" type="submit">${icon('plus', 18)}${esc(t('admin.addAccount'))}</button>
        </form></details>` : ''}
    </section>

    <section class="card"><h2 class="h-sm">${icon('key-round', 18)} ${esc(t('admin.changePass'))}</h2>
      <p class="small muted">${esc(t('admin.signedInAs'))}: <b>${esc(me?.login || '')}</b></p>
      <form id="chpw" class="form">
        <div class="field"><label for="cp0">${esc(t('admin.oldPass'))}</label><input id="cp0" name="old" type="password" required autocomplete="current-password"></div>
        <div class="field"><label for="cp1">${esc(t('admin.newPass'))}</label><input id="cp1" name="p" type="password" minlength="${MIN_LEN}" required autocomplete="new-password"><small class="muted">${esc(t('admin.pwRule', { n: MIN_LEN }))}</small></div>
        <div class="field"><label for="cp2">${esc(t('admin.confirmPass'))}</label><input id="cp2" name="p2" type="password" minlength="${MIN_LEN}" required autocomplete="new-password"></div>
        <button class="btn btn--primary" type="submit">${icon('shield-check', 18)}${esc(t('admin.changePass'))}</button>
      </form></section>

    <section class="card"><h2 class="h-sm">${icon('download', 18)} ${esc(t('admin.backup'))}</h2>
      <div class="action-row">
        <button type="button" class="btn btn--outline" data-act="export">${icon('download', 18)}${esc(t('admin.exportJson'))}</button>
        ${owner && cloud.backend === 'local' ? `<label class="btn btn--outline">${icon('upload', 18)}${esc(t('admin.importJson'))}<input type="file" accept="application/json" class="sr-only" data-act="import"></label>
        <button type="button" class="btn btn--danger" data-act="reset">${icon('refresh-cw', 18)}${esc(t('admin.reset'))}</button>` : ''}
      </div></section>

    <section class="card"><h2 class="h-sm">${esc(t('admin.audit'))}</h2>
      <ul class="audit">${store.db.audit.map((a) => `<li><small class="muted mono">${esc(fmtDateTime(a.at))}</small> ${esc(a.action)}</li>`).join('') || `<li class="muted">${esc(t('c.empty'))}</li>`}</ul></section>`;

  const drawAccounts = async () => {
    const box = main.querySelector('#acc-list');
    try {
      const list = await listAccounts();
      box.innerHTML = `<div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('admin.fullName'))}</th><th>${esc(t('admin.agency'))}</th><th>${esc(t(isEmailMode() ? 'admin.email' : 'admin.username'))}</th><th>${esc(t('c.status'))}</th>${owner ? '<th></th>' : ''}</tr></thead><tbody>
        ${list.sort((x, y) => (x.role === 'owner' ? -1 : 1) - (y.role === 'owner' ? -1 : 1)).map((a) => `<tr>
          <td><strong>${esc(a.name || '-')}</strong> ${a.role === 'owner' ? `<span class="badge badge--fresh">${esc(t('admin.roleOwner'))}</span>` : ''}</td>
          <td>${esc(a.agency || '-')}</td><td class="mono small">${esc(a.login || a.email || '-')}</td>
          <td>${a.active ? `<span class="badge badge--fresh">${esc(t('admin.active'))}</span>` : `<span class="badge badge--expired">${esc(t('admin.inactive'))}</span>`}</td>
          ${owner ? `<td>${a.role === 'owner' ? '' : `<div class="action-row">
            <button type="button" class="btn btn--sm btn--outline" data-acc-toggle="${esc(a.id)}" data-on="${a.active ? 0 : 1}">${esc(t(a.active ? 'admin.disable' : 'admin.enable'))}</button>
            <button type="button" class="btn btn--sm btn--danger" data-acc-del="${esc(a.id)}">${esc(t('c.delete'))}</button></div>`}</td>` : ''}
        </tr>`).join('')}</tbody></table></div>`;
    } catch { box.innerHTML = `<p class="muted">${esc(t('admin.accountsOwnerOnly'))}</p>`; }
  };
  drawAccounts();

  main.querySelector('#acc-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      await addAccount({ name: fd.get('name').trim(), agency: fd.get('agency').trim(), login: fd.get('login').trim(), password: fd.get('p') });
      toast(t('admin.accountAdded'), 'ok'); e.target.reset(); drawAccounts();
    } catch (err) { toast(authError(err), 'error', 6000); }
    btn.disabled = false;
  });
  on(main, 'click', '[data-acc-toggle]', async (e, b) => {
    try { await setAccountActive(b.dataset.accToggle, b.dataset.on === '1'); drawAccounts(); } catch (err) { toast(authError(err), 'error'); }
  });
  on(main, 'click', '[data-acc-del]', async (e, b) => {
    if (!(await confirmDialog(t('admin.confirmDelete')))) return;
    try { await removeAccount(b.dataset.accDel); drawAccounts(); } catch (err) { toast(authError(err), 'error'); }
  });
  main.querySelector('#chpw').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (fd.get('p').length < MIN_LEN) return toast(t('admin.pwRule', { n: MIN_LEN }), 'error');
    if (fd.get('p') !== fd.get('p2')) return toast(t('admin.pwMismatch'), 'error');
    try { await changeMyPassword(fd.get('old'), fd.get('p')); e.target.reset(); toast(t('admin.pwSet'), 'ok'); }
    catch (err) { toast(String(err?.message) === 'bad' || String(err?.code || '').includes('wrong-password') || String(err?.code || '').includes('invalid-credential') ? t('admin.bad') : authError(err), 'error'); }
  });
  on(main, 'click', '[data-act="export"]', () => download(`kohkret-backup-${new Date().toISOString().slice(0, 10)}.json`, store.exportJson(), 'application/json'));
  on(main, 'change', '[data-act="import"]', async (e, input) => {
    try { store.importJson(await input.files[0].text()); toast(t('admin.imported'), 'ok'); rerender(); }
    catch { toast(t('admin.importFail'), 'error'); }
  });
  on(main, 'click', '[data-act="reset"]', async () => { if (await confirmDialog(t('admin.reset') + '? ' + t('admin.confirmDelete'))) { store.reset(); rerender(); } });
}

const VIEWS = { overview: viewOverview, places: viewPlaces, requests: viewRequests, flood: viewFlood, waste: viewWaste, voice: viewVoice, feedback: viewFeedback, routes: viewRoutes, news: viewNews, slides: viewSlides, i18n: viewI18n, stats: viewStats, qr: viewQr, system: viewSystem };

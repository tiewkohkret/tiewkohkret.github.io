// Community Voice: "อยากให้เกาะเกร็ดมีอะไร?"
import { t, tl, fmtDate } from '../i18n/index.js';
import { storageNoteKey } from '../data/cloud.js';
import { store, userPrefs } from '../data/store.js';
import { VOICE_CATEGORIES } from '../data/categories.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { toast } from '../lib/toast.js';
import { demoBadge, voiceStatusBadge } from '../components/ui.js';
import { mascotSvg } from '../components/mascot.js';
import { locationPicker } from '../components/map.js';
import { field, roleSelect, photoInput, successPanel, validate } from '../components/forms.js';

const VOICE_IC = { spots: 'camera', shops: 'store', transport: 'navigation', facilities: 'toilet', clean: 'leaf', safety: 'shield-check', flood: 'waves', promo: 'megaphone', other: 'lightbulb' };
let boardState = { cat: '', sort: 'top' };

function voiceCard(v, agreed) {
  return `<article class="voice-card">
    <div class="voice-card__head"><span class="voice-card__ic">${icon(VOICE_IC[v.category] || 'lightbulb', 18)}</span>
      <span class="small">${esc(t('voice.cat.' + v.category))}</span>${v.demo ? demoBadge() : ''}</div>
    <h3>${esc(tl(v.title))}</h3>
    ${tl(v.detail) && tl(v.detail) !== tl(v.title) ? `<p>${esc(tl(v.detail))}</p>` : ''}
    ${v.photo ? `<img class="voice-card__img" src="${v.photo}" alt="" loading="lazy">` : ''}
    ${v.lat ? `<a class="small" href="#/map?at=${v.lat},${v.lng}">${icon('map-pin', 12)} ${esc(t('c.location'))}</a>` : ''}
    <p class="small muted">${esc(t('role.' + v.group))} · ${esc(v.anonymous || !v.name ? t('c.anonymous') : v.name)} · ${esc(fmtDate(v.createdAt))}</p>
    <div class="voice-card__foot">
      ${voiceStatusBadge(v.status)}
      <button type="button" class="agree ${agreed ? 'is-on' : ''}" data-agree="${esc(v.id)}" aria-pressed="${agreed}">
        ${icon('thumbs-up', 18)}<span>${esc(t(agreed ? 'voice.agreed' : 'voice.agree'))}</span><b>${v.agree || 0}</b></button>
    </div>
    ${v.adminNote ? `<p class="admin-note">${icon('info', 14)} ${esc(v.adminNote)}</p>` : ''}
  </article>`;
}

export function render(root) {
  root.innerHTML = `<div class="page">
    <header class="voice-hero">
      ${mascotSvg(96, 'wow')}
      <div><h1>${esc(t('voice.title'))}</h1><p class="lead">${esc(t('voice.lead'))}</p><p>${esc(t('mascot.voice'))}</p>
        <a class="btn btn--primary" href="#/voice#voice-form">${icon('message-circle', 18)}${esc(t('voice.formTitle'))}</a></div>
    </header>

    <div class="voice-layout">
      <section class="voice-board" aria-labelledby="vb-h">
        <div class="section-head"><h2 id="vb-h">${esc(t('voice.board'))}</h2>
          <div class="seg seg--sm">
            <label><input type="radio" name="vsort" value="top" ${boardState.sort === 'top' ? 'checked' : ''}><span>${esc(t('voice.sortTop'))}</span></label>
            <label><input type="radio" name="vsort" value="new" ${boardState.sort === 'new' ? 'checked' : ''}><span>${esc(t('voice.sortNew'))}</span></label>
          </div></div>
        <div class="chips chips--wrap" role="group">
          <button type="button" class="chip" data-vcat="" aria-pressed="${!boardState.cat}">${esc(t('c.all'))}</button>
          ${VOICE_CATEGORIES.map((c) => `<button type="button" class="chip" data-vcat="${c}" aria-pressed="${boardState.cat === c}">${icon(VOICE_IC[c], 14)}${esc(t('voice.cat.' + c))}</button>`).join('')}
        </div>
        <p class="notice notice--demo">${icon('flag', 16)} ${esc(t('voice.demoNote'))}</p>
        <p class="small muted">${esc(t('voice.statusNote'))}</p>
        <div id="board" class="voice-grid"></div>
      </section>

      <section id="voice-form" class="voice-form anchor card">
        <h2>${esc(t('voice.formTitle'))}</h2>
        <form id="vf" class="form" novalidate>
          ${field(t('voice.who'), roleSelect('group', 'tourist'), { required: true })}
          ${field(t('voice.topic'), `<input id="vt" name="title" maxlength="120" required placeholder="${esc(t('voice.topicPh'))}">`, { required: true, id: 'vt' })}
          ${field(t('voice.category'), `<select id="vc" name="category" required>${VOICE_CATEGORIES.map((c) => `<option value="${c}">${esc(t('voice.cat.' + c))}</option>`).join('')}</select>`, { required: true, id: 'vc' })}
          ${field(t('voice.detail'), `<textarea id="vd" name="detail" rows="4" maxlength="1000" required placeholder="${esc(t('voice.detailPh'))}"></textarea>`, { required: true, id: 'vd' })}
          <details class="disclose"><summary>${icon('map-pin', 16)} ${esc(t('voice.pin'))}</summary><div id="vpicker"></div></details>
          ${field(t('c.photo'), '<div id="vphoto"></div>')}
          <label class="check"><input type="checkbox" name="anonymous" checked><span>${esc(t('voice.anon'))}</span></label>
          <div id="vname" hidden>${field(t('voice.yourName'), `<input id="vn" name="name" maxlength="60" autocomplete="nickname">`, { id: 'vn' })}</div>
          <p class="small muted">${esc(t('voice.mod.pending'))} · ${esc(t(storageNoteKey()))}</p>
          <div class="form-actions"><button type="submit" class="btn btn--primary btn--lg">${icon('message-circle', 18)}${esc(t('c.submit'))}</button></div>
        </form>
      </section>
    </div>
  </div>`;

  const board = root.querySelector('#board');
  function drawBoard() {
    const agreed = new Set(userPrefs.get().agreed);
    const showDemo = userPrefs.get().showDemo;
    let list = store.voices().filter((v) => v.moderation === 'approved' && (showDemo || !v.demo) && (!boardState.cat || v.category === boardState.cat));
    list.sort(boardState.sort === 'top' ? (a, b) => (b.agree || 0) - (a.agree || 0) : (a, b) => b.createdAt.localeCompare(a.createdAt));
    board.innerHTML = list.length ? list.map((v) => voiceCard(v, agreed.has(v.id))).join('') : `<p class="muted">${esc(t('c.empty'))}</p>`;
  }
  drawBoard();

  on(root, 'click', '[data-vcat]', (e, b) => {
    boardState.cat = b.dataset.vcat;
    root.querySelectorAll('[data-vcat]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.vcat === boardState.cat));
    drawBoard();
  });
  on(root, 'change', '[name="vsort"]', (e, r) => { boardState.sort = r.value; drawBoard(); });
  on(root, 'click', '[data-agree]', (e, b) => {
    const id = b.dataset.agree; const set = new Set(userPrefs.get().agreed);
    const now = !set.has(id); now ? set.add(id) : set.delete(id);
    userPrefs.set({ agreed: [...set] }); store.agreeVoice(id, now); drawBoard();
  });
  const form = root.querySelector('#vf');
  const photo = photoInput(root.querySelector('#vphoto'));
  let picker = null;
  root.querySelector('details.disclose').addEventListener('toggle', (e) => {
    if (e.target.open && !picker) picker = locationPicker(root.querySelector('#vpicker'), { context: store.places() });
    setTimeout(() => picker?.map?.invalidateSize(), 50);
  });
  form.anonymous.addEventListener('change', () => { root.querySelector('#vname').hidden = form.anonymous.checked; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(form)) return;
    const fd = new FormData(form); const loc = picker?.get();
    try {
      const rec = store.addVoice({
        group: fd.get('group'), title: fd.get('title').trim(), detail: fd.get('detail').trim(), category: fd.get('category'),
        anonymous: fd.get('anonymous') === 'on', name: fd.get('anonymous') === 'on' ? '' : (fd.get('name') || '').trim(),
        lat: loc?.lat ?? null, lng: loc?.lng ?? null, photo: photo.get(),
      });
      userPrefs.addMine('voice', rec.id);
      root.querySelector('#voice-form').innerHTML = successPanel({ title: t('c.sent'), message: t('voice.done'), ticket: rec.id,
        actions: `<a class="btn btn--outline" href="#/my">${esc(t('report.track'))}</a>` });
      toast(t('c.sent'), 'ok');
    } catch { /* quota */ }
  });
  return () => picker?.map?.remove();
}

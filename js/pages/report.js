// รายงานสถานการณ์: หน้ารวม / แจ้งน้ำท่วม (7 ขั้นตอน) / แจ้งขยะ
import { t, tl, fmtDateTime, getLang } from '../i18n/index.js';
import { store, userPrefs } from '../data/store.js';
import { FLOOD_LEVELS, PASSABILITY, WASTE_TYPES, WASTE_AMOUNTS } from '../data/categories.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { nearest } from '../lib/geo.js';
import { visibleFloods, openWaste } from '../lib/reports.js';
import { toast } from '../lib/toast.js';
import { fmtDistance } from '../i18n/index.js';
import { pageHead, floodCard, wasteCard, floodLevelChip, placeRow } from '../components/ui.js';
import { mascotBubble } from '../components/mascot.js';
import { events, notices, eventCard, todayBkk, isEvent, fmtRange } from '../lib/events.js';
import { locationPicker } from '../components/map.js';
import { field, radioCards, roleSelect, photoInput, nowLocalInput, successPanel, validate } from '../components/forms.js';

// ประกาศพร้อมรูป (ทำในหน้า "สไลด์หน้าแรก" ของผู้ดูแล) ที่ยังอยู่ในช่วงวันที่โชว์
const liveSlides = () => { const d = todayBkk(); return store.slides().filter((n) => n.photo && !(n.startDate && n.startDate > d) && !(n.endDate && n.endDate < d)); };
const fmtDay = (d) => new Date(d + 'T12:00:00+07:00').toLocaleDateString({ th: 'th-TH', en: 'en-GB', zh: 'zh-CN' }[getLang()] || 'th-TH', { day: 'numeric', month: 'short', year: 'numeric' });

// ลิงก์ของรูปประกาศ: ถ้าเชื่อมกับประกาศไว้ ไปที่ประกาศนั้น ไม่งั้นไปหน้ารายละเอียดของรูปเอง
export const slideHref = (n) => n.newsId && store.news().some((x) => x.id === n.newsId) ? `#/report/news/${n.newsId}` : `#/report/news/${n.id}`;

function renderNewsDetail(root, id) {
  const back = `<a class="btn btn--ghost btn--sm back-link" href="#/report#news">${icon('chevron-left', 18)}${esc(t('nd.back'))}</a>`;
  const slide = store.slides().find((x) => x.id === id);
  const post = slide ? null : store.news().find((x) => x.id === id);
  const n = slide || post;
  if (!n) { root.innerHTML = `<div class="page narrow">${back}<p class="empty-soft">${icon('info', 18)} ${esc(t('nd.notFound'))}</p></div>`; return; }
  // ประกาศปกติ: ใช้รูปจากสไลด์ที่เชื่อมมาหาประกาศนี้ (ถ้ามี)
  const pic = slide || liveSlides().find((x) => x.newsId === id) || store.slides().find((x) => x.newsId === id);
  const pl = n.placeId && store.place(n.placeId);
  const body = tl(n.body);
  const ev = post && isEvent(post);
  const tag = slide ? tl(slide.tag) : t(ev ? 'hero.tag.event' : 'hero.tag.news');
  root.innerHTML = `<div class="page narrow news-detail">
    ${back}
    ${pic?.photo ? `<figure class="news-detail__photo"><img src="${esc(pic.photo)}" alt="">${pic.photoCredit ? `<figcaption>${esc(t('c.photo'))}: ${esc(pic.photoCredit)}</figcaption>` : ''}</figure>` : ''}
    ${tag ? `<span class="hs__tag hs__tag--promo">${esc(tag)}</span>` : ''}
    <h1>${esc(tl(n.title))}</h1>
    ${slide && tl(slide.sub) ? `<p class="news-detail__sub">${esc(tl(slide.sub))}</p>` : ''}
    ${ev ? `<p class="event-card__when">${icon('calendar', 14)} ${esc(fmtRange(post))}${post.timeText && tl(post.timeText) ? ` · ${esc(tl(post.timeText))}` : ''}</p>` : ''}
    ${ev && !pl && post.where && tl(post.where) ? `<p class="event-card__where">${icon('map-pin', 14)} ${esc(tl(post.where))}</p>` : ''}
    ${slide && n.endDate ? `<p class="small muted">${icon('calendar', 14)} ${esc(t('nd.showing', { d: fmtDay(n.endDate) }))}</p>` : ''}
    ${post && !ev ? `<p class="small muted">${esc(fmtDateTime(post.createdAt))}</p>` : ''}
    ${body ? `<div class="news-detail__body">${body.split(/\n+/).map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : ''}
    ${pl || n.link ? `<div class="action-row">
      ${pl ? `<a class="btn btn--primary" href="#/place/${esc(pl.id)}">${icon('map-pin', 18)}${esc(tl(pl.name))}</a>` : ''}
      ${n.link ? `<a class="btn btn--outline" href="${esc(n.link)}" ${/^https?:/.test(n.link) ? 'target="_blank" rel="noopener"' : ''}>${icon('external-link', 18)}${esc(t('nd.open'))}</a>` : ''}</div>` : ''}
  </div>`;
}

export function render(root, ctx) {
  if (ctx.params[0] === 'flood') return renderFlood(root, ctx);
  if (ctx.params[0] === 'waste') return renderWaste(root, ctx);
  if (ctx.params[0] === 'news' && ctx.params[1]) return renderNewsDetail(root, ctx.params[1]);
  return renderHub(root, ctx);
}

function renderHub(root, { query }) {
  const showExpired = query.expired === '1';
  const floods = visibleFloods({ includeExpired: showExpired });
  const waste = openWaste({ includeResolved: showExpired }).slice(0, 6);
  const tile = (href, ic, title, sub, cls = '') => `<a class="big-tile ${cls}" href="${href}"><span class="big-tile__ic">${icon(ic, 28)}</span><span><strong>${esc(title)}</strong><small>${esc(sub)}</small></span>${icon('chevron-right', 20, 'muted')}</a>`;
  const news = notices();
  const showPast = query.past === '1';
  const evs = events({ includePast: showPast });
  root.innerHTML = `<div class="page">
    ${pageHead(t('report.title'), t('report.sub'))}

    <section class="anchor" id="events">
      <div class="section-head"><h2>${icon('calendar', 20)} ${esc(t('ev.title'))}</h2>
        <a class="link-more" href="#/report${showPast ? '' : '?past=1'}#events">${esc(showPast ? t('ev.hidePast') : t('ev.showPast'))}</a></div>
      ${evs.length ? `<div class="event-list">${evs.map(eventCard).join('')}</div>`
        : `<p class="empty-soft">${icon('calendar', 18)} ${esc(t('ev.none'))}</p>`}
    </section>

    <section class="anchor" id="news">
      <div class="section-head"><h2>${icon('megaphone', 20)} ${esc(t('report.news'))}</h2></div>
      ${liveSlides().length ? `<div class="photo-news">${liveSlides().map((n) => `<a class="photo-news__card" href="${esc(slideHref(n))}">
        <img src="${esc(n.photo)}" alt="" loading="lazy"><span>${tl(n.tag) ? `<small>${esc(tl(n.tag))}</small>` : ''}<b>${esc(tl(n.title))}</b>${tl(n.sub) ? `<em>${esc(tl(n.sub))}</em>` : ''}</span></a>`).join('')}</div>` : ''}
      ${news.length || liveSlides().length ? '' : `<p class="muted">${esc(t('c.empty'))}</p>`}
      ${!news.length ? '' :  `<div class="card-grid">${news.map((n) => `<article class="news-card ${n.level === 'warning' ? 'is-warn' : ''}">
        <span class="news-card__ic">${icon(n.level === 'warning' ? 'triangle-alert' : 'megaphone', 20)}</span>
        <div><h3><a class="news-card__link" href="#/report/news/${esc(n.id)}">${esc(tl(n.title))}</a></h3><p>${esc(tl(n.body))}</p><small class="muted">${esc(fmtDateTime(n.createdAt))}</small></div></article>`).join('')}</div>`}
    </section>

    <section class="anchor" id="flood">
      <div class="section-head"><h2>${icon('waves', 20)} ${esc(t('report.latestFlood'))}</h2>
        <a class="link-more" href="#/report${showExpired ? '' : '?expired=1'}">${esc(showExpired ? t('c.back') : t('report.showExpired'))}</a></div>
      <p class="notice">${icon('info', 16)} ${esc(t('flood.safetyNote'))}</p>
      ${floods.length ? `<div class="card-grid">${floods.map(floodCard).join('')}</div>` : `<p class="empty-soft">${icon('circle-check', 18)} ${esc(t('flood.noneActive'))}</p>`}
    </section>
    <section>
      <div class="section-head"><h2>${icon('trash-2', 20)} ${esc(t('report.latestWaste'))}</h2><a class="link-more" href="#/map?layers=waste,bins">${esc(t('c.viewOnMap'))}</a></div>
      ${waste.length ? `<div class="card-grid">${waste.map(wasteCard).join('')}</div>` : `<p class="empty-soft">${icon('circle-check', 18)} ${esc(t('c.empty'))}</p>`}
    </section>

    <section class="anchor" id="help">
      <div class="section-head"><div><h2>${icon('hand-heart', 20)} ${esc(t('report.helpOut'))}</h2><p class="muted">${esc(t('report.helpOutSub'))}</p></div></div>
      <div class="tile-grid">
        ${tile('#/report/flood', 'waves', t('report.flood'), t('report.floodSub'), 'big-tile--river')}
        ${tile('#/report/waste', 'trash-2', t('report.waste'), t('report.wasteSub'), 'big-tile--green')}
        ${tile('#/voice', 'message-circle', t('nav.voice'), t('report.voiceSub'), 'big-tile--clay')}
        ${tile('#/add', 'store', t('report.addPlace'), t('report.addPlaceSub'))}
        ${tile('#/feedback?from=report', 'message-square-heart', t('nav.feedback'), t('fb.ctaSub'))}
        ${userPrefs.get().mine?.length ? tile('#/my', 'clipboard-list', t('report.track'), t('my.submissions')) : ''}
      </div>
    </section>
  </div>`;
}

// ── รายงานน้ำท่วม: 7 ขั้นตอน ──
function renderFlood(root, { query }) {
  const steps = ['flood.step1', 'flood.step2', 'flood.step3', 'flood.step4', 'flood.step5', 'flood.step6', 'flood.step7'];
  let step = 0;
  root.innerHTML = `<div class="page narrow">
    ${pageHead(t('flood.title'), t('flood.lead'), '#/report')}
    <ol class="stepper" aria-label="steps">${steps.map((k, i) => `<li data-i="${i}"><span>${i + 1}</span><em>${esc(t(k))}</em></li>`).join('')}</ol>
    <form id="flood-form" novalidate>
      <fieldset class="step" data-step="0"><legend>1. ${esc(t('flood.step1'))} <span class="req">*</span></legend><div id="picker"></div></fieldset>
      <fieldset class="step" data-step="1" hidden><legend>2. ${esc(t('flood.step2'))} <span class="req">*</span></legend>
        ${radioCards('level', FLOOD_LEVELS.map((l) => ({ value: l.id, label: t('flood.level.' + l.id), hint: t('flood.levelHint.' + l.id),
          lead: `<span class="lvl-dot lvl-dot--${l.id}" style="--c:${l.color};--tc:${l.text}">${l.n}</span>` })))}
      </fieldset>
      <fieldset class="step" data-step="2" hidden><legend>3. ${esc(t('flood.step3'))} <span class="req">*</span></legend>
        ${radioCards('passability', PASSABILITY.map((p) => ({ value: p, label: t('flood.pass.' + p) })))}
        <p class="notice">${icon('info', 16)} ${esc(t('flood.safetyNote'))}</p>
      </fieldset>
      <fieldset class="step" data-step="3" hidden><legend>4. ${esc(t('flood.step4'))}</legend>
        ${field(t('c.moreDetail'), `<textarea id="fd" name="detail" rows="4" maxlength="500"></textarea>`, { id: 'fd' })}
        ${field(t('flood.reporterRole'), roleSelect('role', 'resident'), { required: true })}
        ${field(t('c.name'), `<input id="fn" name="name" maxlength="80" autocomplete="name">`, { id: 'fn' })}
        ${field(t('c.contact'), `<input id="fc" name="contact" maxlength="120">`, { id: 'fc', hint: t('c.contactHint') })}
      </fieldset>
      <fieldset class="step" data-step="4" hidden><legend>5. ${esc(t('flood.step5'))}</legend><div id="photo"></div></fieldset>
      <fieldset class="step" data-step="5" hidden><legend>6. ${esc(t('flood.step6'))} <span class="req">*</span></legend>
        ${field(t('c.dateTime'), `<input id="fdt" type="datetime-local" name="observedAt" required value="${nowLocalInput()}" max="${nowLocalInput()}">`, { id: 'fdt', required: true })}
      </fieldset>
      <fieldset class="step" data-step="6" hidden><legend>7. ${esc(t('flood.step7'))}</legend><div id="review"></div>
        <p class="small muted">${icon('lock', 14)} ${esc(t('c.privacy'))}</p></fieldset>
      <div class="form-actions sticky-actions">
        <button type="button" class="btn btn--outline" data-act="prev">${icon('chevron-left', 18)}${esc(t('c.prev'))}</button>
        <button type="button" class="btn btn--primary" data-act="next">${esc(t('c.next'))}${icon('chevron-right', 18)}</button>
        <button type="submit" class="btn btn--primary" data-act="submit" hidden>${icon('megaphone', 18)}${esc(t('c.submit'))}</button>
      </div>
    </form>
  </div>`;

  const form = root.querySelector('#flood-form');
  const init = query.lat ? { lat: +query.lat, lng: +query.lng } : null;
  const picker = locationPicker(root.querySelector('#picker'), { initial: init, context: store.places() });
  const photo = photoInput(root.querySelector('#photo'));

  const stepValid = (i) => {
    if (i === 0 && !picker.get()) { toast(t('c.noPin'), 'warn'); return false; }
    const fs = form.querySelector(`[data-step="${i}"]`);
    const bad = [...fs.querySelectorAll('input,textarea,select')].find((x) => !x.checkValidity());
    if (bad) { bad.reportValidity?.(); toast(t('c.requiredMsg'), 'warn'); return false; }
    if (i === 1 && !form.level.value) { toast(t('c.requiredMsg'), 'warn'); return false; }
    if (i === 2 && !form.passability.value) { toast(t('c.requiredMsg'), 'warn'); return false; }
    return true;
  };
  const show = (i) => {
    step = i;
    form.querySelectorAll('.step').forEach((fs) => { fs.hidden = +fs.dataset.step !== i; });
    root.querySelectorAll('.stepper li').forEach((li) => { li.classList.toggle('is-done', +li.dataset.i < i); li.classList.toggle('is-on', +li.dataset.i === i); li.toggleAttribute('aria-current', +li.dataset.i === i); });
    form.querySelector('[data-act="prev"]').disabled = i === 0;
    form.querySelector('[data-act="next"]').hidden = i === steps.length - 1;
    form.querySelector('[data-act="submit"]').hidden = i !== steps.length - 1;
    if (i === 0) setTimeout(() => picker.map?.invalidateSize(), 50);
    if (i === 6) {
      const loc = picker.get(); const fd = new FormData(form);
      root.querySelector('#review').innerHTML = `<dl class="facts">
        <dt>${esc(t('c.location'))}</dt><dd class="mono">${loc.lat}, ${loc.lng}</dd>
        <dt>${esc(t('flood.level'))}</dt><dd>${floodLevelChip(fd.get('level'))}</dd>
        <dt>${esc(t('flood.pass'))}</dt><dd>${esc(t('flood.pass.' + fd.get('passability')))}</dd>
        <dt>${esc(t('c.moreDetail'))}</dt><dd>${esc(fd.get('detail') || '-')}</dd>
        <dt>${esc(t('c.photo'))}</dt><dd>${photo.get() ? `<img class="review-img" src="${photo.get()}" alt="">` : '-'}</dd>
        <dt>${esc(t('c.dateTime'))}</dt><dd>${esc(fmtDateTime(new Date(fd.get('observedAt')).toISOString()))}</dd></dl>`;
    }
    form.querySelector(`[data-step="${i}"] legend`)?.focus?.();
  };
  on(form, 'click', '[data-act="next"]', () => { if (stepValid(step)) show(step + 1); });
  on(form, 'click', '[data-act="prev"]', () => show(Math.max(0, step - 1)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const loc = picker.get();
    try {
      const rec = store.addFlood({
        lat: loc.lat, lng: loc.lng, level: fd.get('level'), passability: fd.get('passability'),
        detail: (fd.get('detail') || '').trim(), observedAt: new Date(fd.get('observedAt')).toISOString(),
        reporter: { name: (fd.get('name') || '').trim(), role: fd.get('role'), contact: (fd.get('contact') || '').trim() },
        photo: photo.get(),
      });
      userPrefs.addMine('flood', rec.id);
      root.querySelector('.page').innerHTML = successPanel({ title: t('c.sent'), message: t('flood.done'), ticket: rec.id,
        actions: `<a class="btn btn--primary" href="#/map?layers=flood">${icon('map', 18)}${esc(t('c.viewOnMap'))}</a><a class="btn btn--outline" href="#/my">${esc(t('report.track'))}</a>` });
    } catch { /* แจ้งเตือนพื้นที่เต็มผ่าน store:quota แล้ว */ }
  });
  show(0);
}

// ── รายงานขยะ ──
function renderWaste(root, { query }) {
  root.innerHTML = `<div class="page narrow">
    ${pageHead(t('waste.title'), t('waste.lead'), '#/report')}
    <form id="waste-form" class="form" novalidate>
      ${field(t('c.location'), '<div id="picker"></div>', { required: true })}
      <fieldset><legend>${esc(t('waste.type'))} <span class="req">*</span></legend>
        <div class="seg seg--wrap">${WASTE_TYPES.map((x, i) => `<label><input type="radio" name="type" value="${x}" ${i === 0 ? 'checked' : ''} required><span>${esc(t('waste.type.' + x))}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>${esc(t('waste.amount'))} <span class="req">*</span></legend>
        <div class="seg">${WASTE_AMOUNTS.map((x, i) => `<label><input type="radio" name="amount" value="${x}" ${i === 1 ? 'checked' : ''} required><span>${esc(t('waste.amount.' + x))}</span></label>`).join('')}</div></fieldset>
      ${field(t('c.photo'), '<div id="photo"></div>')}
      ${field(t('c.moreDetail'), `<textarea id="wd" name="detail" rows="3" maxlength="500"></textarea>`, { id: 'wd' })}
      ${field(t('c.dateTime'), `<input id="wdt" type="datetime-local" name="observedAt" required value="${nowLocalInput()}" max="${nowLocalInput()}">`, { id: 'wdt', required: true })}
      ${field(t('flood.reporterRole'), roleSelect('role', 'tourist'), { required: true })}
      ${field(t('c.name'), `<input id="wn" name="name" maxlength="80" autocomplete="name">`, { id: 'wn' })}
      ${field(t('c.contact'), `<input id="wc" name="contact" maxlength="120">`, { id: 'wc', hint: t('c.contactHint') })}
      <p class="small muted">${icon('lock', 14)} ${esc(t('c.privacy'))}</p>
      <div class="form-actions"><button type="submit" class="btn btn--primary btn--lg">${icon('megaphone', 18)}${esc(t('c.submit'))}</button></div>
    </form>
  </div>`;
  const form = root.querySelector('#waste-form');
  const init = query.lat ? { lat: +query.lat, lng: +query.lng } : null;
  const picker = locationPicker(root.querySelector('#picker'), { initial: init, context: store.places() });
  const photo = photoInput(root.querySelector('#photo'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!picker.get()) { toast(t('c.noPin'), 'warn'); root.querySelector('#picker').scrollIntoView({ block: 'center' }); return; }
    if (!validate(form)) return;
    const fd = new FormData(form); const loc = picker.get();
    try {
      const rec = store.addWaste({
        lat: loc.lat, lng: loc.lng, type: fd.get('type'), amount: fd.get('amount'), detail: (fd.get('detail') || '').trim(),
        observedAt: new Date(fd.get('observedAt')).toISOString(), photo: photo.get(),
        reporter: { name: (fd.get('name') || '').trim(), role: fd.get('role'), contact: (fd.get('contact') || '').trim() },
      });
      userPrefs.addMine('waste', rec.id);
      const bins = nearest(loc, store.places().filter((p) => p.category === 'bin'), 1);
      root.querySelector('.page').innerHTML = successPanel({ title: t('c.sent'), message: t('waste.done'), ticket: rec.id,
        actions: `<a class="btn btn--primary" href="#/map?layers=waste,bins">${icon('map', 18)}${esc(t('c.viewOnMap'))}</a><a class="btn btn--outline" href="#/my">${esc(t('report.track'))}</a>` })
        + (bins.length ? `<div class="narrow">${mascotBubble('mascot.m4', { size: 56 })}<h3 class="h-sm">${esc(t('waste.nearestBin'))}</h3><div class="place-list">${placeRow(bins[0].item, fmtDistance(bins[0].d))}</div></div>` : '');
      on(root, 'click', '[data-place]', (ev, b) => { location.hash = `#/place/${b.dataset.place}`; });
    } catch { /* quota */ }
  });
}

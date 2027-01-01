// หน้าสำรวจเกาะเกร็ด: ระบบจัดเส้นทาง + เส้นทางแนะนำ + หมวดสถานที่
import { t, tl, fmtDistance, fmtDuration } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { planRoute, routeStats, planStats, canVisit } from '../lib/planner.js';
import { floodsNear } from '../lib/reports.js';
import { getQuest, startQuest, questDone, routeOf, saveMyRoute, MINE } from '../lib/quest.js';
import { COSTUMES, costumeFor, starsFor } from '../lib/story.js';
import { ongSvg } from '../components/ong.js';
import { placeCard, pageHead, sectionHead, catBadge, placeFlags } from '../components/ui.js';
import { createMap, routeLayer, placeIcon, mapAvailable, L } from '../components/map.js';

const THEME_ICON = { pottery: 'amphora', food: 'utensils', culture: 'church', bike: 'bike', photo: 'camera' };
const LIKE_IC = { pottery: 'amphora', food: 'utensils', culture: 'church', photo: 'camera', community: 'store' };
let plannerState = { minutes: 180, interests: ['pottery', 'community'], mode: 'walk', avoidFlood: true };

export function routeCard(r) {
  const stops = r.stops.map((id) => store.place(id)).filter(Boolean);
  const st = routeStats(stops, r.mode);
  const floodHit = stops.some((p) => floodsNear(p).length);
  return `<a class="route-card" href="#/route/${esc(r.id)}">
    <span class="route-card__ic">${icon(THEME_ICON[r.theme] || 'route', 26)}</span>
    <span class="route-card__body">
      <strong>${esc(tl(r.name))}</strong>
      <small>${esc(tl(r.summary))}</small>
      <span class="route-card__meta">
        <span>${icon('clock', 14)}${esc(fmtDuration(st.minutes))}</span>
        <span>${icon(r.mode === 'bike' ? 'bike' : 'footprints', 14)}${esc(t(r.mode === 'bike' ? 'explore.bikeMode' : 'explore.walk'))}</span>
        <span>${icon('map-pin', 14)}${esc(t('explore.stops', { n: stops.length }))}</span>
      </span>
      ${floodHit ? `<span class="badge badge--stale">${icon('waves', 12)}${esc(t('explore.floodWarn'))}</span>` : ''}
    </span>${icon('chevron-right', 20, 'muted')}</a>`;
}


/** ส่วนจัดเส้นทางเอง (อยู่ในหน้าน้องโอ่งอ่าง) */
export function plannerHtml() {
  const s = plannerState;
  return `<section id="planner" class="planner anchor">
      <div class="planner__head"><h2>${esc(t('explore.planner'))}</h2></div>
      <form class="planner__form" id="plan-form">
        <fieldset><legend>${esc(t('explore.duration'))}</legend><div class="seg">
          ${[60, 180, 420].map((m) => `<label><input type="radio" name="minutes" value="${m}" ${s.minutes === m ? 'checked' : ''}><span>${esc(t('explore.d' + m))}</span></label>`).join('')}
        </div></fieldset>
        <fieldset><legend>${esc(t('explore.interest'))}</legend><div class="seg seg--tiles">
          ${['pottery', 'food', 'culture', 'photo', 'community'].map((i) => `<label><input type="checkbox" name="interests" value="${i}" ${s.interests.includes(i) ? 'checked' : ''}><span>${icon(LIKE_IC[i], 20)}${esc(t('explore.i.' + i))}</span></label>`).join('')}
        </div></fieldset>
        <fieldset><legend>${esc(t('explore.mode'))}</legend><div class="seg">
          <label><input type="radio" name="mode" value="walk" ${s.mode === 'walk' ? 'checked' : ''}><span>${icon('footprints', 16)}${esc(t('explore.walk'))}</span></label>
          <label><input type="radio" name="mode" value="bike" ${s.mode === 'bike' ? 'checked' : ''}><span>${icon('bike', 16)}${esc(t('explore.bikeMode'))}</span></label>
        </div></fieldset>
        <label class="check"><input type="checkbox" name="avoidFlood" ${s.avoidFlood ? 'checked' : ''}><span>${esc(t('explore.avoidFlood'))}</span></label>
        <button class="btn btn--primary" type="submit">${icon('route', 20)}${esc(t('explore.generate'))}</button>
      </form>
      <div id="plan-result" aria-live="polite"></div>
    </section>`;
}

export function mountPlanner(root) {
  const form = root.querySelector('#plan-form');
  const resultEl = root.querySelector('#plan-result');
  let resultMap, plan = null; // plan = { start, stops, mode, avoided } แก้ไขได้ก่อนออกเดินทาง

  function run() {
    const fd = new FormData(form);
    plannerState = { minutes: +fd.get('minutes'), interests: fd.getAll('interests'), mode: fd.get('mode'), avoidFlood: fd.get('avoidFlood') === 'on' };
    const res = planRoute(store.places().filter((p) => p.published !== false), plannerState);
    plan = res.stops.length ? { start: res.start, stops: res.stops.map((s) => s.place), mode: plannerState.mode, avoided: res.avoided } : null;
    draw();
  }

  function draw() {
    resultMap?.remove(); resultMap = null;
    if (!plan) { resultEl.innerHTML = `<p class="notice notice--warn">${esc(t('explore.noRoute'))}</p>`; return; }
    const { start, stops, mode } = plan, st = planStats(start, stops, mode), last = stops.length - 1;
    const more = store.places().filter((p) => p.published !== false && canVisit(p) && !stops.includes(p));
    const groups = [...new Set(more.map((p) => p.category))];
    const tool = (act, i, ic, off) => `<button type="button" data-plan="${act}" data-i="${i}" ${off ? 'disabled' : ''} aria-label="${esc(t('plan.' + act, { p: tl(stops[i].name) }))}">${icon(ic, 18)}</button>`;
    resultEl.innerHTML = `<div class="plan-result">
      <h3>${esc(t('explore.result'))}</h3>
      <p class="plan-total">${icon('clock', 18)} ${esc(t('explore.total', { t: fmtDuration(st.minutes), d: fmtDistance(st.meters) }))}</p>
      ${plan.avoided ? `<p class="notice">${icon('waves', 16)} ${esc(t('explore.why.floodAvoided', { n: plan.avoided }))}</p>` : ''}
      <ol class="stops">
        ${start ? `<li class="stop stop--start"><span class="stop__n">1</span><span><b>${esc(t('explore.start'))}:</b> ${esc(tl(start.name))}</span></li>` : ''}
        ${stops.map((p, i) => `<li class="stop"><span class="stop__n">${i + (start ? 2 : 1)}</span>
          <div class="plan-stop"><a href="#/place/${esc(p.id)}"><strong>${esc(tl(p.name))}</strong><small>${esc(t('cat.' + p.category))}</small></a>
            <span class="plan-tools">${tool('up', i, 'chevron-up', !i)}${tool('down', i, 'chevron-down', i === last)}${tool('del', i, 'x', stops.length === 1)}</span></div></li>`).join('')}
      </ol>
      ${more.length ? `<label class="plan-add"><span>${esc(t('plan.add'))}</span><select id="plan-add"><option value="">${esc(t('plan.choose'))}</option>
        ${groups.map((c) => `<optgroup label="${esc(t('cat.' + c))}">${more.filter((p) => p.category === c).map((p) => `<option value="${esc(p.id)}">${esc(tl(p.name))}</option>`).join('')}</optgroup>`).join('')}</select></label>` : ''}
      <div class="mini-map" id="plan-map"></div>
      <p class="small muted">${esc(t('explore.disclaimer'))}</p>
      <div class="plan-go">${ongSvg({ size: 76, wear: ['star'], cls: 'ong--idle' })}<div><b>${esc(t('story.title'))}</b><small>${icon(COSTUMES.star.ic, 15)} ${esc(t('story.rewardPreview', { c: tl(COSTUMES.star.name) }))}</small></div></div>
      <div class="plan-btns"><button type="button" class="btn btn--primary" data-plan="go">${esc(t('quest.start'))}</button>
        <a class="btn btn--outline" href="#/map?route=plan:${[start, ...stops].filter(Boolean).map((p) => encodeURIComponent(p.id)).join(',')}">${esc(t('explore.showOnMap'))}</a></div>
    </div>`;
    if (mapAvailable()) {
      const all = [start, ...stops].filter(Boolean);
      resultMap = createMap(resultEl.querySelector('#plan-map'));
      routeLayer(all).addTo(resultMap);
      resultMap.fitBounds(L.latLngBounds(all.map((p) => [p.lat, p.lng])), { padding: [30, 30] });
    }
  }

  on(resultEl, 'click', '[data-plan]', (e, b) => {
    const act = b.dataset.plan, i = +b.dataset.i, s = plan.stops;
    if (act === 'go') {
      const all = [plan.start, ...s].filter(Boolean);
      saveMyRoute({ stops: all.map((p) => p.id), mode: plan.mode, stats: planStats(plan.start, s, plan.mode) });
      startQuest(MINE);
      location.hash = `#/nav/${encodeURIComponent(all[0].id)}?quest=1`;
      return;
    }
    if (act === 'del') s.splice(i, 1);
    else { const k = act === 'up' ? i - 1 : i + 1; [s[i], s[k]] = [s[k], s[i]]; }
    draw();
    // คืนโฟกัสให้ปุ่มเดิมหลังวาดรายการใหม่
    const at = act === 'del' ? Math.min(i, s.length - 1) : act === 'up' ? i - 1 : i + 1;
    const same = resultEl.querySelector(`[data-plan="${act}"][data-i="${at}"]`);
    (same?.disabled ? same.parentElement.querySelector('button:not([disabled])') : same)?.focus({ preventScroll: true });
  });
  on(resultEl, 'change', '#plan-add', (e, el) => { const p = store.place(el.value); if (p) { plan.stops.push(p); draw(); resultEl.querySelector('#plan-add')?.focus({ preventScroll: true }); } });
  form.addEventListener('submit', (e) => { e.preventDefault(); run(); resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  return () => resultMap?.remove();
}

export function renderRoute(root, { params }) {
  const r = routeOf(params[0]);
  if (!r) { root.innerHTML = `<section class="page narrow center"><h1>${esc(t('c.notFound'))}</h1><a class="btn btn--primary" href="#/ong">${esc(t('nav.explore'))}</a></section>`; return; }
  const stops = r.stops.map((id) => store.place(id)).filter(Boolean);
  const st = r.stats || routeStats(stops, r.mode);
  const q = getQuest(r.id), done = questDone(r.id);
  root.innerHTML = `<div class="page">
    ${pageHead(tl(r.name), tl(r.summary), '#/ong#routes')}
    <div class="route-page">
      <div>
        <div class="quest-box quest-box--story">
          <div class="quest-box__hero">${ongSvg({ size: 104, yay: !!done, wear: [costumeFor(r)], cls: 'ong--idle' })}
            <div><b>${esc(t('story.title'))}</b>
            <small>${icon(COSTUMES[costumeFor(r)].ic, 15)} ${esc(t('story.rewardPreview', { c: tl(COSTUMES[costumeFor(r)].name) }))}</small>
            ${done ? `<span class="story-stars story-stars--sm">${'★'.repeat(starsFor(done.best ?? done.helped ?? 0, done.total))}<span>${'★'.repeat(3 - starsFor(done.best ?? done.helped ?? 0, done.total))}</span></span>` : ''}</div></div>
          ${q ? `<a class="btn btn--primary btn--lg" href="#/nav/${esc(stops[q.i]?.id || '')}?quest=1" data-act="q-resume">${icon('navigation', 20)}${esc(t('quest.resume', { n: q.i + 1 }))}</a>
              <button type="button" class="btn btn--outline" data-act="q-start">${icon('refresh-cw', 18)}${esc(t('quest.restart'))}</button>`
            : `<button type="button" class="btn btn--primary btn--lg" data-act="q-start">${icon('flag', 20)}${esc(t('quest.start'))}</button>`}
          ${done ? `<span class="badge badge--v-verified">${icon('circle-check', 12)}${esc(t('quest.completed'))}</span>` : ''}
          <p class="small">${esc(t('quest.how'))}</p>
        </div>
        <p class="plan-total">${icon('clock', 18)} ${esc(t('explore.total', { t: fmtDuration(st.minutes), d: fmtDistance(st.meters) }))}
          · ${icon(r.mode === 'bike' ? 'bike' : 'footprints', 18)} ${esc(t(r.mode === 'bike' ? 'explore.bikeMode' : 'explore.walk'))}</p>
        <ol class="stops">${stops.map((p, i) => {
          const fl = floodsNear(p);
          const ok = q && q.done.includes(p.id);
          return `<li class="stop ${ok ? 'is-done' : ''} ${q && q.i === i ? 'is-cur' : ''}"><span class="stop__n">${ok ? icon('check', 16) : i + 1}</span><a href="#/place/${esc(p.id)}">
            <strong>${esc(tl(p.name))}</strong><small>${esc(tl(p.summary))}</small>
            <span class="badges">${catBadge(p.category)}${placeFlags(p)}${fl.length ? `<span class="badge badge--stale">${icon('waves', 12)}${esc(t('access.floodNearby'))}</span>` : ''}</span></a></li>`;
        }).join('')}</ol>
        <p class="small muted">${esc(t('explore.disclaimer'))}</p>
        <a class="btn btn--outline btn--block" href="#/map?route=${esc(r.id)}">${icon('map', 18)}${esc(t('explore.showOnMap'))}</a>
      </div>
      <div class="mini-map mini-map--tall" id="route-map"></div>
    </div>
  </div>`;
  root.querySelector('[data-act="q-start"]')?.addEventListener('click', () => {
    startQuest(r.id);
    location.hash = `#/nav/${encodeURIComponent(stops[0].id)}?quest=1`;
  });
  let map;
  if (mapAvailable() && stops.length) {
    map = createMap(root.querySelector('#route-map'));
    stops.forEach((p) => L.marker([p.lat, p.lng], { icon: placeIcon(p), title: tl(p.name) }).on('click', () => { location.hash = `#/place/${p.id}`; }).addTo(map));
    routeLayer(stops).addTo(map);
    map.fitBounds(L.latLngBounds(stops.map((p) => [p.lat, p.lng])), { padding: [30, 30] });
  }
  return () => map?.remove();
}

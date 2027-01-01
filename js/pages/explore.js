// หน้าสำรวจเกาะเกร็ด: ระบบจัดเส้นทาง + เส้นทางแนะนำ + หมวดสถานที่
import { t, tl, fmtDistance, fmtDuration } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { planRoute, routeStats } from '../lib/planner.js';
import { floodsNear } from '../lib/reports.js';
import { getQuest, startQuest, questDone } from '../lib/quest.js';
import { COSTUMES, costumeFor, starsFor } from '../lib/story.js';
import { ongSvg } from '../components/ong.js';
import { placeCard, pageHead, sectionHead, catBadge, placeFlags } from '../components/ui.js';
import { createMap, routeLayer, placeIcon, mapAvailable, L } from '../components/map.js';

const THEME_ICON = { pottery: 'amphora', food: 'utensils', culture: 'church', bike: 'bike', photo: 'camera' };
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


export function render(root) {
  const routes = store.routes();
  const s = plannerState;
  root.innerHTML = `<div class="page">
    ${pageHead(t('explore.title'), t('explore.sub'))}

    <section id="routes" class="anchor">
      ${sectionHead(t('explore.routes'))}
      <div class="route-list">${routes.map(routeCard).join('')}</div>
    </section>


    <section id="planner" class="planner anchor">
      <div class="planner__head"><h2>${esc(t('explore.planner'))}</h2><p class="muted">${esc(t('explore.plannerSub'))}</p></div>
      <form class="planner__form" id="plan-form">
        <fieldset><legend>${esc(t('explore.duration'))}</legend><div class="seg">
          ${[60, 180, 420].map((m) => `<label><input type="radio" name="minutes" value="${m}" ${s.minutes === m ? 'checked' : ''}><span>${esc(t('explore.d' + m))}</span></label>`).join('')}
        </div></fieldset>
        <fieldset><legend>${esc(t('explore.interest'))}</legend><div class="seg seg--wrap">
          ${['pottery', 'food', 'culture', 'photo', 'community'].map((i) => `<label><input type="checkbox" name="interests" value="${i}" ${s.interests.includes(i) ? 'checked' : ''}><span>${esc(t('explore.i.' + i))}</span></label>`).join('')}
        </div></fieldset>
        <fieldset><legend>${esc(t('explore.mode'))}</legend><div class="seg">
          <label><input type="radio" name="mode" value="walk" ${s.mode === 'walk' ? 'checked' : ''}><span>${icon('footprints', 16)}${esc(t('explore.walk'))}</span></label>
          <label><input type="radio" name="mode" value="bike" ${s.mode === 'bike' ? 'checked' : ''}><span>${icon('bike', 16)}${esc(t('explore.bikeMode'))}</span></label>
        </div></fieldset>
        <label class="check"><input type="checkbox" name="avoidFlood" ${s.avoidFlood ? 'checked' : ''}><span>${esc(t('explore.avoidFlood'))}</span></label>
        <button class="btn btn--primary btn--lg" type="submit">${icon('route', 20)}${esc(t('explore.generate'))}</button>
      </form>
      <div id="plan-result" aria-live="polite"></div>
    </section>

  </div>`;

  const form = root.querySelector('#plan-form');
  const resultEl = root.querySelector('#plan-result');
  let resultMap;

  function run() {
    const fd = new FormData(form);
    plannerState = { minutes: +fd.get('minutes'), interests: fd.getAll('interests'), mode: fd.get('mode'), avoidFlood: fd.get('avoidFlood') === 'on' };
    const res = planRoute(store.places(), plannerState);
    resultMap?.remove(); resultMap = null;
    if (!res.stops.length) { resultEl.innerHTML = `<p class="notice notice--warn">${esc(t('explore.noRoute'))}</p>`; return; }
    const ids = res.stops.map((s) => s.place.id);
    const why = (r) => r.reasons.map((k) => t('explore.why.' + k)).join(' · ');
    resultEl.innerHTML = `<div class="plan-result">
      <h3>${esc(t('explore.result'))}</h3>
      <p class="plan-total">${icon('clock', 18)} ${esc(t('explore.total', { t: fmtDuration(res.minutes), d: fmtDistance(res.meters) }))}</p>
      ${res.avoided ? `<p class="notice">${icon('waves', 16)} ${esc(t('explore.why.floodAvoided', { n: res.avoided }))}</p>` : ''}
      <ol class="stops">
        <li class="stop stop--start"><span class="stop__n">${icon('ship', 14)}</span><span><b>${esc(t('explore.start'))}:</b> ${esc(tl(res.start?.name))}</span></li>
        ${res.stops.map((s, i) => `<li class="stop"><span class="stop__n">${i + 1}</span>
          <a href="#/place/${esc(s.place.id)}"><strong>${esc(tl(s.place.name))}</strong>
          <small>${esc(t('cat.' + s.place.category))} · ${esc(t('c.minutes', { n: Math.round(s.travel) }))} → ${esc(t('c.minutes', { n: s.visit }))}</small>
          ${why(s) ? `<small class="why">${icon('lightbulb', 12)} ${esc(t('explore.why'))}: ${esc(why(s))}</small>` : ''}</a></li>`).join('')}
      </ol>
      <div class="mini-map" id="plan-map"></div>
      <p class="small muted">${esc(t('explore.disclaimer'))}</p>
      <a class="btn btn--primary" href="#/map?route=plan:${ids.map(encodeURIComponent).join(',')}">${icon('map', 18)}${esc(t('explore.showOnMap'))}</a>
    </div>`;
    if (mapAvailable()) {
      const stops = [res.start, ...res.stops.map((s) => s.place)].filter(Boolean);
      resultMap = createMap(resultEl.querySelector('#plan-map'));
      routeLayer(stops).addTo(resultMap);
      resultMap.fitBounds(L.latLngBounds(stops.map((p) => [p.lat, p.lng])), { padding: [30, 30] });
    }
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); run(); resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  return () => resultMap?.remove();
}

export function renderRoute(root, { params }) {
  const r = store.route(params[0]);
  if (!r) { root.innerHTML = `<section class="page narrow center"><h1>${esc(t('c.notFound'))}</h1><a class="btn btn--primary" href="#/explore">${esc(t('nav.explore'))}</a></section>`; return; }
  const stops = r.stops.map((id) => store.place(id)).filter(Boolean);
  const st = routeStats(stops, r.mode);
  const q = getQuest(r.id), done = questDone(r.id);
  root.innerHTML = `<div class="page">
    ${pageHead(tl(r.name), tl(r.summary), '#/explore#routes')}
    <div class="route-page">
      <div>
        <div class="quest-box quest-box--story">
          <div class="quest-box__hero">${ongSvg({ size: 64, need: done ? null : 'crack', yay: !!done, wear: done ? [costumeFor(r)] : [] })}
            <div><b>${esc(t('story.title'))}</b>
            <small>${icon(COSTUMES[costumeFor(r)].ic, 15)} ${esc(t('story.rewardPreview', { c: tl(COSTUMES[costumeFor(r)].name) }))}</small>
            ${done ? `<span class="story-stars story-stars--sm">${'★'.repeat(starsFor(done.best ?? done.helped ?? 0, done.total))}<span>${'★'.repeat(3 - starsFor(done.best ?? done.helped ?? 0, done.total))}</span></span>` : ''}</div></div>
          ${q ? `<a class="btn btn--primary btn--lg" href="#/nav/${esc(stops[q.i]?.id || '')}?quest=1" data-act="q-resume">${icon('navigation', 20)}${esc(t('quest.resume', { n: q.i + 1 }))}</a>
              <button type="button" class="btn btn--outline" data-act="q-start">${icon('refresh-cw', 18)}${esc(t('quest.restart'))}</button>`
            : `<button type="button" class="btn btn--primary btn--lg" data-act="q-start">${icon('flag', 20)}${esc(t('quest.start'))}</button>`}
          ${done ? `<span class="badge badge--v-verified">${icon('circle-check', 12)}${esc(t('quest.completed'))}</span>` : ''}
          <p class="small muted">${esc(t('quest.how'))}</p>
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
        <a class="btn btn--outline" href="#/map?route=${esc(r.id)}">${icon('map', 18)}${esc(t('explore.showOnMap'))}</a>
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

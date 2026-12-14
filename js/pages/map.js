// หน้าแผนที่ท่องเที่ยว (ฟังก์ชันหลัก)
// มือถือ: แผนที่เต็มจอ + ช่องค้นหาลอยด้านบน + Bottom Sheet
// แท็บเล็ต/เดสก์ท็อป: แผงรายการ/รายละเอียดด้านซ้าย + แผนที่
import { t, tl, fmtDistance, fmtDateTime, timeAgo } from '../i18n/index.js';
import { store, userPrefs } from '../data/store.js';
import { CATEGORIES, getCategory } from '../data/categories.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { distance, nearest, directionsUrl, geoUri } from '../lib/geo.js';
import { visibleFloods, openWaste, floodsNear } from '../lib/reports.js';
import { toast } from '../lib/toast.js';
import { createMap, placeIcon, floodIcon, wasteIcon, liveUserIcon, showUser, isNearIsland, routeLayer, mapAvailable, L } from '../components/map.js';
import { placeRow, placeFlags, catBadge, floodCard, wasteCard, placeThumb, coordBadge } from '../components/ui.js';
import { mascotBubble } from '../components/mascot.js';
import { sharePlace } from './place.js';
import { tracker, startTracking, stopTracking, enableCompass } from '../lib/tracker.js';
import { nearAlertsOn, setNearAlerts } from '../lib/nearby.js';

// หมวดที่ไม่ทำปุ่มกรอง (มีสถานที่น้อยเกินไป — ยังเห็นหมุดบนแผนที่ตามปกติ)
const NO_CHIP = new Set(['attraction']);
const DEFAULT_LAYERS = ['places', 'services', 'bins', 'waste', 'flood', 'routes'];
let lastView = null; // จำมุมมองแผนที่เมื่อสลับหน้า/ภาษา
let lastUserLoc = null;
let lastFollow = true; // จำว่ากำลังให้แผนที่เลื่อนตามผู้ใช้อยู่หรือไม่ (เมื่อสลับหน้า)

export function render(root, { query }) {
  const state = {
    q: query.q || '',
    cats: new Set(query.cat ? query.cat.split(',').filter((c) => !NO_CHIP.has(c)) : []),
    // ?layers=flood → เน้นชั้นข้อมูลนั้น (ยังคงแสดงสถานที่และบริการ)
    layers: new Set(query.layers ? ['places', 'services', 'routes', ...query.layers.split(',')] : DEFAULT_LAYERS),
    selected: query.place || null,
    routeId: query.route || null,
    sheet: query.place ? 'half' : 'peek',
    sortNear: false,
  };

  // แสดงเฉพาะหมวดที่มีสถานที่จริง (หมวดว่างจะโผล่เองเมื่อผู้ดูแลเพิ่มสถานที่ในหมวดนั้น)
  const usedCats = new Set(store.places().map((p) => p.category));
  root.innerHTML = `
  <section class="mapview" data-sheet="${state.sheet}" aria-label="${esc(t('nav.mapFull'))}">
    <div class="mapview__map" id="kk-map" role="application" aria-label="${esc(t('nav.mapFull'))}"></div>
    <div class="mapview__panel">
      <div class="map-search">
        <form class="search-box search-box--map" role="search">
          <label class="sr-only" for="ms">${esc(t('map.searchPh'))}</label>
          ${icon('search', 20)}
          <input id="ms" type="search" value="${esc(state.q)}" placeholder="${esc(t('map.searchPh'))}" autocomplete="off" enterkeyhint="search">
          <button type="button" class="btn btn--ghost btn--icon" data-act="clear-q" aria-label="${esc(t('c.close'))}" ${state.q ? '' : 'hidden'}>${icon('x', 18)}</button>
        </form>
        <div class="chips" role="group" aria-label="${esc(t('map.filter'))}">
          <button type="button" class="chip" data-cat="" aria-pressed="${state.cats.size === 0}">${esc(t('c.all'))}</button>
          ${CATEGORIES.filter((c) => (usedCats.has(c.id) && !NO_CHIP.has(c.id)) || state.cats.has(c.id)).map((c) => `<button type="button" class="chip" data-cat="${c.id}" style="--c:${c.color}" aria-pressed="${state.cats.has(c.id)}">${icon(c.icon, 15)}${esc(t('cat.' + c.id))}</button>`).join('')}
        </div>
      </div>
      <div class="sheet" id="sheet">
        <button type="button" class="sheet__handle" data-act="sheet-toggle" aria-label="${esc(t('map.showList'))}"><span></span></button>
        <div class="sheet__body" id="sheet-body"></div>
      </div>
    </div>
    <div class="map-tools">
      <button type="button" class="fab" data-act="layers" aria-haspopup="true" aria-expanded="false" title="${esc(t('layer.title'))}">${icon('layers', 22)}<span class="sr-only">${esc(t('layer.title'))}</span></button>
      <button type="button" class="fab fab--locate" data-act="locate" data-mode="off" aria-pressed="false" title="${esc(t('map.locate'))}">${icon('locate-fixed', 22)}<span class="sr-only">${esc(t('map.locate'))}</span></button>
      <button type="button" class="fab" data-act="legend" title="${esc(t('map.legend'))}">${icon('circle-help', 22)}<span class="sr-only">${esc(t('map.legend'))}</span></button>
      <div class="layer-pop" id="layer-pop" hidden></div>
    </div>
    <div class="track-bar" id="track-bar" hidden role="status"></div>
    <div class="map-notes">
      <p class="map-note" id="tile-err" hidden>${icon('wifi-off', 14)} ${esc(t('map.tileError'))}</p>
    </div>
  </section>`;

  const panel = root.querySelector('.mapview');
  const sheetBody = root.querySelector('#sheet-body');
  const input = root.querySelector('#ms');

  if (!mapAvailable()) {
    root.querySelector('#kk-map').innerHTML = `<div class="map-fallback">${icon('wifi-off', 32)}<p>${esc(t('map.tileError'))}</p></div>`;
  }
  const map = mapAvailable() ? createMap(root.querySelector('#kk-map'), {
    center: lastView?.center, zoom: lastView?.zoom,
    onTileError: () => {}, // ใช้แผนที่ฝังในไฟล์แทนโดยอัตโนมัติ ไม่ต้องแจ้งผู้ใช้
  }) : null;

  const groups = map ? { places: L.layerGroup().addTo(map), flood: L.layerGroup().addTo(map), waste: L.layerGroup().addTo(map), route: L.layerGroup().addTo(map), line: L.layerGroup().addTo(map) } : null;
  const markers = new Map();
  const userRef = {};

  // เส้นทางที่ผู้ดูแลกำหนด (route=r-xxx) หรือเส้นทางที่ระบบจัดให้ (route=plan:id1,id2,…)
  function currentRoute() {
    if (!state.routeId) return null;
    if (state.routeId.startsWith('plan:')) {
      return { id: state.routeId, plan: true, name: { th: t('explore.result'), en: t('explore.result'), zh: t('explore.result') }, stops: state.routeId.slice(5).split(',') };
    }
    return store.route(state.routeId);
  }

  // ── ข้อมูลที่ผ่านตัวกรอง ──
  const matchQ = (p) => {
    if (!state.q) return true;
    const q = state.q.toLowerCase();
    return [p.name?.th, p.name?.en, p.name?.zh, p.summary?.th, p.summary?.en, p.summary?.zh, t('cat.' + p.category)]
      .some((s) => s && s.toLowerCase().includes(q));
  };
  const layerOk = (p) => state.layers.has(getCategory(p.category).layer);
  const filtered = () => store.places().filter((p) => layerOk(p) && (state.cats.size === 0 || state.cats.has(p.category)) && matchQ(p));

  function drawMarkers() {
    if (!map) return;
    groups.places.clearLayers(); groups.flood.clearLayers(); groups.waste.clearLayers(); markers.clear();
    for (const p of filtered()) {
      const m = L.marker([p.lat, p.lng], { icon: placeIcon(p, p.id === state.selected), title: tl(p.name), alt: tl(p.name), riseOnHover: true, zIndexOffset: p.id === state.selected ? 1000 : 0 });
      m.on('click', () => select(p.id));
      m.bindTooltip(esc(tl(p.name)), { direction: 'top', offset: [0, -34] });
      m.addTo(groups.places); markers.set(p.id, m);
    }
    if (state.layers.has('flood')) for (const r of visibleFloods()) {
      L.marker([r.lat, r.lng], { icon: floodIcon(r), title: t('cat.flood'), zIndexOffset: 500 })
        .on('click', () => showReport('flood', r)).addTo(groups.flood);
    }
    if (state.layers.has('waste')) for (const r of openWaste()) {
      L.marker([r.lat, r.lng], { icon: wasteIcon(r), title: t('cat.waste'), zIndexOffset: 400 })
        .on('click', () => showReport('waste', r)).addTo(groups.waste);
    }
  }

  function drawRoute() {
    if (!map) return;
    groups.route.clearLayers();
    const r = currentRoute();
    if (!r || !state.layers.has('routes')) return;
    const stops = r.stops.map((id) => store.place(id)).filter(Boolean);
    if (stops.length < 2) return;
    routeLayer(stops).addTo(groups.route);
    if (!state.selected) map.fitBounds(L.latLngBounds(stops.map((s) => [s.lat, s.lng])), { padding: [40, 40] });
  }

  // ── เนื้อหาใน Sheet / แผงด้านข้าง ──
  function renderList() {
    const list = filtered();
    const origin = lastUserLoc;
    let rows = list.map((p) => ({ p, d: origin ? distance(origin, p) : null }));
    if (state.sortNear && origin) rows.sort((a, b) => a.d - b.d);
    else rows.sort((a, b) => (b.p.hiddenGem - a.p.hiddenGem) || (a.p.popularity - b.p.popularity));
    const r = currentRoute();
    sheetBody.innerHTML = `
      ${r ? `<div class="route-banner">${icon('route', 18)}<span>${esc(t('map.routeOn', { name: tl(r.name) }))}</span>
        ${r.plan ? '' : `<a class="btn btn--sm btn--ghost" href="#/route/${esc(r.id)}">${esc(t('c.details'))}</a>`}
        <button type="button" class="btn btn--sm btn--ghost" data-act="hide-route">${esc(t('map.hideRoute'))}</button></div>
        <p class="small muted">${esc(t('map.lineNote'))}</p>` : ''}
      <div class="list-head">
        <h2 class="h-sm">${esc(t('map.places', { n: list.length }))}</h2>
        <button type="button" class="btn btn--sm ${state.sortNear ? 'btn--primary' : 'btn--outline'}" data-act="near">${icon('locate-fixed', 16)}${esc(t('map.nearMe'))}</button>
      </div>
      ${list.length ? `<div class="place-list">${rows.map(({ p, d }) => placeRow(p, d != null ? fmtDistance(d) : '')).join('')}</div>`
        : `<div class="empty">${mascotBubble('map.noResults', { size: 56, mood: 'wow' })}<button type="button" class="btn btn--outline" data-act="clear-filters">${esc(t('map.clearFilters'))}</button></div>`}
      <p class="small muted list-note">${icon('map-pin', 14)} ${esc(t('map.demoCoords'))}</p>`;
  }

  function renderDetail(p) {
    const floods = floodsNear(p);
    const near = nearest(p, store.places().filter((x) => x.id !== p.id && x.category !== 'bin'), 4);
    const saved = userPrefs.get().saved.includes(p.id);
    const access = floods.length ? `<span class="access access--warn">${icon('triangle-alert', 16)}${esc(t('access.floodNearby'))}</span>`
      : `<span class="access access--${p.access}">${icon(p.access === 'open' ? 'circle-check' : 'circle-help', 16)}${esc(t('access.' + p.access))}</span>`;
    sheetBody.innerHTML = `
      <div class="detail">
        <div class="detail__top">
          <button type="button" class="btn btn--ghost btn--sm" data-act="back">${icon('chevron-left', 18)}${esc(t('map.list'))}</button>
        </div>
        ${placeThumb(p)}
        ${catBadge(p.category)}
        <h2 class="detail__title">${esc(tl(p.name))}</h2>
        <div class="badges">${placeFlags(p)}${coordBadge(p)}</div>
        <p>${esc(tl(p.summary))}</p>
        <p class="kv">${access}</p>
        ${p.hours ? `<p class="kv">${icon('clock', 16)}<span>${esc(tl(p.hours))}</span></p>` : ''}
        ${p.price ? `<p class="kv">${icon('wallet', 16)}<span>${esc(tl(p.price))}</span></p>` : ''}
        ${lastUserLoc ? `<p class="kv">${icon('navigation', 16)}<span class="dist-you" data-id="${esc(p.id)}">${esc(t('map.distanceFromYou', { d: fmtDistance(distance(lastUserLoc, p)) }))}</span></p>` : ''}
        <div class="action-row">
          <a class="btn btn--primary" href="#/nav/${esc(p.id)}">${icon('navigation', 18)}${esc(t('place.navigate'))}</a>
          <a class="btn btn--outline" href="#/place/${esc(p.id)}">${icon('file-text', 18)}${esc(t('c.details'))}</a>
          <button type="button" class="btn btn--outline btn--icon" data-act="save" aria-pressed="${saved}" title="${esc(t(saved ? 'place.saved' : 'place.save'))}">${icon(saved ? 'bookmark-check' : 'bookmark', 18)}<span class="sr-only">${esc(t('place.save'))}</span></button>
          <button type="button" class="btn btn--outline btn--icon" data-act="share" title="${esc(t('place.share'))}">${icon('share-2', 18)}<span class="sr-only">${esc(t('place.share'))}</span></button>
        </div>
        <button type="button" class="btn btn--ghost btn--sm" data-act="line">${icon('route', 16)}${esc(t('place.showLine'))}</button>
        ${floods.length ? `<div class="stack">${floods.map(floodCard).join('')}</div>` : ''}
        <h3 class="h-sm">${esc(t('place.nearby'))}</h3>
        <div class="place-list">${near.map(({ item, d }) => placeRow(item, fmtDistance(d))).join('')}</div>
      </div>`;
  }

  function showReport(kind, r) {
    state.selected = null; drawMarkers();
    setSheet('half');
    sheetBody.innerHTML = `<div class="detail">
      <div class="detail__top"><button type="button" class="btn btn--ghost btn--sm" data-act="back">${icon('chevron-left', 18)}${esc(t('map.list'))}</button></div>
      <h2 class="detail__title">${esc(t(kind === 'flood' ? 'cat.flood' : 'cat.waste'))}</h2>
      ${kind === 'flood' ? floodCard(r) + `<p class="notice">${icon('info', 16)} ${esc(t('flood.safetyNote'))}</p>` : wasteCard(r)}
      ${kind === 'waste' ? nearestBinHtml(r) : ''}
    </div>`;
  }

  function nearestBinHtml(pt) {
    const bins = nearest(pt, store.places().filter((p) => p.category === 'bin'), 1);
    if (!bins.length) return '';
    return `${mascotBubble('mascot.m4', { size: 52 })}<h3 class="h-sm">${esc(t('waste.nearestBin'))}</h3>
      <div class="place-list">${placeRow(bins[0].item, fmtDistance(bins[0].d))}</div>`;
  }

  function select(id, { pan = true } = {}) {
    const p = store.place(id);
    if (!p) return;
    state.selected = id;
    history.replaceState(null, '', `#/map?place=${encodeURIComponent(id)}${state.routeId ? '&route=' + state.routeId : ''}`);
    drawMarkers();
    renderDetail(p);
    setSheet('half');
    if (pan && map) map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 16), { duration: 0.5 });
  }

  function back() {
    state.selected = null; groups?.line.clearLayers();
    history.replaceState(null, '', '#/map' + (state.routeId ? '?route=' + state.routeId : ''));
    drawMarkers(); renderList();
  }

  function setSheet(s) {
    state.sheet = s; panel.dataset.sheet = s;
    root.querySelector('[data-act="sheet-toggle"]').setAttribute('aria-label', t(s === 'peek' ? 'map.showList' : 'map.showMap'));
  }

  // ── ตำแหน่งของฉัน (แบบ Google Maps): กด 1 ครั้ง = เริ่มติดตาม + แผนที่เลื่อนตาม / ลากแผนที่ = หยุดเลื่อนตาม / กดอีกครั้ง = กลับมาที่ตัวเรา ──
  let mode = 'off';
  let lastListAt = 0, lastListLoc = null;
  const locBtn = root.querySelector('[data-act="locate"]');
  function setMode(m) {
    mode = m; if (m !== 'off') lastFollow = m === 'follow';
    locBtn.dataset.mode = m; locBtn.setAttribute('aria-pressed', String(m !== 'off'));
    locBtn.title = t(m === 'follow' ? 'track.following' : m === 'free' ? 'track.recenter' : 'map.locate');
    drawTrackBar();
  }
  function drawUser() {
    const s = tracker.loc; if (!map || !s) return;
    const ll = [s.lat, s.lng];
    if (!userRef.live) {
      userRef.m?.remove(); userRef.c?.remove();
      userRef.c = L.circle(ll, { radius: 30, color: '#1D6FA3', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(map);
      userRef.m = L.marker(ll, { icon: liveUserIcon(), keyboard: false, interactive: false, zIndexOffset: 2000 }).addTo(map);
      userRef.live = true;
    } else { userRef.m.setLatLng(ll); userRef.c.setLatLng(ll); }
    userRef.c.setRadius(Math.min(s.acc || 30, 300));
    const el = userRef.m.getElement();
    if (el) {
      const cone = el.querySelector('.mk-me__cone');
      const h = tracker.heading;
      if (h != null) { cone.hidden = false; cone.style.transform = `rotate(${Math.round(h)}deg)`; } else cone.hidden = true;
      el.querySelector('.mk-me').classList.toggle('is-stale', tracker.stale);
    }
  }
  function clearUser() { userRef.m?.remove(); userRef.c?.remove(); userRef.m = userRef.c = null; userRef.live = false; }
  function drawTrackBar() {
    const bar = root.querySelector('#track-bar');
    if (!tracker.active) { bar.hidden = true; return; }
    const on_ = nearAlertsOn();
    const acc = tracker.loc ? Math.round(tracker.loc.acc || 0) : null;
    bar.hidden = false;
    bar.innerHTML = `<span class="track-dot ${tracker.stale ? 'is-stale' : ''}"></span>
      <span class="track-txt"><b>${esc(t(tracker.stale ? 'track.weak' : 'track.on'))}</b><small>${acc != null ? esc(t('track.acc', { n: acc })) : esc(t('map.locating'))}${tracker.heading != null ? ' · ' + esc(t('track.compass')) : ''}</small></span>
      <button type="button" class="btn btn--sm ${on_ ? 'btn--primary' : 'btn--outline'}" data-act="near-alerts" aria-pressed="${on_}" title="${esc(t('track.alerts'))}">${icon(on_ ? 'bell-ring' : 'bell-off', 16)}<span class="sr-only">${esc(t('track.alerts'))}</span></button>
      <button type="button" class="btn btn--sm btn--outline" data-act="track-stop">${icon('x', 16)}${esc(t('track.stop'))}</button>`;
  }
  let barAt = 0;
  function onTrack() {
    if (!tracker.active) { clearUser(); if (mode !== 'off') setMode('off'); else drawTrackBar(); return; }
    const s = tracker.loc; if (!s) return;
    lastUserLoc = s;
    drawUser();
    if (mode === 'follow' && map) {
      const c = map.getCenter();
      if (distance({ lat: c.lat, lng: c.lng }, s) > 3) map.panTo([s.lat, s.lng], { animate: true, duration: 0.6 });
    }
    // ระยะทางในรายการ/รายละเอียด: อัปเดตเมื่อเดินไปแล้ว > 15 ม. หรือทุก 5 วินาที
    const now = Date.now();
    if (now - barAt > 2000) { barAt = now; drawTrackBar(); }
    if (now - lastListAt > 5000 || (lastListLoc && distance(lastListLoc, s) > 15)) {
      lastListAt = now; lastListLoc = s;
      root.querySelectorAll('.dist-you').forEach((x) => { const p = store.place(x.dataset.id); if (p) x.textContent = t('map.distanceFromYou', { d: fmtDistance(distance(s, p)) }); });
      if (!state.selected && state.sortNear) renderList();
    }
  }
  const offTrack = tracker.subscribe(onTrack);

  async function locate({ silent = false } = {}) {
    if (tracker.active && tracker.loc) {
      if (isNearIsland(tracker.loc)) { setMode('follow'); map?.setView([tracker.loc.lat, tracker.loc.lng], Math.max(map.getZoom(), 17)); }
      else toast(t('map.locFar'));
      return tracker.loc;
    }
    enableCompass(); // ต้องเรียกตอนกดปุ่ม (iPhone ถามอนุญาตใช้เข็มทิศ)
    if (!silent) toast(t('map.locating'));
    try {
      const loc = await startTracking();
      lastUserLoc = loc;
      if (isNearIsland(loc)) { setMode('follow'); map?.setView([loc.lat, loc.lng], 17); }
      else { setMode('free'); toast(t('map.locFar'), 'info', 5000); }
      onTrack();
      return loc;
    } catch {
      toast(t('map.locDenied'), 'warn', 5000);
      setMode('off');
      return null;
    }
  }

  function renderLayerPop() {
    const pop = root.querySelector('#layer-pop');
    const showDemo = userPrefs.get().showDemo;
    pop.innerHTML = `<h3 class="h-sm">${esc(t('layer.title'))}</h3>
      ${DEFAULT_LAYERS.map((l) => `<label class="check"><input type="checkbox" data-layer="${l}" ${state.layers.has(l) ? 'checked' : ''}><span>${esc(t('layer.' + l))}</span></label>`).join('')}
      <hr><label class="check"><input type="checkbox" data-demo ${showDemo ? 'checked' : ''}><span>${esc(t('layer.demo'))}</span></label>`;
  }

  function legend() {
    const shapes = `<div class="legend">
      ${CATEGORIES.map((c) => `<div class="legend__row"><span class="mk mk--${c.shape} mk--static" style="--c:${c.color}"><span class="mk__b">${icon(c.icon, 14)}</span></span>${esc(t('cat.' + c.id))}</div>`).join('')}
      <div class="legend__row"><span class="mk mk--triangle mk--static" style="--c:#7A5C12"><span class="mk__b">${icon('trash-2', 12)}</span></span>${esc(t('cat.waste'))}</div>
      ${['green', 'yellow', 'orange', 'red'].map((l, i) => `<div class="legend__row"><span class="mk mk--diamond mk--static" style="--c:var(--flood-${l})"><span class="mk__b"><b class="mk__n">${i + 1}</b></span></span>${esc(t('flood.level.' + l))}</div>`).join('')}
      <div class="legend__row"><span class="mk mk--diamond mk--static is-unverified" style="--c:#999"><span class="mk__b">?</span></span>${esc(t('flood.verify.unverified'))} (${esc(t('fresh.stale'))})</div>
      <p class="small muted">${esc(t('flood.safetyNote'))}</p></div>`;
    import('../components/modal.js').then(({ openModal }) => openModal({ title: t('map.legend'), body: shapes }));
  }

  // ── อีเวนต์ ──
  let qTimer;
  input.addEventListener('input', () => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => {
      state.q = input.value.trim();
      root.querySelector('[data-act="clear-q"]').hidden = !state.q;
      state.selected = null; drawMarkers(); renderList();
      if (state.q && state.sheet === 'peek') setSheet('half');
    }, 180);
  });
  root.querySelector('.search-box').addEventListener('submit', (e) => {
    e.preventDefault(); input.blur();
    const list = filtered();
    if (list.length === 1) select(list[0].id); else setSheet('half');
  });

  on(root, 'click', '[data-cat]', (e, b) => {
    const c = b.dataset.cat;
    if (!c) state.cats.clear(); else state.cats.has(c) ? state.cats.delete(c) : state.cats.add(c);
    root.querySelectorAll('[data-cat]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.cat ? state.cats.has(x.dataset.cat) : state.cats.size === 0));
    // เปิดชั้นข้อมูลของหมวดที่เลือกให้อัตโนมัติ
    if (c) state.layers.add(getCategory(c).layer);
    state.selected = null; drawMarkers(); renderList();
  });

  on(root, 'click', '[data-place]', (e, b) => select(b.dataset.place));
  on(root, 'click', '[data-act]', async (e, b) => {
    const act = b.dataset.act;
    if (act === 'clear-q') { input.value = ''; input.dispatchEvent(new Event('input')); input.focus(); }
    if (act === 'sheet-toggle') setSheet(state.sheet === 'peek' ? 'half' : state.sheet === 'half' ? 'full' : 'peek');
    if (act === 'back') back();
    if (act === 'clear-filters') { state.q = ''; input.value = ''; state.cats.clear(); state.layers = new Set(DEFAULT_LAYERS); render(root, { query: {} }); }
    if (act === 'hide-route') { state.routeId = null; groups?.route.clearLayers(); history.replaceState(null, '', '#/map'); renderList(); }
    if (act === 'locate') locate();
    if (act === 'track-stop') { stopTracking(); toast(t('track.stopped')); }
    if (act === 'near-alerts') { const v = !nearAlertsOn(); setNearAlerts(v); toast(t(v ? 'track.alertsOn' : 'track.alertsOff')); drawTrackBar(); }
    if (act === 'legend') legend();
    if (act === 'near') {
      if (!lastUserLoc) await locate();
      if (lastUserLoc) { state.sortNear = !state.sortNear; renderList(); setSheet('half'); }
    }
    if (act === 'layers') {
      const pop = root.querySelector('#layer-pop');
      pop.hidden = !pop.hidden; b.setAttribute('aria-expanded', String(!pop.hidden));
      if (!pop.hidden) renderLayerPop();
    }
    if (act === 'save' && state.selected) {
      const on_ = userPrefs.toggleSaved(state.selected);
      toast(t(on_ ? 'place.saved' : 'place.save')); renderDetail(store.place(state.selected));
    }
    if (act === 'share' && state.selected) sharePlace(store.place(state.selected));
    if (act === 'line' && state.selected && map) {
      const loc = lastUserLoc || await locate();
      if (!loc) return;
      const p = store.place(state.selected);
      groups.line.clearLayers();
      L.polyline([[loc.lat, loc.lng], [p.lat, p.lng]], { color: '#1D6FA3', weight: 3, dashArray: '6 8' }).addTo(groups.line);
      map.fitBounds(L.latLngBounds([[loc.lat, loc.lng], [p.lat, p.lng]]), { padding: [60, 60] });
      toast(t('map.distanceFromYou', { d: fmtDistance(distance(loc, p)) }) + ' — ' + t('map.lineNote'), 'info', 6000);
      renderDetail(p);
    }
  });
  on(root, 'change', '[data-layer]', (e, cb) => {
    cb.checked ? state.layers.add(cb.dataset.layer) : state.layers.delete(cb.dataset.layer);
    drawMarkers(); drawRoute(); if (!state.selected) renderList();
  });
  on(root, 'change', '[data-demo]', (e, cb) => { userPrefs.set({ showDemo: cb.checked }); drawMarkers(); });
  const onKey = (e) => { if (e.key === 'Escape') { const pop = root.querySelector('#layer-pop'); if (!pop.hidden) pop.hidden = true; else if (state.selected) back(); } };
  document.addEventListener('keydown', onKey);

  // ลาก handle ของ bottom sheet (มือถือ)
  const handle = root.querySelector('.sheet__handle');
  let startY = null;
  handle.addEventListener('pointerdown', (e) => { startY = e.clientY; handle.setPointerCapture(e.pointerId); });
  handle.addEventListener('pointerup', (e) => {
    if (startY == null) return;
    const dy = e.clientY - startY; startY = null;
    if (Math.abs(dy) < 12) return; // ถือเป็นการแตะ → ให้ click ทำงาน
    e.preventDefault();
    const order = ['peek', 'half', 'full'];
    const i = order.indexOf(state.sheet);
    setSheet(order[Math.max(0, Math.min(2, i + (dy < 0 ? 1 : -1)))]);
    handle.dataset.dragged = '1'; setTimeout(() => delete handle.dataset.dragged, 50);
  });
  handle.addEventListener('click', (e) => { if (handle.dataset.dragged) e.stopImmediatePropagation(); }, true);

  if (map) {
    map.on('dragstart', () => { if (mode === 'follow') setMode('free'); });
    map.on('click', () => { root.querySelector('#layer-pop').hidden = true; if (state.sheet === 'full') setSheet('half'); });
    // กดค้าง (มือถือ) / คลิกขวา → รายงานตรงนี้
    map.on('contextmenu', (e) => {
      const { lat, lng } = e.latlng;
      L.popup().setLatLng(e.latlng).setContent(`<div class="mini-pop"><strong>${esc(t('map.reportHere'))}</strong>
        <a href="#/report/flood?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}">${icon('waves', 14)} ${esc(t('report.flood'))}</a>
        <a href="#/report/waste?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}">${icon('trash-2', 14)} ${esc(t('report.waste'))}</a></div>`).openOn(map);
    });
  }

  // ── เริ่มต้น ──
  drawMarkers(); drawRoute();
  if (state.selected && store.place(state.selected)) select(state.selected, { pan: true });
  else renderList();
  if (tracker.active && tracker.loc && map) {
    lastUserLoc = tracker.loc;
    setMode(lastFollow ? 'follow' : 'free'); drawUser();
    if (lastFollow) map.setView([tracker.loc.lat, tracker.loc.lng], Math.max(map.getZoom(), 17));
  } else if (lastUserLoc && map) showUser(map, lastUserLoc, userRef);
  // ?at=lat,lng → แสดงตำแหน่งที่อ้างถึง (เช่น ตำแหน่งในความคิดเห็นชุมชน)
  if (query.at && map) {
    const [lat, lng] = query.at.split(',').map(Number);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      L.circleMarker([lat, lng], { radius: 12, color: '#B5532A', weight: 3, fillOpacity: 0.25 }).addTo(groups.line);
      map.setView([lat, lng], 17);
    }
  }
  if (state.q) setSheet('half');

  const unsub = store.subscribe(() => { drawMarkers(); });
  return () => {
    unsub(); offTrack(); document.removeEventListener('keydown', onKey);
    if (map) { lastView = { center: map.getCenter(), zoom: map.getZoom() }; map.remove(); }
  };
}

// หน้ารายละเอียดสถานที่และร้านค้า
import { ongSvg } from '../components/ong.js';
import { costumeFor } from '../lib/story.js';
import { t, tl, fmtDate, fmtDistance } from '../i18n/index.js';
import { store, userPrefs } from '../data/store.js';
import { getCategory } from '../data/categories.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { nearest, geoUri, distance } from '../lib/geo.js';
import { floodsNear } from '../lib/reports.js';
import { toast } from '../lib/toast.js';
import { createMap, placeIcon, mapAvailable, L } from '../components/map.js';
import { placesByVillage } from '../lib/villages.js';
import { catBadge, placeFlags, placeThumb, placeRow, floodCard, coordBadge } from '../components/ui.js';

export async function sharePlace(p) {
  const url = `${location.origin}${location.pathname}#/place/${p.id}`;
  const data = { title: tl(p.name), text: tl(p.summary), url };
  try {
    if (navigator.share) { await navigator.share(data); return; }
    await navigator.clipboard.writeText(url); toast(t('c.copied'));
  } catch (e) {
    if (e?.name === 'AbortError') return;
    prompt(t('place.share'), url);
  }
}

// เส้นทางของน้องโอ่งอ่างที่แวะที่นี่
function ongInvite(p) {
  const r = store.routes().find((x) => x.published !== false && x.stops.includes(p.id));
  return r ? `<a class="ong-invite" href="#/route/${esc(r.id)}">${ongSvg({ size: 72, wear: [costumeFor(r)], cls: 'ong--idle' })}<span class="bubble"><b>${esc(t('ong.invite'))}</b>${esc(tl(r.name))}</span></a>` : '';
}

const section = (title, ic, body) => body ? `<section class="info-block"><h2 class="h-sm">${icon(ic, 18)}${esc(title)}</h2>${body}</section>` : '';
const listOf = (arr) => arr?.length ? `<ul class="bullets">${arr.map((x) => `<li>${esc(tl(x))}</li>`).join('')}</ul>` : '';

function ferryBox(p) {
  const to = p.ferry.to && store.place(p.ferry.to);
  return `<div class="ferry-box">
    ${to ? `<p class="ferry-box__route">${icon('ship', 18)}<b>${esc(tl(p.name))}</b> ⇄ <a href="#/place/${esc(to.id)}"><b>${esc(tl(to.name))}</b></a></p>`
      : `<p class="ferry-box__route">${icon('ship', 18)}<b>${esc(t('ferry.express'))}</b></p>`}
    <dl class="facts"><dt>${icon('clock', 16)}${esc(t('ferry.hours'))}</dt><dd>${esc(tl(p.hours) || t('place.noData'))}</dd>
    <dt>${icon('wallet', 16)}${esc(t('ferry.fare'))}</dt><dd>${esc(tl(p.price) || t('place.noData'))}</dd></dl>
    ${p.mainland ? `<p class="small muted">${icon('map-pin', 14)} ${esc(t('ferry.mainland'))}</p>` : ''}
  </div>`;
}

export function render(root, { params }) {
  const p = store.place(params[0]);
  if (!p || (!p.published && !sessionStorage.getItem('kk.admin'))) {
    root.innerHTML = `<section class="page narrow center"><h1>${esc(t('place.notFound'))}</h1><a class="btn btn--primary" href="#/map">${esc(t('nav.mapFull'))}</a></section>`;
    return;
  }
  store.trackView(p.id);
  const c = getCategory(p.category);
  const floods = floodsNear(p);
  const near = nearest(p, store.places().filter((x) => x.category !== 'bin'), 5, p);
  const inVillage = p.category === 'village' && p.villageNo ? (placesByVillage()[p.id] || []) : null;
  const villageHtml = inVillage ? `<section class="info-block village-in" id="in-village">
      <h2 class="h-sm">${icon('house', 18)}${esc(t('village.whatsHere', { n: p.villageNo }))} <span class="muted">(${inVillage.length})</span></h2>
      ${inVillage.length ? `<div class="place-list">${inVillage.map((x) => placeRow(x, fmtDistance(distance(p, x)))).join('')}</div>` : `<p class="muted">${esc(t('village.none'))}</p>`}
      <p class="small muted">${icon('info', 14)} ${esc(t('village.note'))}</p></section>` : '';
  const saved = userPrefs.get().saved.includes(p.id);
  const contact = p.contact || {};
  const contactHtml = [
    contact.phone && `<li>${icon('phone', 16)}<a href="tel:${esc(contact.phone.replace(/[^\d+]/g, ''))}">${esc(contact.phone)}</a></li>`,
    contact.line && `<li>${icon('message-circle', 16)}LINE: ${esc(contact.line)}</li>`,
    contact.facebook && `<li>${icon('external-link', 16)}<a href="${esc(contact.facebook)}" target="_blank" rel="noopener">Facebook</a></li>`,
  ].filter(Boolean).join('');
  const accessHtml = floods.length
    ? `<p class="access access--warn">${icon('triangle-alert', 16)}${esc(t('access.floodNearby'))}</p><div class="stack">${floods.map(floodCard).join('')}</div>`
    : `<p class="access access--${p.access}">${icon(p.access === 'open' ? 'circle-check' : 'circle-help', 16)}${esc(t('access.' + p.access))}</p>`;

  root.innerHTML = `
  <article class="page place-page">
    <a class="btn btn--ghost btn--sm back-link" href="#/map?place=${esc(p.id)}">${icon('chevron-left', 18)}${esc(t('nav.mapFull'))}</a>
    <div class="place-page__grid">
      <div class="place-page__main">
        ${placeThumb(p, true)}
        <header class="place-head">
          ${catBadge(p.category)}${p.villageNo ? ` <span class="badge">${icon('house', 12)}${esc(t('place.villageNo', { n: p.villageNo }))}</span>` : ''}
          <h1>${esc(tl(p.name))}</h1>
          <p class="lead">${esc(tl(p.summary))}</p>
          <div class="badges">${placeFlags(p)}
            ${p.infoStatus !== 'verified' ? `<span class="badge badge--stale">${icon('circle-help', 12)}${esc(t('c.unverifiedInfo'))}</span>` : `<span class="badge badge--v-verified">${icon('shield-check', 12)}${esc(t('flood.verify.verified'))}</span>`}
            ${coordBadge(p)}
            ${p.visitMinutes ? `<span class="badge">${icon('clock', 12)}${esc(t('place.visitTime', { n: p.visitMinutes }))}</span>` : ''}
          </div>
          ${p.demo ? `<p class="notice notice--demo">${icon('flag', 16)} ${esc(t('place.demoNote'))}</p>` : ''}
        </header>

        <div class="action-bar">
          <a class="btn btn--primary" href="#/nav/${esc(p.id)}">${icon('navigation', 18)}${esc(t('place.navigate'))}</a>
          <button type="button" class="btn btn--outline" data-act="save" aria-pressed="${saved}">${icon(saved ? 'bookmark-check' : 'bookmark', 18)}<span>${esc(t(saved ? 'place.saved' : 'place.save'))}</span></button>
          <button type="button" class="btn btn--outline" data-act="share">${icon('share-2', 18)}${esc(t('place.share'))}</button>
          <a class="btn btn--outline" href="#/edit/${esc(p.id)}">${icon('pencil', 18)}${esc(t('place.reportEdit'))}</a>
        </div>

        ${villageHtml}
        ${ongInvite(p)}
        ${section(t('place.history'), 'scroll-text', `<div class="history-block"><p>${esc(tl(p.history) || t('place.noData'))}</p></div>`)}
        ${p.ferry ? section(t('ferry.title'), 'ship', ferryBox(p)) : ''}
        ${section(t('place.about'), 'info', `<p>${esc(tl(p.description))}</p>`)}
        ${section(t('place.products'), 'shopping-bag', listOf(p.products))}
        ${section(t('place.activities'), 'hand', listOf(p.activities))}
      </div>

      <aside class="place-page__side">
        ${p.category === 'village' ? '' : (p.hours || p.price || contactHtml) ? `<section class="info-card">
          <dl class="facts">
            ${p.hours ? `<dt>${icon('clock', 16)}${esc(t('place.hours'))}</dt><dd>${esc(tl(p.hours))}</dd>` : ''}
            ${p.price ? `<dt>${icon('wallet', 16)}${esc(t('place.price'))}</dt><dd>${esc(tl(p.price))}</dd>` : ''}
            ${contactHtml ? `<dt>${icon('phone', 16)}${esc(t('place.contact'))}</dt><dd><ul class="plain">${contactHtml}</ul></dd>` : ''}
          </dl>
        </section>` : `<p class="info-none">${icon('info', 16)}${esc(t('place.noFacts'))}</p>`}
        ${section(t('place.access'), 'footprints', accessHtml)}
        <section class="info-block">
          <h2 class="h-sm">${icon('map-pin', 18)}${esc(t('c.location'))}</h2>
          <div class="mini-map" id="mini-map"></div>
          ${p.coordStatus !== 'verified' ? `<p class="small muted">${esc(t(p.coordStatus === 'osm' ? 'place.coordNoteOsm' : p.coordStatus === 'osm-approx' ? 'place.coordNoteOsmApprox' : 'place.coordNote'))}</p>` : ''}
          <div class="action-row">
            <a class="btn btn--outline" href="#/map?place=${esc(p.id)}">${icon('map', 16)}${esc(t('c.viewOnMap'))}</a>
            <a class="btn btn--outline" href="${geoUri(p)}" target="_blank" rel="noopener">${icon('external-link', 16)}Google Maps</a>
          </div>
        </section>
        ${inVillage ? '' : section(t('place.nearby'), 'compass', `<div class="place-list">${near.map(({ item, d }) => placeRow(item, fmtDistance(d))).join('')}</div>`)}
        <section class="meta">
          <p>${icon('file-text', 14)} <b>${esc(t('c.source'))}:</b> ${esc(tl(p.source) || '-')}</p>
          ${p.sourceLinks?.length ? `<p>${icon('external-link', 14)} <b>${esc(t('place.links'))}:</b> ${p.sourceLinks.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(' · ')}</p>` : ''}
          <p>${icon('calendar', 14)} <b>${esc(t('c.updated'))}:</b> ${esc(fmtDate(p.updatedAt))}</p>
        </section>
      </aside>
    </div>
  </article>`;

  // คลิกแถวสถานที่ใกล้เคียง → ไปหน้ารายละเอียด
  on(root, 'click', '[data-place]', (e, b) => { location.hash = `#/place/${b.dataset.place}`; });
  on(root, 'click', '[data-act="save"]', () => {
    const v = userPrefs.toggleSaved(p.id); toast(t(v ? 'place.saved' : 'place.save'));
    window.dispatchEvent(new Event('app:rerender'));
  });
  on(root, 'click', '[data-act="share"]', () => sharePlace(p));

  let map;
  if (mapAvailable()) {
    map = createMap(root.querySelector('#mini-map'), { center: [p.lat, p.lng], zoom: 17, interactive: false });
    L.marker([p.lat, p.lng], { icon: placeIcon(p, true), keyboard: false }).addTo(map);
    if (inVillage?.length) {
      inVillage.forEach((x) => L.marker([x.lat, x.lng], { icon: placeIcon(x), keyboard: false }).on('click', () => { location.hash = `#/place/${x.id}`; }).addTo(map));
      map.fitBounds(L.latLngBounds([[p.lat, p.lng], ...inVillage.map((x) => [x.lat, x.lng])]), { padding: [24, 24], maxZoom: 17 });
    }
  }
  return () => map?.remove();
}

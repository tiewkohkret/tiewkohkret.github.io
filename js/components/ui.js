// ชิ้นส่วน UI ที่ใช้ซ้ำหลายหน้า
import { t, tl, timeAgo, fmtDateTime } from '../i18n/index.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { getCategory, getFloodLevel } from '../data/categories.js';
import { freshness } from '../lib/reports.js';
import { photoOf } from '../data/photos.js';

export const catBadge = (catId) => {
  const c = getCategory(catId);
  return `<span class="cat-badge" style="--c:${c.color}">${icon(c.icon, 14)}${esc(t('cat.' + c.id))}</span>`;
};

export const demoBadge = (label = t('c.demo')) => `<span class="badge badge--demo">${icon('flag', 12)}${esc(label)}</span>`;

export function placeFlags(p) {
  const out = [];
  if (p.demo) out.push(demoBadge(t('c.demoShop')));
  if (p.hiddenGem) out.push(`<span class="badge badge--gem">${icon('sparkles', 12)}${esc(t('place.hiddenGem'))}</span>`);
  return out.join('');
}

/** การ์ดสถานที่ (แนวตั้ง) */
export function placeCard(p, { distance } = {}) {
  const c = getCategory(p.category);
  return `<a class="place-card" href="#/place/${esc(p.id)}">
    ${placeThumb(p)}
    <div class="place-card__body">
      ${catBadge(p.category)}
      <h3 class="place-card__title">${esc(tl(p.name))}</h3>
      <p class="place-card__sum">${esc(tl(p.summary))}</p>
      <div class="badges">${placeFlags(p)}${distance ? `<span class="badge">${icon('map-pin', 12)}${esc(distance)}</span>` : ''}</div>
    </div>
  </a>`;
}

/** แถวสถานที่ (ใช้ในรายการบนแผนที่) */
export function placeRow(p, extra = '') {
  const c = getCategory(p.category);
  return `<button type="button" class="place-row" data-place="${esc(p.id)}">
    <span class="place-row__ic" style="--c:${c.color}">${icon(c.icon, 18)}</span>
    <span class="place-row__txt"><strong>${esc(tl(p.name))}</strong><small>${esc(t('cat.' + c.id))}${extra ? ' · ' + esc(extra) : ''}</small></span>
    ${p.hiddenGem ? `<span class="badge badge--gem" title="${esc(t('place.hiddenGem'))}">${icon('sparkles', 12)}</span>` : ''}
    ${icon('chevron-right', 18, 'muted')}
  </button>`;
}

/** ภาพประกอบแทนรูปถ่าย (ยังไม่มีรูปที่ได้รับอนุญาต) */
/** เครดิตภาพจาก Wikimedia Commons (ต้องแสดงตามสัญญาอนุญาต CC) */
export function photoCredit(ph) {
  return `<a href="${esc(ph.url)}" target="_blank" rel="noopener">${esc(ph.by)}</a> · ${esc(ph.license)} · Wikimedia Commons`;
}

/** ป้ายสถานะพิกัด */
export function coordBadge(p) {
  if (p.coordStatus === 'verified') return '';
  if (p.coordStatus === 'osm' || p.coordStatus === 'osm-approx') return `<span class="badge">${icon('map-pin', 12)}${esc(t('c.osmLoc'))}</span>`;
  return `<span class="badge">${icon('map-pin', 12)}${esc(t('c.approxLoc'))}</span>`;
}
export function placeThumb(p, big = false) {
  const ph = photoOf(p.photoKey);
  if (!p.photos?.length && ph) {
    const img = `<img class="thumb${big ? ' thumb--big' : ''}" src="${ph.src}" alt="${esc(tl(p.name))}" loading="lazy">`;
    return big ? `<figure class="photo-fig">${img}<figcaption>${esc(t('c.photo'))}: ${photoCredit(ph)}</figcaption></figure>` : img;
  }
  if (p.photos?.length) {
    const img = `<img class="thumb${big ? ' thumb--big' : ''}" src="${esc(p.photos[0])}" alt="${esc(tl(p.name))}" loading="lazy">`;
    if (!big) return img;
    const more = p.photos.slice(1).map((src) => `<img src="${esc(src)}" alt="${esc(tl(p.name))}" loading="lazy">`).join('');
    return `<figure class="photo-fig">${img}${more ? `<div class="photo-more">${more}</div>` : ''}${p.photoCredit ? `<figcaption>${esc(t('c.photo'))}: ${esc(p.photoCredit)}</figcaption>` : ''}</figure>`;
  }
  const c = getCategory(p.category);
  return `<div class="thumb thumb--ph${big ? ' thumb--big' : ''}" style="--c:${c.color}" role="img" aria-label="${esc(t('place.photoPending'))}">
    ${icon(c.icon, big ? 56 : 36)}${big ? `<small>${esc(t('place.photoPending'))}</small>` : ''}</div>`;
}

export function floodLevelChip(levelId) {
  const l = getFloodLevel(levelId);
  return `<span class="level-chip level-chip--${l.id}" style="--c:${l.color};--tc:${l.text}"><b>${l.n}</b>${esc(t('flood.level.' + l.id))}</span>`;
}

export function freshnessBadge(kind, r) {
  const f = freshness(kind, r);
  const ic = { fresh: 'clock', stale: 'triangle-alert', expired: 'circle-x' }[f];
  return `<span class="badge badge--${f}">${icon(ic, 12)}${esc(t('fresh.' + f))}</span>`;
}

export function verifyBadge(v) {
  const ic = { verified: 'shield-check', unverified: 'circle-help', rejected: 'circle-x', resolved: 'circle-check' }[v];
  return `<span class="badge badge--v-${v}">${icon(ic, 12)}${esc(t('flood.verify.' + v))}</span>`;
}

export function floodCard(r) {
  return `<article class="report-card report-card--flood" data-flood="${esc(r.id)}">
    <div class="report-card__head">${floodLevelChip(r.level)}</div>
    <div class="badges">${r.demo ? demoBadge() : ''}${verifyBadge(r.verify)}${freshnessBadge('flood', r)}</div>
    <p class="kv">${icon('footprints', 16)}<span><b>${esc(t('flood.pass'))}:</b> ${esc(t('flood.pass.' + r.passability))}</span></p>
    <p class="kv">${icon('clock', 16)}<span>${esc(t('flood.observedAt'))} ${esc(fmtDateTime(r.observedAt))} (${esc(timeAgo(r.observedAt))})</span></p>
    ${r.detail ? `<p class="muted small">${esc(r.detail)}</p>` : ''}
    ${r.adminNote ? `<p class="admin-note">${icon('info', 14)} ${esc(r.adminNote)}</p>` : ''}
    <p class="advice">${icon('lightbulb', 16)} ${esc(t('flood.advice.' + r.level))}</p>
  </article>`;
}

export function wasteStatusBadge(s) {
  const ic = { pending: 'circle-help', verified: 'eye', in_progress: 'loader', resolved: 'circle-check' }[s];
  return `<span class="badge badge--w-${s}">${icon(ic, 12)}${esc(t('waste.status.' + s))}</span>`;
}

export function wasteCard(r) {
  return `<article class="report-card report-card--waste" data-waste="${esc(r.id)}">
    <div class="report-card__head"><strong>${icon('trash-2', 16)} ${esc(t('waste.type.' + r.type))}</strong> · ${esc(t('waste.amount'))}: ${esc(t('waste.amount.' + r.amount))}</div>
    <div class="badges">${r.demo ? demoBadge() : ''}${wasteStatusBadge(r.status)}${freshnessBadge('waste', r)}</div>
    <p class="kv">${icon('clock', 16)}<span>${esc(t('flood.observedAt'))} ${esc(fmtDateTime(r.observedAt))}</span></p>
    ${r.detail ? `<p class="muted small">${esc(r.detail)}</p>` : ''}
    ${r.adminNote ? `<p class="admin-note">${icon('info', 14)} ${esc(r.adminNote)}</p>` : ''}
  </article>`;
}

export function reqStatusBadge(s) {
  const ic = { pending: 'clock', reviewing: 'loader', approved: 'circle-check', rejected: 'circle-x' }[s];
  return `<span class="badge badge--r-${s}">${icon(ic, 12)}${esc(t('req.status.' + s))}</span>`;
}

export function voiceStatusBadge(s) {
  return `<span class="badge badge--vs-${s}">${esc(t('voice.status.' + s))}</span>`;
}

export function sectionHead(title, link, sub) {
  return `<div class="section-head"><div><h2>${esc(title)}</h2>${sub ? `<p class="muted">${esc(sub)}</p>` : ''}</div>${link ? `<a class="link-more" href="${link}">${esc(t('c.seeAll'))}${icon('chevron-right', 16)}</a>` : ''}</div>`;
}

export function pageHead(title, sub, back) {
  return `<header class="page-head">${back ? `<a class="btn btn--ghost btn--icon" href="${back}" aria-label="${esc(t('c.back'))}">${icon('chevron-left', 22)}</a>` : ''}
    <div><h1>${esc(title)}</h1>${sub ? `<p class="lead">${esc(sub)}</p>` : ''}</div></header>`;
}

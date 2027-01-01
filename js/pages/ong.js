// หน้าของน้องโอ่งอ่าง: แตะทักน้อง เลือกภารกิจ และดูชุดที่เก็บได้
import { t, tl, fmtDuration } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { getQuest, questDone, startQuest, myRoute } from '../lib/quest.js';
import { COSTUMES, costumeFor, closet, starsFor } from '../lib/story.js';
import { ongSvg } from '../components/ong.js';
import { routeStats } from '../lib/planner.js';
import { plannerHtml, mountPlanner } from './explore.js';
import { river, liveRiver } from '../components/river.js';

const keys = (k, n) => Array.from({ length: n }, (_, i) => `ong.${k}${i + 1}`);
// สลับคำเชิญชวนกับเรื่องเล่า
const LINES = ['ong.hi', ...keys('inv', 8).flatMap((k, i) => [k, `ong.l${i + 1}`])];

function mission(r) {
  const stops = r.stops.map((id) => store.place(id)).filter(Boolean);
  if (!stops.length) return '';
  const q = getQuest(r.id), done = questDone(r.id), c = costumeFor(r), st = r.stats || routeStats(stops, r.mode);
  const stars = done ? starsFor(done.best ?? done.helped ?? 0, done.total) : 0;
  return `<article class="mission${done ? ' is-done' : ''}">
    <span class="mission__ong">${ongSvg({ size: 76, wear: [c], yay: !!done })}</span>
    <div class="mission__txt"><h3>${esc(tl(r.name))}</h3>
      <div class="mission__meta"><span>${icon('clock', 14)}${esc(fmtDuration(st.minutes))}</span><span>${icon(r.mode === 'bike' ? 'bike' : 'footprints', 14)}${esc(t(r.mode === 'bike' ? 'explore.bikeMode' : 'explore.walk'))}</span><span>${icon('map-pin', 14)}${esc(t('explore.stops', { n: stops.length }))}</span></div>
      <p>${icon(COSTUMES[c].ic, 16)}${esc(t('story.rewardPreview', { c: tl(COSTUMES[c].name) }))}</p>
      ${done ? `<span class="story-stars story-stars--sm">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></span>` : ''}</div>
    <div class="mission__btns"><a class="btn btn--outline" href="#/route/${esc(r.id)}">${esc(t('ong.detail'))}</a>
    ${q ? `<a class="btn btn--primary" href="#/nav/${esc(stops[q.i]?.id || stops[0].id)}?quest=1">${esc(t('quest.resume'))}</a>`
      : `<button type="button" class="btn btn--primary" data-start="${esc(r.id)}" data-first="${esc(stops[0].id)}">${esc(t(done ? 'quest.restart' : 'quest.start'))}</button>`}</div>
  </article>`;
}

export function render(root) {
  const routes = store.routes().filter((r) => r.published !== false);
  const have = closet();
  const all = [...new Set([...routes.map(costumeFor), 'star', ...have])];
  root.innerHTML = `
  ${river({ say: t('ong.hi'), size: 150, top: `<h1>${esc(t('ong.title'))}</h1>` })}
  <div class="page ong-page">
    <section class="anchor" id="routes"><div class="section-head"><h2>${esc(t('explore.title'))}</h2></div>
      <div class="missions">${[myRoute(), ...routes].filter(Boolean).map(mission).join('')}</div></section>
    ${plannerHtml()}
    <section class="anchor" id="closet"><div class="section-head"><h2>${esc(t('story.closet'))}</h2><b class="closet-n">${have.length}/${all.length}</b></div>
      <ul class="wardrobe">${all.map((k) => { const got = have.includes(k);
        return `<li class="${got ? 'is-got' : ''}">${ongSvg({ size: 72, wear: [k], yay: got })}<b>${esc(tl(COSTUMES[k].name))}</b>${got ? '' : `<span class="lock">${icon('lock', 14)}<span class="sr-only">${esc(t('story.locked'))}</span></span>`}</li>`; }).join('')}</ul></section>
  </div>`;
  on(root, 'click', '[data-start]', (e, b) => { startQuest(b.dataset.start); location.hash = `#/nav/${encodeURIComponent(b.dataset.first)}?quest=1`; });
  const endScene = liveRiver(root, { lines: LINES, onFish: keys('fish', 3), onBird: keys('bird', 3) });
  const endPlanner = mountPlanner(root);
  return () => { endScene(); endPlanner?.(); };
}

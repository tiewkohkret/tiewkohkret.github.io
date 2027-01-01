// หน้าของน้องโอ่งอ่าง: แตะทักน้อง เลือกภารกิจ และดูชุดที่เก็บได้
import { t, tl } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { getQuest, questDone, startQuest } from '../lib/quest.js';
import { COSTUMES, costumeFor, closet, starsFor } from '../lib/story.js';
import { ongSvg } from '../components/ong.js';
import { river } from '../components/river.js';

const LINES = ['ong.hi', 'ong.l1', 'ong.l2', 'ong.l3', 'ong.l4'];

function mission(r) {
  const stops = r.stops.map((id) => store.place(id)).filter(Boolean);
  if (!stops.length) return '';
  const q = getQuest(r.id), done = questDone(r.id), c = costumeFor(r);
  const stars = done ? starsFor(done.best ?? done.helped ?? 0, done.total) : 0;
  return `<article class="mission${done ? ' is-done' : ''}">
    <span class="mission__ong">${ongSvg({ size: 76, wear: [c], yay: !!done })}</span>
    <div class="mission__txt"><h3><a href="#/route/${esc(r.id)}">${esc(tl(r.name))}</a></h3>
      <p>${icon(COSTUMES[c].ic, 16)}${esc(tl(COSTUMES[c].name))}</p>
      ${done ? `<span class="story-stars story-stars--sm">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></span>` : `<small>${esc(t('explore.stops', { n: stops.length }))}</small>`}</div>
    ${q ? `<a class="btn btn--primary" href="#/nav/${esc(stops[q.i]?.id || stops[0].id)}?quest=1">${esc(t('ong.resume'))}</a>`
      : `<button type="button" class="btn ${done ? 'btn--outline' : 'btn--primary'}" data-start="${esc(r.id)}" data-first="${esc(stops[0].id)}">${esc(t(done ? 'ong.again' : 'ong.go'))}</button>`}
  </article>`;
}

export function render(root) {
  const routes = store.routes().filter((r) => r.published !== false);
  const have = closet();
  const all = [...new Set([...routes.map(costumeFor), ...have])];
  root.innerHTML = `
  ${river({ say: t('ong.hi'), size: 150, top: `<h1>${esc(t('mascot.name'))}</h1>` })}
  <div class="page ong-page">
    <section class="anchor" id="missions"><div class="section-head"><h2>${esc(t('ong.pick'))}</h2></div>
      <div class="missions">${routes.map(mission).join('')}</div></section>
    <section class="anchor" id="closet"><div class="section-head"><h2>${esc(t('story.closet'))}</h2><b class="closet-n">${have.length}/${all.length}</b></div>
      <ul class="wardrobe">${all.map((k) => { const got = have.includes(k);
        return `<li class="${got ? 'is-got' : ''}">${ongSvg({ size: 72, wear: [k], yay: got })}<b>${esc(tl(COSTUMES[k].name))}</b>${got ? '' : `<span class="lock">${icon('lock', 14)}<span class="sr-only">${esc(t('story.locked'))}</span></span>`}</li>`; }).join('')}</ul></section>
  </div>`;
  on(root, 'click', '[data-start]', (e, b) => { startQuest(b.dataset.start); location.hash = `#/nav/${encodeURIComponent(b.dataset.first)}?quest=1`; });
  let i = 0;
  on(root, 'click', '[data-act="poke"]', (e, b) => {
    i = (i + 1) % LINES.length;
    root.querySelector('.say').textContent = t(LINES[i]);
    const o = b.querySelector('.ong'); o.classList.remove('ong--jump'); void o.getBoundingClientRect(); o.classList.add('ong--jump');
  });
}

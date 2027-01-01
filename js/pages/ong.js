// หน้าของน้องโอ่งอ่าง: แตะทักน้อง เลือกภารกิจ และแต่งตัวด้วยชิ้นส่วนที่เก็บได้
import { t, tl, fmtDuration } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { getQuest, questDone, startQuest, myRoute } from '../lib/quest.js';
import { myParts, wearing, setWear, toggleWear, partName, starsFor } from '../lib/story.js';
import { PARTS, PART_IDS, partSvg } from '../lib/parts.js';
import { SCENE_IDS, sceneFor, sceneName, sceneSvg, collection } from '../components/scenes.js';
import { ongSvg } from '../components/ong.js';
import { routeStats } from '../lib/planner.js';
import { plannerHtml, mountPlanner } from './explore.js';
import { river, liveRiver, dressBoat } from '../components/river.js';

const keys = (k, n) => Array.from({ length: n }, (_, i) => `ong.${k}${i + 1}`);
// สลับคำเชิญชวนกับเรื่องเล่า
const LINES = ['ong.hi', ...keys('inv', 8).flatMap((k, i) => [k, `ong.l${i + 1}`])];

function mission(r) {
  const stops = r.stops.map((id) => store.place(id)).filter(Boolean);
  if (!stops.length) return '';
  const q = getQuest(r.id), done = questDone(r.id), st = r.stats || routeStats(stops, r.mode);
  const stars = done ? starsFor(done.best ?? done.helped ?? 0, done.total) : 0;
  return `<article class="mission${done ? ' is-done' : ''}">
    <span class="mission__pic">${sceneSvg(sceneFor(r), { size: 84 })}</span>
    <div class="mission__txt"><h3>${esc(tl(r.name))}</h3>
      <div class="mission__meta"><span>${icon('clock', 14)}${esc(fmtDuration(st.minutes))}</span><span>${icon(r.mode === 'bike' ? 'bike' : 'footprints', 14)}${esc(t(r.mode === 'bike' ? 'explore.bikeMode' : 'explore.walk'))}</span><span>${icon('map-pin', 14)}${esc(t('explore.stops', { n: stops.length }))}</span></div>
      <p>${icon('sparkles', 16)}${esc(t('scene.reward', { c: sceneName(sceneFor(r)) }))}</p>
      ${done ? `<span class="story-stars story-stars--sm">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></span>` : ''}</div>
    <div class="mission__btns"><a class="btn btn--outline" href="#/route/${esc(r.id)}">${esc(t('ong.detail'))}</a>
    ${q ? `<a class="btn btn--primary" href="#/nav/${esc(stops[q.i]?.id || stops[0].id)}?quest=1">${esc(t('quest.resume'))}</a>`
      : `<button type="button" class="btn btn--primary" data-start="${esc(r.id)}" data-first="${esc(stops[0].id)}">${esc(t(done ? 'quest.restart' : 'quest.start'))}</button>`}</div>
  </article>`;
}

// คอลเลกชันอนิเมชัน: จบหนึ่งเส้นทางได้หนึ่งฉาก
function collectionHtml() {
  const have = collection();
  return `<div class="section-head"><h2>${esc(t('scene.title'))}</h2><b class="closet-n">${have.length}/${SCENE_IDS.length}</b></div>
    <ul class="scenes">${SCENE_IDS.map((id) => { const got = have.includes(id);
      return `<li class="${got ? 'is-got' : ''}">${sceneSvg(id, { play: got, dressed: got })}<b>${esc(sceneName(id))}</b>${got ? '' : `<span class="lock">${icon('lock', 15)}<span class="sr-only">${esc(t('story.locked'))}</span></span>`}</li>`; }).join('')}</ul>`;
}

// ตู้ชิ้นส่วน: น้องตัวเดียว แตะชิ้นส่วนเพื่อใส่หรือถอด
function dressHtml() {
  const have = myParts(), on = wearing();
  return `<div class="section-head"><h2>${esc(t('dress.title'))}</h2><b class="closet-n">${have.length}/${PART_IDS.length}</b></div>
    <div class="dress"><div class="dress__model">${ongSvg({ size: 250, wear: on, yay: on.length > 0, roomy: true, cls: 'ong--idle' })}
        <div class="dress__btns"><button type="button" class="btn btn--outline" data-dress="random" ${have.length ? '' : 'disabled'}>${esc(t('dress.random'))}</button>
        <button type="button" class="btn btn--outline" data-dress="clear" ${on.length ? '' : 'disabled'}>${esc(t('dress.clear'))}</button></div></div>
      <div class="dress__box">${have.length ? '' : `<p>${esc(t('dress.empty'))}</p>`}
      <ul class="parts">${PART_IDS.map((id) => { const got = have.includes(id);
        return `<li>${got ? `<button type="button" data-part="${id}" aria-pressed="${on.includes(id)}" aria-label="${esc(partName(id))}" title="${esc(partName(id))}">${partSvg(id)}</button>` : `<span class="parts__no">${partSvg(id, 48, true)}<span class="sr-only">${esc(t('story.locked'))}</span></span>`}</li>`; }).join('')}</ul></div></div>`;
}

export function render(root) {
  const routes = store.routes().filter((r) => r.published !== false);
  root.innerHTML = `
  ${river({ say: t('ong.hi'), size: 150, top: `<h1>${esc(t('ong.title'))}</h1>` })}
  <div class="page ong-page">
    <section class="anchor" id="routes"><div class="section-head"><h2>${esc(t('explore.title'))}</h2></div>
      <div class="missions">${[myRoute(), ...routes].filter(Boolean).map(mission).join('')}</div></section>
    ${plannerHtml()}
    <section class="anchor" id="collection">${collectionHtml()}</section>
    <section class="anchor" id="dress">${dressHtml()}</section>
  </div>`;
  on(root, 'click', '[data-start]', (e, b) => { startQuest(b.dataset.start); location.hash = `#/nav/${encodeURIComponent(b.dataset.first)}?quest=1`; });
  const dress = root.querySelector('#dress');
  on(dress, 'click', '[data-part], [data-dress]', (e, b) => {
    const { part, dress: act } = b.dataset;
    if (part) toggleWear(part);
    else if (act === 'clear') setWear([]);
    else {
      const bySlot = Object.groupBy ? Object.groupBy(myParts(), (id) => PARTS[id].slot) : myParts().reduce((o, id) => { (o[PARTS[id].slot] ||= []).push(id); return o; }, {});
      const pool = Object.values(bySlot), sure = Math.floor(Math.random() * pool.length); // อย่างน้อยหนึ่งชิ้นเสมอ
      setWear(pool.filter((_, i) => i === sure || Math.random() < .75).map((l) => l[Math.floor(Math.random() * l.length)]));
    }
    dress.innerHTML = dressHtml();
    dress.querySelector('.dress__model .ong').classList.add('ong--jump');
    dressBoat(root);
    root.querySelector('#collection').innerHTML = collectionHtml();
    (dress.querySelector(part ? `[data-part="${part}"]` : `[data-dress="${act}"]:not([disabled])`) || dress.querySelector('[data-dress]:not([disabled])'))?.focus({ preventScroll: true });
  });
  const endScene = liveRiver(root, { lines: LINES, onFish: keys('fish', 3), onBird: keys('bird', 3), onShip: keys('ship', 3) });
  const endPlanner = mountPlanner(root);
  return () => { endScene(); endPlanner?.(); };
}

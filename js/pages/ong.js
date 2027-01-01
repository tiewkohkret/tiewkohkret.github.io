// หน้าของน้องโอ่งอ่าง: แตะทักน้อง เลือกภารกิจ และแต่งตัวด้วยชิ้นส่วนที่เก็บได้
import { t, tl, fmtDuration } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { getQuest, questDone, startQuest, myRoute } from '../lib/quest.js';
import { myParts, wearing, setWear, toggleWear, partName, starsFor } from '../lib/story.js';
import { tripDone, tripGoing } from '../lib/trip.js';
import { PARTS, PART_IDS, partSvg } from '../lib/parts.js';
import { SCENE_IDS, sceneFor, sceneName, sceneSvg, collection, myPose, setPose, rideOn } from '../components/scenes.js';
import { loadEngine, stopEngine } from '../lib/engine.js';
import { toast } from '../lib/toast.js';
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

// ภารกิจแรก: ออกจากบ้านมาให้ถึงเกาะเกร็ด
const tripCard = () => `<article class="mission${tripDone() ? ' is-done' : ''}">
    <span class="mission__pic">${sceneSvg('harley', { size: 84 })}</span>
    <div class="mission__txt"><h3>${esc(t('trip.title'))}</h3>
      <div class="mission__meta"><span>${icon('house', 14)}${esc(t('trip.from'))}</span><span>${icon('flag', 14)}${esc(t('trip.to'))}</span></div>
      <p>${icon('sparkles', 16)}${esc(t('scene.reward', { c: sceneName('harley') }))}</p></div>
    <div class="mission__btns"><a class="btn btn--outline" href="#/guide">${esc(t('trip.guide'))}</a>
      <a class="btn btn--primary" href="#/trip">${esc(t(tripDone() ? 'trip.see' : tripGoing() ? 'quest.resume' : 'quest.start'))}</a></div>
  </article>`;

// ห้องแต่งตัว: เลือกอนิเมชัน แล้วแตะชิ้นส่วนเพื่อใส่หรือถอด
const stageHtml = () => `<div class="dress__stage">${sceneSvg(myPose(), { size: 340 })}</div>
    <div class="dress__btns"><button type="button" class="btn btn--outline" data-dress="random" ${myParts().length ? '' : 'disabled'}>${esc(t('dress.random'))}</button>
      <button type="button" class="btn btn--outline" data-dress="clear" ${wearing().length ? '' : 'disabled'}>${esc(t('dress.clear'))}</button></div>`;
function scenesHtml() {
  const have = collection(), pose = myPose();
  return `<div class="dress__head"><h3>${esc(t('scene.title'))}</h3><b class="closet-n">${have.length}/${SCENE_IDS.length}</b></div>
    <ul class="scenes">${SCENE_IDS.map((id) => { const got = have.includes(id);
      return `<li><button type="button" class="${got ? 'is-got' : ''}" data-scene="${id}" aria-pressed="${id === pose}">${sceneSvg(id, { size: 84, play: got, dressed: false })}<b>${esc(sceneName(id))}</b>${got ? '' : `<span class="lock">${icon('lock', 13)}<span class="sr-only">${esc(t('story.locked'))}</span></span>`}</button></li>`; }).join('')}</ul>`;
}
function partsHtml() {
  const have = myParts(), on = wearing();
  return `<div class="dress__head"><h3>${esc(t('dress.parts'))}</h3><b class="closet-n">${have.length}/${PART_IDS.length}</b></div>
    ${have.length ? '' : `<p>${esc(t('dress.empty'))}</p>`}
    <ul class="parts">${PART_IDS.map((id) => { const got = have.includes(id);
      return `<li>${got ? `<button type="button" data-part="${id}" aria-pressed="${on.includes(id)}" aria-label="${esc(partName(id))}" title="${esc(partName(id))}">${partSvg(id)}</button>` : `<span class="parts__no">${partSvg(id, 48, true)}<span class="sr-only">${esc(t('story.locked'))}</span></span>`}</li>`; }).join('')}</ul>`;
}
// อนิเมชันที่ยังไม่ได้ บอกวิธีได้มา
function howToGet(id) {
  if (id === 'harley') return t('scene.howFirst');
  const r = store.routes().find((x) => x.published !== false && sceneFor(x) === id);
  return t('scene.howRoute', { r: r ? tl(r.name) : t('ong.ownRoute') });
}

export function render(root) {
  const routes = store.routes().filter((r) => r.published !== false);
  root.innerHTML = `
  ${river({ say: t('ong.hi'), size: 150, top: `<h1>${esc(t('ong.title'))}</h1>` })}
  <div class="page ong-page">
    <section class="anchor" id="routes"><div class="section-head"><h2>${esc(t('explore.title'))}</h2></div>
      <div class="missions">${tripCard()}${[myRoute(), ...routes].filter(Boolean).map(mission).join('')}</div></section>
    ${plannerHtml()}
    <section class="anchor" id="dress"><div class="section-head"><h2>${esc(t('dress.title'))}</h2></div>
      <div class="dress"><div class="dress__model">${stageHtml()}</div>
        <div class="dress__box"><div class="anchor" id="collection">${scenesHtml()}</div><div id="parts">${partsHtml()}</div></div></div></section>
  </div>`;
  on(root, 'click', '[data-start]', (e, b) => { startQuest(b.dataset.start); location.hash = `#/nav/${encodeURIComponent(b.dataset.first)}?quest=1`; });
  const dress = root.querySelector('#dress');
  // ท่าซ้อนฮาร์เลย์มีเสียงเครื่องยนต์ แตะภาพใหญ่เพื่อฟังอีกครั้ง
  const cheer = () => { const p = myPose(); if (p === 'harley') rideOn(dress.querySelector('.dress__stage .scene')); else stopEngine(); };
  on(dress, 'click', '.dress__stage', cheer);
  on(dress, 'click', '[data-part], [data-dress], [data-scene]', (e, b) => {
    const { part, dress: act, scene } = b.dataset;
    const stage = dress.querySelector('.dress__model');
    if (scene) {
      if (!collection().includes(scene)) { toast(howToGet(scene)); return; }
      setPose(scene); stage.innerHTML = stageHtml();
      cheer();
      dress.querySelectorAll('[data-scene]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      return;
    }
    if (part) toggleWear(part);
    else if (act === 'clear') setWear([]);
    else {
      const bySlot = Object.groupBy ? Object.groupBy(myParts(), (id) => PARTS[id].slot) : myParts().reduce((o, id) => { (o[PARTS[id].slot] ||= []).push(id); return o; }, {});
      const pool = Object.values(bySlot), sure = Math.floor(Math.random() * pool.length); // อย่างน้อยหนึ่งชิ้นเสมอ
      setWear(pool.filter((_, i) => i === sure || Math.random() < .75).map((l) => l[Math.floor(Math.random() * l.length)]));
    }
    stage.innerHTML = stageHtml(); stage.firstElementChild.classList.add('is-new');
    dress.querySelector('#parts').innerHTML = partsHtml();
    dressBoat(root);
    (dress.querySelector(part ? `[data-part="${part}"]` : `[data-dress="${act}"]:not([disabled])`) || dress.querySelector('[data-dress]:not([disabled])'))?.focus({ preventScroll: true });
  });
  if (collection().includes('harley')) loadEngine();
  const endScene = liveRiver(root, { lines: LINES, onFish: keys('fish', 3), onBird: keys('bird', 3), onShip: keys('ship', 3) });
  const endPlanner = mountPlanner(root);
  return () => { stopEngine(); endScene(); endPlanner?.(); };
}

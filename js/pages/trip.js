// หน้าภารกิจ "เดินทางมาเกาะเกร็ด" (#/trip)
import { t, tl, fmtDistance } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { geoUri } from '../lib/geo.js';
import { tracker, startTracking, stopTracking } from '../lib/tracker.js';
import { getTrip, tripDone, tripGoing, startTrip, finishTrip, leftToGo } from '../lib/trip.js';
import { loadSound, stopSound } from '../lib/engine.js';
import { sceneSvg, sceneName, setPose, rideOn } from '../components/scenes.js';
import { pageHead } from '../components/ui.js';

export function render(root) {
  let started = false, denied = false;
  const pier = store.place('p-pier-sanam');

  const progress = () => {
    const trip = getTrip(), loc = tracker.active ? tracker.loc : null;
    if (denied) return `<p class="nav-note nav-note--warn">${esc(t('go.noLocation'))}</p>`;
    if (!loc) return `<p class="trip__left">${esc(t('go.locating'))}</p>`;
    const d = leftToGo(loc), from = Math.max(getTrip()?.from || trip.from || d, 1), p = Math.max(.03, Math.min(.97, 1 - d / from));
    return `<div class="trip__road" style="--p:${p.toFixed(3)}" aria-hidden="true">${icon('house', 20)}<i><b></b></i>${icon('flag', 20)}</div>
      <p class="trip__left"><b>${esc(t('trip.left', { d: fmtDistance(d) }))}</b><small>${esc(t('trip.straight'))}</small></p>`;
  };
  const body = () => {
    if (tripDone()) return `<h2>${esc(t('trip.doneTitle'))}</h2><p class="story-reward">${esc(t('scene.got', { c: sceneName('harley') }))}</p>
      <div class="trip__btns"><a class="btn btn--primary" href="#/ong#dress" data-use>${icon('shirt', 18)}${esc(t('scene.use'))}</a><a class="btn btn--outline" href="#/ong#routes">${esc(t('trip.routes'))}</a></div>`;
    if (tripGoing()) return `<div id="trip-go" aria-live="polite">${progress()}</div>
      <p class="small">${esc(t('trip.reopen'))}</p>
      <div class="trip__btns"><a class="btn btn--primary" href="${geoUri(pier)}" target="_blank" rel="noopener">${icon('navigation', 18)}${esc(t('trip.maps'))}</a>
        <button type="button" class="btn btn--outline" data-here>${icon('circle-check', 18)}${esc(t('quest.here'))}</button></div>`;
    return `<p class="bubble trip__say">${esc(t('trip.invite'))}</p><p class="small">${esc(t('trip.how', { p: (tl(pier?.name) || '').replace(/\s*[(（].*$/, '') }))}</p>
      <button type="button" class="btn btn--primary btn--lg btn--block" data-go>${icon('navigation', 20)}${esc(t('quest.start'))}</button>`;
  };
  const draw = () => {
    const done = tripDone();
    root.innerHTML = `<section class="page narrow trip">${pageHead(t('trip.title'), '', '#/ong#routes')}
      <div class="trip__card">${done ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>` : ''}
        <button type="button" class="trip__scene" aria-label="${esc(sceneName('harley'))}">${sceneSvg('harley', { size: 360 })}</button>${body()}</div></section>`;
  };
  async function locate() {
    const was = tracker.active;
    try { await startTracking(); started = !was; denied = false; } catch { denied = true; }
    tick();
  }
  const tick = () => { const box = root.querySelector('#trip-go'); if (box && tripGoing()) box.innerHTML = progress(); };

  on(root, 'click', '[data-go]', () => { startTrip(); draw(); rideOn(root.querySelector('.scene')); locate(); });
  on(root, 'click', '[data-here]', () => finishTrip());
  on(root, 'click', '[data-use]', () => setPose('harley'));
  on(root, 'click', '.trip__scene', () => rideOn(root.querySelector('.scene')));
  loadSound('harley');
  const off = tracker.subscribe(tick);
  const arrived = () => { draw(); rideOn(root.querySelector('.scene')); };
  window.addEventListener('trip:done', arrived);
  draw();
  if (tripGoing()) locate(); // กดเริ่มไว้แล้ว เปิดหน้านี้อีกครั้งจึงตรวจตำแหน่งให้เลย
  return () => { stopSound(); off(); window.removeEventListener('trip:done', arrived); if (started && tripDone()) stopTracking(); };
}

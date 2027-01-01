// หน้านำทางในเว็บ (#/nav/{placeId}) — เดิน/ปั่นจักรยาน รวมเรือข้ามฟาก บอกทางทีละจุด
// ─────────────────────────────────────────────────────────────
// • เส้นทางคำนวณในเครื่องจากข้อมูลทางของ OpenStreetMap (js/lib/router.js) ไม่ส่งตำแหน่งไปที่ใด
// • ขอตำแหน่งเมื่อผู้ใช้กด "เริ่ม" เท่านั้น
// ─────────────────────────────────────────────────────────────
import { t, tl, fmtDistance, fmtDuration, getLang } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { distance, geoUri } from '../lib/geo.js';
import { createMap, placeIcon, liveUserIcon, mapAvailable, L } from '../components/map.js';
import { tracker, startTracking, stopTracking, enableCompass } from '../lib/tracker.js';
import { loadPaths, findRoute, progressOn } from '../lib/router.js';
import { routeOf, getQuest, questStops, completeStop, saveQuest } from '../lib/quest.js';
import { eventOf, grantPart, partName, toggleWear, wearing, starsFor } from '../lib/story.js';
import { EVENTS, choicesFor } from '../lib/incidents.js';
import { partSvg } from '../lib/parts.js';
import { sceneFor, sceneName, sceneSvg, collection, setPose } from '../components/scenes.js';
import { ongSvg } from '../components/ong.js';
import { saveRewardCard } from '../lib/rewardCard.js';
import { toast } from '../lib/toast.js';

const START_PIER = 'p-pier-sanam'; // ท่าเรือหลักฝั่งปากเกร็ด (ใช้แสดงเส้นทางตัวอย่างเมื่อยังไม่รู้ตำแหน่ง)
const FAR_M = 1500; // ห่างทางเดินบนเกาะเกินนี้ = ยังไม่ถึงเกาะ
const ARRIVE_M = 5; // ใกล้จุดหมายเท่านี้ (เมตร) นับว่าถึงแล้ว
const GPS_SLACK_M = 15; // เผื่อความคลาดเคลื่อนที่มือถือแจ้งมา ไม่เกินเท่านี้
const MAX_ACC_M = 60; // ตำแหน่งหยาบกว่านี้ยังไม่นับ รอให้แม่นขึ้นก่อน
const VOICE_KEY = 'kohkret.navVoice';
const MODE_KEY = 'kohkret.navMode';
let audio = null;

const ARROW = { start: 'arrow-up', left: 'corner-up-left', right: 'corner-up-right', 'slight-left': 'arrow-up-left', 'slight-right': 'arrow-up-right', uturn: 'undo-2', ferry: 'ship', arrive: 'flag-triangle-right' };
const DIRS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

function lsGet(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* ไม่เป็นไร */ } }

/** ชื่อท่าเรือที่ใกล้จุดนี้ที่สุด (จากรายชื่อสถานที่) */
function pierName(p) {
  let best = null, bd = 250;
  for (const x of store.places()) if (x.category === 'pier') { const d = distance(p, x); if (d < bd) { bd = d; best = x; } }
  return best ? tl(best.name) : t('go.pierHere');
}

function stepText(s) {
  if (!s) return '';
  if (s.type === 'start') return t('go.head', { dir: t('go.dir.' + DIRS[Math.round(s.dir / 45) % 8]) });
  if (s.type === 'ferry') return t('go.ferry', { from: pierName(s.from), to: pierName(s.to) });
  return t('go.' + s.type);
}

const fmtMin = (sec) => fmtDuration(Math.max(1, Math.round(sec / 60)));
function clock(sec) {
  const d = new Date(Date.now() + sec * 1000);
  return d.toLocaleTimeString(getLang() === 'zh' ? 'zh-CN' : getLang() === 'en' ? 'en-GB' : 'th-TH', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' });
}

export function render(root, { params, query }) {
  const dest = store.place(params[0]);
  if (!dest) {
    root.innerHTML = `<section class="page narrow center"><h1>${esc(t('c.notFound'))}</h1><a class="btn btn--primary" href="#/map">${esc(t('nav.map'))}</a></section>`;
    return;
  }
  const S = {
    mode: query.m === 'bike' || query.m === 'walk' ? query.m : lsGet(MODE_KEY, 'walk'),
    voice: lsGet(VOICE_KEY, '1') === '1' && 'speechSynthesis' in window,
    phase: 'preview', // preview | locating | far | go | arrived | error
    route: null, fromPier: true, k: 0, offCount: 0, lastReroute: 0,
    follow: true, said: new Set(), weStarted: false, farM: 0,
  };
  // โหมดภารกิจ: มาจาก "เริ่มเดินทาง" ในหน้าเส้นทาง และปลายทางคือจุดปัจจุบันของภารกิจ
  let quest = query.quest ? getQuest() : null;
  let qStops = questStops(quest);
  if (quest && qStops[quest.i]?.id !== dest.id) quest = null;
  const qRoute = quest ? routeOf(quest.routeId) : null;
  const back = quest ? `#/route/${encodeURIComponent(quest.routeId)}` : `#/place/${encodeURIComponent(dest.id)}`;
  const prevStop = quest && quest.i > 0 ? qStops[quest.i - 1] : null;
  if (quest) { quest.helped ||= []; quest.got ||= {}; }
  const ev = quest ? eventOf(quest) : null; // เหตุการณ์ที่สุ่มได้สำหรับจุดนี้
  const TAPS = 8;
  // ขั้นของเนื้อเรื่อง: intro (เปิดเรื่อง) | puzzle (ถึงจุด เลือกของช่วยน้อง) | fixed (ช่วยสำเร็จ)
  if (quest && quest.i === 0 && !quest.intro) S.story = 'intro';
  const shortName = (p) => tl(p?.name || '').replace(/\s*[(（].*$/, '');
  const goHelp = (i) => `${tl(eventOf(quest, i).problem)} ${t('story.goHelp', { p: shortName(qStops[i]) })}`;

  root.innerHTML = `
  <section class="navview" aria-label="${esc(t('go.title'))}">
    <div class="navview__map" id="nav-map" role="application"></div>
    <div class="nav-top" id="nav-top" aria-live="polite"></div>
    <div class="nav-tools">
      <button type="button" class="fab" data-act="recenter" hidden title="${esc(t('go.recenter'))}">${icon('locate-fixed', 22)}<span class="sr-only">${esc(t('go.recenter'))}</span></button>
    </div>
    <div class="nav-card" id="nav-card"></div>
  </section>`;

  const top = root.querySelector('#nav-top');
  const card = root.querySelector('#nav-card');
  const recenterBtn = root.querySelector('[data-act="recenter"]');
  // ปุ่ม/ลิขสิทธิ์แผนที่ ให้อยู่เหนือแผงด้านล่างเสมอ
  const view = root.querySelector('.navview');
  const ro = new ResizeObserver(() => view.style.setProperty('--card-h', card.offsetHeight + 'px'));
  ro.observe(card);

  // ── แผนที่ ──
  let map = null;
  const layers = { route: null, done: null, me: null, acc: null };
  if (mapAvailable()) {
    map = createMap(root.querySelector('#nav-map'), { zoom: 17, center: [dest.lat, dest.lng] });
    L.marker([dest.lat, dest.lng], { icon: placeIcon(dest, true), keyboard: false, interactive: false, zIndexOffset: 1000 }).addTo(map);
    // จุดอื่น ๆ ของภารกิจ: หมุดตัวเลข (จุดที่ผ่านแล้วเป็นเครื่องหมายถูก)
    if (quest) qStops.forEach((p, i) => {
      if (p.id === dest.id) return;
      const ok = quest.done.includes(p.id);
      L.marker([p.lat, p.lng], { interactive: false, keyboard: false, zIndexOffset: 500,
        icon: L.divIcon({ className: 'mk-wrap', iconSize: [26, 26], iconAnchor: [13, 13], html: `<div class="mk-num ${ok ? 'is-done' : ''}">${ok ? '✓' : i + 1}</div>` }) }).addTo(map);
    });
    map.on('dragstart', () => { if (S.phase === 'go' || S.phase === 'far') { S.follow = false; recenterBtn.hidden = false; } });
  }

  function drawRoute(fromIdx = 0, fromPt = null) {
    if (!map || !S.route) return;
    layers.route?.remove();
    const { line, flags } = S.route;
    const g = L.layerGroup();
    // แบ่งเป็นช่วงเดิน (เส้นทึบ) กับช่วงนั่งเรือ (เส้นประ)
    let run = [fromPt || line[fromIdx]], ferry = !!(flags[fromIdx + 1] & 1);
    const flush = () => {
      if (run.length < 2) return;
      const ll = run.map((p) => [p.lat, p.lng]);
      if (ferry) L.polyline(ll, { color: '#2C6E99', weight: 4, dashArray: '2 9', lineCap: 'round', interactive: false }).addTo(g);
      else {
        L.polyline(ll, { color: '#fff', weight: 10, opacity: 0.95, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(g);
        L.polyline(ll, { color: S.fromPier ? '#7DA7D9' : '#1A73E8', weight: 6, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(g);
      }
    };
    for (let k = fromIdx + 1; k < line.length; k++) {
      const f = !!(flags[k] & 1);
      if (f !== ferry) { flush(); run = [run[run.length - 1]]; ferry = f; }
      run.push(line[k]);
    }
    flush();
    layers.route = g.addTo(map);
  }

  function drawMe(loc) {
    if (!map || !loc) return;
    const ll = [loc.lat, loc.lng];
    if (!layers.me) {
      layers.acc = L.circle(ll, { radius: 30, color: '#1A73E8', weight: 1, fillOpacity: 0.1, interactive: false }).addTo(map);
      layers.me = L.marker(ll, { icon: liveUserIcon(), keyboard: false, interactive: false, zIndexOffset: 2000 }).addTo(map);
    } else { layers.me.setLatLng(ll); layers.acc.setLatLng(ll); }
    layers.acc.setRadius(Math.min(loc.acc || 30, 200));
    const el = layers.me.getElement();
    if (el) {
      const cone = el.querySelector('.mk-me__cone');
      const h = tracker.heading;
      if (h != null) { cone.hidden = false; cone.style.transform = `rotate(${Math.round(h)}deg)`; } else cone.hidden = true;
      el.querySelector('.mk-me').classList.toggle('is-stale', tracker.stale);
    }
  }

  function fitRoute() {
    if (!map || !S.route) return;
    map.fitBounds(L.latLngBounds(S.route.line.map((p) => [p.lat, p.lng])), { paddingTopLeft: [30, 110], paddingBottomRight: [30, 230], maxZoom: 18 });
  }

  // ── เสียง ──
  function say(text) {
    if (!S.voice || !text) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = { th: 'th-TH', en: 'en-US', zh: 'zh-CN' }[getLang()] || 'th-TH';
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch { /* เครื่องไม่รองรับ */ }
  }

  // ── หน้าจอไม่ดับระหว่างนำทาง ──
  let lock = null;
  async function keepAwake() {
    try { if ('wakeLock' in navigator && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch { lock = null; }
  }
  const onVis = () => { if (document.visibilityState === 'visible' && S.phase === 'go') keepAwake(); };
  document.addEventListener('visibilitychange', onVis);

  // ── แผงด้านล่าง ──
  const modeSeg = () => `<div class="nav-mode" role="group" aria-label="${esc(t('go.mode'))}">
      <button type="button" data-mode="walk" aria-pressed="${S.mode === 'walk'}">${icon('footprints', 16)}${esc(t('go.walk'))}</button>
      <button type="button" data-mode="bike" aria-pressed="${S.mode === 'bike'}">${icon('bike', 16)}${esc(t('go.bike'))}</button>
    </div>`;
  const summary = () => S.route ? `<span class="nav-sum"><b>${esc(fmtMin(S.route.sec))}</b> · ${esc(fmtDistance(S.route.meters))}${S.route.ferries ? ' · ' + esc(t('go.withFerry')) : ''}</span>` : '';

  function questBar() {
    if (!quest) return '';
    const dots = qStops.map((p, i) => `<span class="qdot ${quest.done.includes(p.id) ? 'is-done' : ''} ${i === quest.i ? 'is-cur' : ''}"></span>`).join('');
    return `<div class="quest-bar"><div class="quest-bar__t">${icon('flag', 14)}<span>${esc(t('quest.label', { r: tl(qRoute.name), n: quest.i + 1, t: qStops.length }))}</span></div>
      <div class="qdots" aria-hidden="true">${dots}</div><span class="qhearts" title="${esc(t('story.heart'))}">${icon('heart', 14)} ${quest.helped.length}</span>
      ${S.phase === 'arrived' || S.phase === 'finished' ? '' : `<div class="quest-mission">${ongSvg({ size: 34, need: ev.face })}<span>${esc(t('story.mission', { e: tl(ev.title) }))}</span></div>`}
      ${S.phase === 'arrived' || S.phase === 'finished' ? '' : `<div class="quest-bar__acts"><button type="button" class="linkish" data-act="q-here">${icon('circle-check', 14)}${esc(t('quest.here'))}</button><button type="button" class="linkish" data-act="q-skip">${esc(t('quest.skip'))} ${icon('chevron-right', 14)}</button></div>`}</div>`;
  }

  // ชิ้นส่วนที่ได้จากจุดนี้
  function gotPart() {
    const part = quest.got[dest.id], on = part && wearing().includes(part);
    return part ? `<div class="got-part"><span class="got-part__pic">${partSvg(part, 48)}</span><span><small>${esc(t('dress.got'))}</small><b>${esc(partName(part))}</b></span>
      <button type="button" class="btn btn--outline" data-act="q-wear" aria-pressed="${!!on}">${esc(t(on ? 'dress.takeOff' : 'dress.wear'))}</button></div>${S.newScene ? `<p class="story-reward got-scene">${esc(t('scene.got', { c: sceneName(S.newScene) }))}</p>` : ''}` : `<p class="small muted">${esc(t('dress.complete'))}</p>`;
  }

  function drawCard() {
    const name = esc(tl(dest.name));
    const voiceBtn = 'speechSynthesis' in window
      ? `<button type="button" class="btn btn--icon btn--ghost" data-act="voice" aria-pressed="${S.voice}" title="${esc(t('go.voice'))}">${icon(S.voice ? 'volume-2' : 'volume-x', 20)}<span class="sr-only">${esc(t('go.voice'))}</span></button>` : '';
    if (S.phase === 'go') {
      const left = Math.max(0, S.route.meters - (S.done || 0));
      const leftSec = S.route.sec * (S.route.meters ? left / S.route.meters : 0);
      card.innerHTML = `${questBar()}<div class="nav-card__row">
          <div class="nav-card__main"><b class="nav-eta">${esc(fmtMin(leftSec))}</b><small>${esc(fmtDistance(left))} · ${esc(t('go.arriveAt', { t: clock(leftSec) }))}</small></div>
          ${voiceBtn}
          <button type="button" class="btn btn--outline" data-act="overview">${icon('route', 18)}<span class="sr-only">${esc(t('go.overview'))}</span></button>
          <button type="button" class="btn btn--danger" data-act="stop">${esc(t('go.stop'))}</button>
        </div>
        <p class="nav-card__to">${icon('map-pin', 14)}${name}</p>`;
      return;
    }
    if (S.phase === 'finished') {
      const stars = starsFor(S.win.helped, S.win.total), got = S.win.parts, scene = sceneFor(qRoute);
      const mins = fmtDuration(Math.max(1, Math.round((Date.now() - S.win.startedAt) / 60000)));
      card.innerHTML = `<div class="story-win">
          <div class="confetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
          ${sceneSvg(scene, { size: 168 })}
          <h2>${esc(t('story.winTitle'))}</h2>
          <p class="story-reward">${esc(t('scene.got', { c: sceneName(scene) }))}</p>
          ${got.length ? `<ul class="win-parts">${got.map((id) => `<li title="${esc(partName(id))}">${partSvg(id, 34)}<span class="sr-only">${esc(partName(id))}</span></li>`).join('')}</ul>` : ''}
          <p class="story-stars" aria-label="${stars}/3">${'★'.repeat(stars)}<span>${'★'.repeat(3 - stars)}</span></p>
          <p class="muted small">${esc(t('story.helped', { h: S.win.helped, t: S.win.total, m: mins }))}</p></div>
        <div class="nav-card__btns"><a class="btn btn--primary" href="#/ong#dress">${icon('shirt', 18)}${esc(t('scene.use'))}</a>
          <button type="button" class="btn btn--outline" data-act="q-card">${icon('download', 18)}${esc(t('story.card'))}</button></div>
        <a class="nav-card__more" href="${back}">${esc(t('quest.backRoute'))} ${icon('chevron-right', 14)}</a>`;
      return;
    }
    if (S.phase === 'arrived' && quest && S.story === 'fixed') {
      const next = qStops[quest.i + 1];
      card.innerHTML = `${questBar()}<div class="story">
          <div class="story__ong">${ongSvg({ size: 92, yay: true, wear: wearing(), cls: 'ong--jump' })}<span class="story__heart">${esc(t('story.heart'))}</span></div>
          <div class="story__txt"><p class="bubble">${esc(tl(ev.fix))}</p></div></div>
        ${gotPart()}
        ${next ? `<p class="story__then"><b>${esc(t('story.then'))}</b> ${esc(goHelp(quest.i + 1))}</p>` : ''}
        <div class="nav-card__btns"><button type="button" class="btn btn--primary" data-act="q-next">${icon(next ? 'navigation' : 'flag', 18)}${esc(next ? t('story.toNext', { p: shortName(next) }) : t('story.claim'))}</button></div>
        <a class="nav-card__more" href="#/place/${esc(dest.id)}">${esc(t('go.seePlace'))} ${icon('chevron-right', 14)}</a>`;
      return;
    }
    if (S.phase === 'arrived' && quest) {
      const next = qStops[quest.i + 1];
      const head = `${questBar()}${gotPart()}<div class="story">
          <div class="story__ong">${ongSvg({ size: 84, need: ev.face, wear: wearing(), cls: S.wrong || S.taps ? 'ong--shake' : 'ong--idle' })}</div>
          <div class="story__txt"><p class="small muted">${icon('map-pin', 12)} ${name}</p>
            <p class="eyebrow-sm">${esc(tl(ev.title))}</p><p class="bubble">${esc(tl(ev.problem))}</p></div></div>`;
      // ภารกิจไม่บังคับ ไปต่อได้เลย
      const onward = `<button type="button" class="btn btn--outline btn--block q-onward" data-act="q-next">${esc(next ? t('story.toNext', { p: shortName(next) }) : t('story.claim'))}</button>`;
      card.innerHTML = ev.kind === 'tap' ? `${head}
        <button type="button" class="tap-help" data-act="q-tap"><span class="tap-help__ic">${icon(ev.ic, 30)}</span><b>${esc(tl(ev.act))}</b><small>${esc(t('story.tap', { n: TAPS - (S.taps || 0) }))}</small>
          <i style="--p:${(S.taps || 0) / TAPS}"></i></button>${onward}`
        : `${head}<p class="story__ask">${esc(S.wrong ? t('story.wrong') : t('story.ask'))}</p>
        <div class="story__opts">${choicesFor(ev.id, quest.i).map((o) => `<button type="button" class="story__opt${S.wrong === o ? ' is-wrong' : ''}" data-act="q-pick" data-item="${o}" ${S.wrong === o ? 'disabled' : ''}><span>${icon(EVENTS[o].ic, 26)}</span>${esc(tl(EVENTS[o].item))}</button>`).join('')}</div>${onward}`;
      return;
    }
    if (quest && S.story === 'intro' && S.phase !== 'go') {
      card.innerHTML = `<div class="story story--intro">
          <div class="story__ong">${ongSvg({ size: 96, need: ev.face, wear: wearing(), cls: 'ong--idle' })}</div>
          <div class="story__txt"><p class="eyebrow-sm">${esc(t('story.title'))}</p>
            <p class="bubble">${esc(t('story.intro', { r: tl(qRoute.name) }))}</p>
            <p class="story__then">${esc(goHelp(0))}</p></div></div>
        <div class="nav-card__btns"><button type="button" class="btn btn--primary btn--lg" data-act="q-intro">${icon('heart', 18)}${esc(t('story.go'))}</button></div>`;
      return;
    }
    if (S.phase === 'arrived') {
      card.innerHTML = `<div class="nav-done">${icon('circle-check', 28)}<div><b>${esc(t('go.arrived'))}</b><small>${name}</small></div></div>
        <div class="nav-card__btns"><a class="btn btn--primary" href="${back}">${esc(t('go.seePlace'))}</a><a class="btn btn--outline" href="#/map">${esc(t('nav.map'))}</a></div>`;
      return;
    }
    let note = '';
    if (S.phase === 'far') {
      note = `<div class="nav-note">${esc(t('go.far', { d: fmtDistance(S.farM) }))}
        <a href="${geoUri(store.place(START_PIER) || dest)}" target="_blank" rel="noopener">${esc(t('go.farLink'))} ${icon('external-link', 14)}</a></div>`;
    } else if (S.phase === 'error') note = `<div class="nav-note nav-note--warn">${esc(S.err)}</div>`;
    else if (S.route && S.fromPier) note = `<p class="nav-hint">${esc(t('go.previewFrom', { p: tl((prevStop || store.place(START_PIER))?.name) || '' }))}</p>`;
    const busy = S.phase === 'locating';
    card.innerHTML = `${questBar()}<div class="nav-card__head"><a class="btn btn--icon btn--ghost" href="${back}" aria-label="${esc(t('c.back'))}">${icon('chevron-left', 22)}</a>
        <div><small class="muted">${esc(t('go.to'))}</small><h1 class="nav-card__title">${name}</h1></div></div>
      <div class="nav-card__row">${modeSeg()}${summary()}</div>
      ${note}
      <button type="button" class="btn btn--primary btn--block btn--lg" data-act="start" ${busy || S.phase === 'far' ? 'disabled' : ''}>
        ${icon(busy ? 'loader' : 'navigation', 20)}${esc(t(busy ? 'go.locating' : 'go.start'))}</button>
      <p class="nav-src">${esc(t('go.source'))}</p>`;
  }

  function drawTop() {
    if (S.phase !== 'go' || !S.route) { top.hidden = true; return; }
    top.hidden = false;
    const { steps, flags } = S.route;
    if (flags[S.k + 1] & 1) { // ช่วงข้ามเรือ: ยังอยู่ที่ท่า = บอกให้ลงเรือ / ออกจากท่าแล้ว = กำลังนั่งเรือ
      const fs = [...steps].reverse().find((s) => s.type === 'ferry' && s.k <= S.k);
      const atPier = fs && S.loc && distance(S.loc, fs.from) < 60;
      top.innerHTML = `<div class="nav-step">${icon('ship', 34)}<div><span>${esc(fs ? (atPier ? stepText(fs) : t('go.onFerry', { to: pierName(fs.to) })) : '')}</span></div></div>`;
      return;
    }
    const next = S.next;
    const dist = Math.max(0, next.at - S.done);
    const after = S.route.steps[S.route.steps.indexOf(next) + 1];
    const label = (s) => (s.type === 'arrive' ? t('go.arriveSoon') : stepText(s));
    const dTxt = esc(fmtDistance(dist < 100 ? Math.max(5, Math.round(dist / 5) * 5) : dist));
    // ทางตรงยาว → บอก "ตรงไป" ก่อน แล้วค่อยบอกจุดเลี้ยวถัดไป
    if (dist > 250) {
      top.innerHTML = `<div class="nav-step">${icon('arrow-up', 34)}<div><b class="nav-step__d">${dTxt}</b><span>${esc(t('go.straight'))}</span></div></div>
        <div class="nav-then">${esc(t('go.then'))} ${icon(ARROW[next.type] || 'arrow-up', 16)} ${esc(label(next))}</div>`;
      return;
    }
    top.innerHTML = `<div class="nav-step">${icon(ARROW[next.type] || 'arrow-up', 34)}
        <div><b class="nav-step__d">${dTxt}</b><span>${esc(label(next))}</span></div></div>
      ${after && dist < 120 && after.at - next.at < 60 ? `<div class="nav-then">${esc(t('go.then'))} ${icon(ARROW[after.type] || 'arrow-up', 16)} ${esc(label(after))}</div>` : ''}`;
  }

  // ── คำนวณเส้นทาง ──
  function compute(from, fromPier) {
    const r = findRoute(from, dest, S.mode);
    S.route = r; S.fromPier = fromPier; S.k = 0; S.said = new Set(); S.offCount = 0;
    return r;
  }

  function preview() {
    const from = prevStop || store.place(START_PIER);
    S.phase = 'preview';
    if (from && from.id !== dest.id && compute(from, true)) { drawRoute(); fitRoute(); }
    else if (map) map.setView([dest.lat, dest.lng], 17);
    drawCard(); drawTop();
  }

  // ห่างจากสถานที่ หรือจากปลายทางเดินที่ใกล้สถานที่ที่สุด ไม่เกิน 5 เมตร (บวกความคลาดเคลื่อนของ GPS)
  function reached(loc) {
    const end = S.route?.line[S.route.line.length - 1];
    const d = Math.min(distance(loc, dest), end ? distance(loc, end) : Infinity);
    return (loc.acc || 0) <= MAX_ACC_M && d <= ARRIVE_M + Math.min(loc.acc || 0, GPS_SLACK_M);
  }

  function begin(loc) {
    const r = compute(loc, false);
    if ((!r && distance(loc, dest) > 2500) || (r && r.startGap > FAR_M)) { // ยังไม่ถึงเกาะ/อยู่ไกลจากทางเดิน
      S.farM = distance(loc, store.place(START_PIER) || dest);
      S.phase = 'far';
      const pier = store.place(START_PIER);
      if (pier && pier.id !== dest.id) compute(pier, true);
      drawRoute(); drawCard(); drawTop(); drawMe(loc);
      return;
    }
    if (!r) { S.phase = 'error'; S.err = t('go.noRoute'); drawCard(); return; }
    S.phase = 'go'; S.follow = true; recenterBtn.hidden = true;
    keepAwake();
    update(loc, true);
    if (S.phase === 'arrived') return;
    say(t('go.voiceStart', { n: tl(dest.name) }) + ' ' + stepText(S.route.steps[1] || S.route.steps[0]));
    if (map) map.setView([loc.lat, loc.lng], Math.max(map.getZoom(), 18));
  }

  function update(loc, first = false) {
    S.loc = loc;
    const pr = progressOn(S.route, loc, Math.max(0, S.k - 3));
    S.k = pr.k; S.done = pr.done;
    // หลุดเส้นทาง → หาเส้นใหม่ (ต้องเกิดติดกัน 2 ครั้ง และห่างจากครั้งก่อน 8 วินาที)
    const lim = Math.max(35, (loc.acc || 0) * 1.2);
    if (!first && !(S.route.flags[S.k + 1] & 1) && pr.off > lim) {
      S.offCount++;
      if (S.offCount >= 2 && Date.now() - S.lastReroute > 8000) {
        S.lastReroute = Date.now();
        if (compute(loc, false)) { say(t('go.rerouted')); return update(loc, true); }
      }
    } else S.offCount = 0;
    // ถึงแล้ว
    if (reached(loc)) {
      arrive(); return;
    }
    S.next = S.route.steps.find((s) => s.k > S.k && s.type !== 'start') || S.route.steps[S.route.steps.length - 1];
    const dist = S.next.at - S.done;
    const idx = S.route.steps.indexOf(S.next);
    // พูดล่วงหน้า (~60 ม. เดิน / ~120 ม. ปั่น) และอีกครั้งตอนถึงจุด
    const far = S.mode === 'bike' ? 120 : 60;
    if (S.next.type !== 'arrive') {
      if (dist <= far && dist > 25 && !S.said.has(idx + 'a')) { S.said.add(idx + 'a'); say(t('go.inM', { d: fmtDistance(Math.round(dist / 10) * 10) }) + ' ' + stepText(S.next)); }
      if (dist <= 20 && !S.said.has(idx + 'b')) { S.said.add(idx + 'a'); S.said.add(idx + 'b'); say(stepText(S.next)); }
    }
    const fromPt = { lat: S.route.line[S.k].lat, lng: S.route.line[S.k].lng };
    drawRoute(S.k, pr.off < 60 ? projectPt(S.route, S.k, S.done) : fromPt);
    drawTop(); drawCard();
  }

  function arrive() {
    S.phase = 'arrived'; chime();
    if (quest) {
      const before = collection();
      if (!quest.done.includes(dest.id)) quest.done.push(dest.id);
      grantPart(quest, dest.id); // ถึงที่หมายแล้วได้ชิ้นส่วนทันที ไม่ต้องทำภารกิจก่อน
      S.newScene = collection().find((id) => !before.includes(id));
      const part = quest.got[dest.id];
      say(`${t('quest.voiceStop', { n: quest.i + 1 })} ${part ? `${t('dress.got')} ${partName(part)}` : ''}`);
      S.story = quest.helped.includes(dest.id) ? 'fixed' : 'puzzle'; S.wrong = null; saveQuest(quest);
      try { navigator.vibrate?.([80, 60, 80]); } catch { /* */ }
    } else { say(t('go.arrived')); lock?.release?.(); }
    drawCard();
    // แถบแจ้งเตือนด้านบน แสดงสักครู่แล้วหายไปเอง
    top.hidden = false;
    top.innerHTML = `<div class="nav-step nav-step--ok">${icon('circle-check', 34)}<div><b>${esc(t('quest.arrived'))}</b><span>${esc(shortName(dest))}</span></div></div>`;
    setTimeout(() => { if (S.phase === 'arrived') top.hidden = true; }, 7000);
  }

  // เสียงแจ้งเตือนเมื่อถึง (iPhone สั่นจากเว็บไม่ได้) ต้องเตรียมจากการกดปุ่มครั้งแรก
  function readyChime() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { /* */ } }
  function chime() {
    readyChime(); if (!audio) return;
    try {
      [659, 784, 1047].forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + i * .16;
        o.frequency.value = f; g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.25, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .4);
        o.connect(g).connect(audio.destination); o.start(at); o.stop(at + .45);
      });
    } catch { /* */ }
  }

  // ช่วยน้องสำเร็จ: ได้ดาวเพิ่มตอนจบเส้นทาง
  function solved() {
    if (!quest.helped.includes(dest.id)) quest.helped.push(dest.id);
    S.story = 'fixed'; S.wrong = null; say(tl(ev.fix));
    try { navigator.vibrate?.([40, 40, 120]); } catch { /* */ }
    drawCard();
  }

  // ไปจุดถัดไปของภารกิจ (หรือจบภารกิจ)
  function questNext({ skipped = false } = {}) {
    const startedAt = quest.startedAt;
    if (skipped) { quest.done = quest.done.filter((x) => x !== dest.id); toast(t('story.skipped')); }
    const r = completeStop(quest, { skipped });
    if (r.finished) {
      S.win = { done: r.done, helped: (r.helped || []).length, total: r.total, startedAt, parts: Object.values(r.got || {}).filter(Boolean) }; S.phase = 'finished'; top.hidden = true; setPose(sceneFor(qRoute));
      lock?.release?.(); say(t('quest.voiceDone'));
      try { navigator.vibrate?.([100, 60, 100, 60, 200]); } catch { /* */ }
      drawCard(); return;
    }
    location.hash = `#/nav/${encodeURIComponent(qStops[r.i].id)}?quest=1`;
  }

  function projectPt(route, k, done) {
    const a = route.line[k], b = route.line[k + 1] || a;
    const seg = route.cum[k + 1] - route.cum[k];
    const f = seg > 0 ? Math.min(1, Math.max(0, (done - route.cum[k]) / seg)) : 0;
    return { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f };
  }

  let lastTick = 0;
  function onTrack() {
    if (!tracker.active) { if (S.phase === 'go' || S.phase === 'far') { S.phase = 'preview'; drawCard(); drawTop(); } return; }
    const loc = tracker.loc; if (!loc) return;
    drawMe(loc);
    if (S.phase === 'far') {
      // เดินทางมาถึงเกาะแล้ว → เริ่มนำทางเอง
      const now = Date.now();
      if (now - lastTick > 5000) { lastTick = now; const r = findRoute(loc, dest, S.mode); if (r && r.startGap <= FAR_M) begin(loc); }
      return;
    }
    if (S.phase !== 'go') return;
    if (S.follow && map) map.panTo([loc.lat, loc.lng], { animate: true, duration: 0.5 });
    update(loc);
  }
  const offTrack = tracker.subscribe(onTrack);

  async function start() {
    readyChime(); enableCompass(); // iPhone ต้องขอจากการกดปุ่ม
    if (S.voice) say(' '); // ปลดล็อกเสียงบน iPhone
    S.phase = 'locating'; drawCard();
    try {
      const wasActive = tracker.active;
      const loc = await startTracking();
      S.weStarted = !wasActive;
      await loadPaths();
      if (S.phase !== 'locating') return;
      begin(loc);
    } catch {
      S.phase = 'error'; S.err = t('go.noLocation'); drawCard();
      if (!S.route) preview();
    }
  }

  // ── ปุ่มต่าง ๆ ──
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act],[data-mode]');
    if (!b) return;
    if (b.dataset.mode) {
      S.mode = b.dataset.mode; lsSet(MODE_KEY, S.mode);
      if (S.route) {
        const from = S.fromPier ? (prevStop || store.place(START_PIER)) : (tracker.loc || S.route.line[0]);
        compute(from, S.fromPier); drawRoute();
      }
      drawCard(); return;
    }
    const act = b.dataset.act;
    if (act === 'start') start();
    else if (act === 'voice') { S.voice = !S.voice; lsSet(VOICE_KEY, S.voice ? '1' : '0'); if (!S.voice) speechSynthesis.cancel(); drawCard(); }
    else if (act === 'recenter') { S.follow = true; recenterBtn.hidden = true; if (tracker.loc && map) map.setView([tracker.loc.lat, tracker.loc.lng], Math.max(map.getZoom(), 17)); }
    else if (act === 'overview') { S.follow = false; recenterBtn.hidden = false; fitRoute(); }
    else if (act === 'q-next') questNext();
    else if (act === 'q-skip') questNext({ skipped: true });
    else if (act === 'q-intro') { quest.intro = true; saveQuest(quest); S.story = null; if (tracker.active) drawCard(); else start(); } // เริ่มนำทางเลย ไม่ต้องกดอีกครั้ง
    else if (act === 'q-pick') {
      if (b.dataset.item === ev.id) solved();
      else { S.wrong = b.dataset.item; try { navigator.vibrate?.(60); } catch { /* */ } drawCard(); }
    }
    else if (act === 'q-tap') {
      S.taps = (S.taps || 0) + 1;
      try { navigator.vibrate?.(25); } catch { /* */ }
      if (S.taps >= TAPS) solved(); else { drawCard(); card.querySelector('[data-act="q-tap"]')?.focus({ preventScroll: true }); }
    }
    else if (act === 'q-wear') { toggleWear(quest.got[dest.id]); drawCard(); card.querySelector('[data-act="q-wear"]')?.focus({ preventScroll: true }); }
    else if (act === 'q-card') saveRewardCard({ route: qRoute, helped: S.win.helped, total: S.win.total }).catch(() => toast(t('story.cardFail')));
    else if (act === 'q-here') arrive();
    else if (act === 'stop') {
      S.phase = 'preview'; lock?.release?.(); try { speechSynthesis.cancel(); } catch { /* */ }
      if (S.weStarted) stopTracking();
      location.hash = back;
    }
  });

  // ── เริ่ม ──
  drawCard(); top.hidden = true;
  loadPaths().then(() => {
    if (tracker.active && tracker.loc) begin(tracker.loc); // เปิดตำแหน่งไว้แล้ว → นำทางทันที
    else preview();
  }).catch(() => { S.phase = 'error'; S.err = t('go.loadFail'); drawCard(); });

  return () => {
    offTrack(); ro.disconnect(); document.removeEventListener('visibilitychange', onVis);
    lock?.release?.(); try { speechSynthesis.cancel(); } catch { /* */ }
    map?.remove();
  };
}

// สไลด์รูปหน้าแรก: รูปที่เที่ยว ของกิน เครื่องปั้น + ข่าว/งานที่ผู้ดูแลใส่รูปไว้
// เปลี่ยนสไลด์ด้วยคลื่นน้ำ (ขอบคลื่นกวาดผ่าน + ภาพกระเพื่อม) · ปัดซ้าย-ขวาได้ · เลื่อนเองทุก ~6 วินาที
import { t, tl } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { PHOTOS } from '../data/photos.js';
import { photoCredit } from './ui.js';
import { events, isEvent, fmtRange } from '../lib/events.js';

const CURATED = [
  { ph: 'mutao', tag: 'see', place: 'p-mutao' },
  { ph: 'dessert', tag: 'food', title: 'hero.s.dessert', href: '#/map?cat=restaurant,cafe' },
  { ph: 'pottery', tag: 'pottery', title: 'hero.s.pottery', href: '#/map?cat=pottery,workshop' },
  { ph: 'market', tag: 'food', title: 'hero.s.market', href: '#/map?cat=restaurant,cafe,shop' },
  { ph: 'poramai', tag: 'temple', place: 'p-poramai' },
  { ph: 'riverside', tag: 'walk', title: 'hero.s.river', href: '#/explore' },
];

function slides() {
  const out = [];
  // 1) ข่าว/งานเทศกาลที่มีรูป และผู้ดูแลเลือกให้ขึ้นหน้าแรก (งานที่จบแล้วไม่แสดง)
  const live = new Set(events().map((e) => e.id));
  for (const n of store.news()) {
    if (!n.photo || n.onHome === false) continue;
    if (isEvent(n) && !live.has(n.id)) continue;
    out.push({ src: n.photo, tag: t(isEvent(n) ? 'hero.tag.event' : 'hero.tag.news'), title: tl(n.title),
      sub: isEvent(n) ? fmtRange(n) : '', href: isEvent(n) ? '#/report#events' : '#/report', credit: n.photoCredit ? esc(n.photoCredit) : '', promo: true });
  }
  // 2) ร้าน/สถานที่ที่ผู้ดูแลใส่รูปเองและติดดาวแนะนำ
  for (const p of store.places()) {
    if (p.published === false || !p.featured || !p.photos?.length) continue;
    out.push({ src: p.photos[0], tag: t('cat.' + p.category), title: tl(p.name), href: `#/place/${p.id}`, credit: p.photoCredit ? esc(p.photoCredit) : '' });
  }
  // 3) รูปจริงจาก Wikimedia Commons
  for (const c of CURATED) {
    const ph = PHOTOS[c.ph]; if (!ph) continue;
    const pl = c.place && store.place(c.place);
    out.push({ src: ph.src, tag: t('hero.tag.' + c.tag), title: pl ? tl(pl.name).replace(/\s*[(（].*$/, '') : t(c.title),
      href: pl ? `#/place/${pl.id}` : c.href, credit: photoCredit(ph) });
  }
  return out.slice(0, 10);
}

export function heroSlider() {
  const list = slides();
  if (!list.length) return '';
  return `<div class="hs" id="hs" aria-roledescription="carousel" aria-label="${esc(t('hero.label'))}">
    <div class="hs__track">
      ${list.map((s, i) => `<a class="hs__slide${i ? '' : ' is-on'}" draggable="false" href="${esc(s.href)}" aria-hidden="${i ? 'true' : 'false'}" ${i ? 'tabindex="-1"' : ''} data-credit="${esc(s.credit)}">
        <img src="${esc(s.src)}" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} draggable="false">
        <span class="hs__cap"><span class="hs__tag${s.promo ? ' hs__tag--promo' : ''}">${esc(s.tag)}</span><b>${esc(s.title)}</b>${s.sub ? `<small>${esc(s.sub)}</small>` : ''}</span>
      </a>`).join('')}
    </div>
    <span class="hs__credit">${list[0].credit}</span>
    ${list.length > 1 ? `<div class="hs__dots" role="tablist">${list.map((_, i) => `<button type="button" role="tab" aria-selected="${!i}" aria-label="${esc(t('hero.goto', { n: i + 1 }))}" data-go="${i}"></button>`).join('')}</div>
    <button type="button" class="hs__pause" aria-label="${esc(t('hero.pause'))}">${icon('pause', 16)}</button>` : ''}
    <div class="hs__wave" aria-hidden="true">${wave(1200, 300, 9, 20, 'wv1')}${wave(1600, 400, 7, 25, 'wv2')}</div>
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="hs-water" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.008 0.03" numOctaves="2" seed="3" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
  </div>`;
}

// คลื่นไซน์ที่วนต่อกันพอดี: ความกว้างครึ่งหนึ่งเป็นจำนวนเต็มรอบ เลื่อนไป 50% แล้วภาพเหมือนเดิมเป๊ะ
function wave(w, period, amp, mid, cls) {
  let d = `M0 ${mid}`;
  for (let x = 8; x <= w; x += 8) d += ` L${x} ${(mid - amp * Math.sin((x / period) * Math.PI * 2)).toFixed(2)}`;
  return `<svg class="${cls}" viewBox="0 0 ${w} 40" preserveAspectRatio="none"><path d="${d} V40 H0Z"/></svg>`;
}

const ease = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

export function mountHeroSlider(root) {
  const el = root.querySelector('#hs'); if (!el) return;
  const items = [...el.querySelectorAll('.hs__slide')];
  const dots = [...el.querySelectorAll('[data-go]')];
  const credit = el.querySelector('.hs__credit');
  const disp = el.querySelector('feDisplacementMap'), turb = el.querySelector('feTurbulence');
  if (items.length < 2) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = 0, busy = false, timer = null;

  const finish = (from, to) => {
    items[from].classList.remove('is-on'); items[from].setAttribute('aria-hidden', 'true'); items[from].tabIndex = -1;
    const n = items[to]; n.classList.remove('is-in'); n.style.clipPath = ''; const im = n.querySelector('img'); im.style.transform = ''; im.style.filter = '';
    n.classList.add('is-on'); n.setAttribute('aria-hidden', 'false'); n.removeAttribute('tabindex');
    if (disp) disp.setAttribute('scale', '0');
    cur = to; busy = false;
  };

  function go(to, dir = 1) {
    if (busy || to === cur) return;
    busy = true;
    const from = cur, n = items[to];
    dots.forEach((d, i) => d.setAttribute('aria-selected', String(i === to)));
    credit.innerHTML = n.dataset.credit || '';
    n.classList.add('is-in');
    if (still) { n.style.opacity = '0'; requestAnimationFrame(() => { n.style.transition = 'opacity .5s'; n.style.opacity = '1'; setTimeout(() => { n.style.transition = n.style.opacity = ''; finish(from, to); }, 520); }); return; }
    const W = el.clientWidth, H = el.clientHeight, A = Math.max(18, W * 0.05), D = 1250, t0 = performance.now();
    const img = n.querySelector('img');
    img.style.filter = 'url(#hs-water)';
    const step = (now) => {
      const raw = Math.min(1, (now - t0) / D), p = ease(raw), ph = now / 260;
      // ขอบคลื่น: เส้นโค้งไซน์ที่ไหลจากด้านหนึ่งไปอีกด้าน
      const pts = [];
      const front = -A + p * (W + 2 * A);
      for (let i = 0; i <= 24; i++) {
        const y = (H * i) / 24;
        const wob = A * Math.sin(y / H * Math.PI * 2.2 + ph) * (1 - p * 0.6) + A * 0.4 * Math.sin(y / H * Math.PI * 5 - ph * 1.6);
        const x = dir > 0 ? front + wob : W - front - wob;
        pts.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`);
      }
      n.style.clipPath = dir > 0 ? `polygon(0 0, ${pts.join(',')}, 0 ${H}px)` : `polygon(${W}px 0, ${pts.join(',')}, ${W}px ${H}px)`;
      // ภาพกระเพื่อมมากตอนกลางทาง แล้วนิ่งลง
      if (disp) { disp.setAttribute('scale', (34 * Math.sin(Math.PI * raw)).toFixed(1)); turb.setAttribute('baseFrequency', `${(0.008 + 0.004 * Math.sin(ph / 2)).toFixed(4)} ${(0.03 + 0.01 * Math.cos(ph / 3)).toFixed(4)}`); }
      img.style.transform = `scale(${1.08 - 0.08 * p})`;
      if (raw < 1) requestAnimationFrame(step); else finish(from, to);
    };
    requestAnimationFrame(step);
  }

  const next = (d = 1) => go((cur + d + items.length) % items.length, d);
  const still0 = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = still0, held = false;      // paused = ผู้ใช้กดหยุดเอง, held = กำลังชี้เมาส์หรือโฟกัสอยู่
  const play = () => { stop(); if (paused || held || items.length < 2) return; timer = setInterval(() => { if (!el.isConnected) return stop(); if (!document.hidden) next(1); }, 6000); };
  const stop = () => { clearInterval(timer); timer = null; };

  dots.forEach((d) => d.addEventListener('click', () => { const i = +d.dataset.go; go(i, i > cur ? 1 : -1); play(); }));

  const btn = el.querySelector('.hs__pause');
  const paint = () => { if (!btn) return; btn.innerHTML = icon(paused ? 'play' : 'pause', 16); btn.setAttribute('aria-label', t(paused ? 'hero.play' : 'hero.pause')); };
  btn?.addEventListener('click', () => { paused = !paused; paint(); if (paused) stop(); else { held = false; play(); } });
  paint();
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { held = true; stop(); } });
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { held = false; play(); } });
  el.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { held = true; stop(); } });
  el.addEventListener('focusout', (e) => { if (!el.contains(e.relatedTarget)) { held = false; play(); } });

  // ปัดด้วยนิ้ว
  let x0 = null, y0 = 0, moved = false;
  el.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; moved = false; });
  el.addEventListener('pointerup', (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { moved = true; next(dx < 0 ? 1 : -1); play(); }
  });
  el.addEventListener('pointercancel', () => { x0 = null; });
  el.addEventListener('dragstart', (e) => e.preventDefault());
  el.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
  el.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { next(1); play(); } if (e.key === 'ArrowLeft') { next(-1); play(); } });
  play();
}

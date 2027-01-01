// ฉากแม่น้ำเจ้าพระยาแบบกระดาษพับ: เกาะเกร็ดอยู่ด้านหลัง น้ำไหลตลอด น้องโอ่งอ่างนั่งเรือกระดาษ
import { t } from '../i18n/index.js';
import { esc } from '../lib/dom.js';
import { ongSvg } from './ong.js';
import { closet } from '../lib/story.js';

// คลื่นที่วนต่อกันพอดี: ครึ่งความกว้างเป็นจำนวนเต็มรอบ เลื่อน 50% แล้วภาพเหมือนเดิม
export function wave(w, period, amp, mid, cls) {
  let d = `M0 ${mid}`;
  for (let x = 8; x <= w; x += 8) d += ` L${x} ${(mid - amp * Math.sin((x / period) * Math.PI * 2)).toFixed(2)}`;
  return `<svg class="${cls}" viewBox="0 0 ${w} 40" preserveAspectRatio="none" aria-hidden="true"><path d="${d} V160 H0Z"/></svg>`;
}

// เจดีย์มุเตา (เอียงจริง) หลังคาวัดมอญ และบ้านริมน้ำ ตัดเหลี่ยมแบบกระดาษ
const ISLAND = `<svg class="river__isle" viewBox="0 0 640 210" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <g fill="#E3CDB9"><path d="M0 200 80 172 150 186 250 160 360 182 470 156 560 180 640 200Z"/></g>
  <g transform="rotate(-4 168 180)">
    <path d="M112 186h112l-14-20h-84z" fill="#F7EBDF"/><path d="M168 166h42l14 20h-56z" fill="#DDBFA7"/>
    <path d="M128 166h80l-12-18h-56z" fill="#FFF9F3"/><path d="M168 148h28l12 18h-40z" fill="#E6CDB8"/>
    <path d="M141 148c2-26 14-38 20-60h7v60z" fill="#FFF9F3"/><path d="M168 88h7c6 22 18 34 20 60h-27z" fill="#DDBFA7"/>
    <path d="M145 124h46l3 8h-52z" fill="#BC5735"/><path d="M168 124h23l3 8h-26z" fill="#9A4527"/>
    <path d="M161 88 168 30V88z" fill="#FFF9F3"/><path d="M168 30l7 58h-7z" fill="#E6CDB8"/><path d="M165 42 168 22l3 20z" fill="#D9A441"/>
  </g>
  <g transform="translate(-76)"><path d="M416 190v-34h96v34z" fill="#FFF9F3"/><path d="M464 156h48v34h-48z" fill="#EEDCCB"/>
    <path d="M400 160 464 108v52z" fill="#C9683F"/><path d="M464 108l64 52h-64z" fill="#9A4527"/>
    <path d="M420 130 464 92v38z" fill="#D9784C"/><path d="M464 92l44 38h-44z" fill="#A94D2C"/><path d="M461 94l3-16 3 16z" fill="#D9A441"/>
    <path d="M456 190v-22h16v22z" fill="#9A4527"/></g>
  <g transform="translate(200)"><path d="M292 190v-24h50v24z" fill="#F7EBDF"/><path d="M284 168 317 146v22z" fill="#8FA982"/><path d="M317 146l33 22h-33z" fill="#6E8C66"/></g>
  <g fill="#8FA982"><path d="M244 190l18-52v52zM454 192l16-44v44zM548 190l20-58v58zM60 190l18-46v46z"/></g>
  <g fill="#6E8C66"><path d="M262 138l18 52h-18zM470 148l16 44h-16zM568 132l20 58h-20zM78 144l18 46H78z"/></g>
</svg>`;

const BOAT = `<svg class="boat__hull" viewBox="0 0 200 74" aria-hidden="true">
  <path d="M2 8 56 24h88l54-16-32 62H34z" fill="#FFFDFB"/><path d="M2 8 56 24 34 70z" fill="#EBD9CA"/>
  <path d="M198 8 144 24l22 46z" fill="#DCC3AF"/><path d="M56 24h88L100 70z" fill="#F7ECE2"/>
</svg>`;

/** เรือกระดาษที่มีน้องนั่งอยู่ */
export const boat = ({ size = 128, href = '', need = null } = {}) => {
  const have = closet();
  const inner = `<span class="boat__sway">${ongSvg({ size, need, wear: have, cls: 'ong--idle', live: true })}${BOAT}</span>`;
  return href ? `<a class="boat" href="${href}" aria-label="${esc(t('mascot.name'))}">${inner}</a>` : `<button type="button" class="boat" data-act="poke" aria-label="${esc(t('mascot.name'))}">${inner}</button>`;
};

// นกกระดาษบินผ่าน และปลากระโดดขึ้นจากน้ำ
const BIRD = `<svg viewBox="0 0 48 30" aria-hidden="true"><path class="bird__wing" d="M22 17 6 3 30 14z" fill="#fff"/><path class="bird__wing" d="M22 17 34 1 32 15z" fill="#EAD5C5"/><path d="M4 20 22 13 38 15 46 18 36 20 20 23z" fill="#FFFDFB"/><path d="M4 20 20 23 36 20 22 18z" fill="#D9BBA5"/><path d="M41 16.2 48 18 42 19z" fill="#D9A441"/></svg>`;
const FISH = `<svg viewBox="0 0 54 28" aria-hidden="true"><path d="M14 14 30 3 48 13 30 14z" fill="#E88A55"/><path d="M14 14 30 25 48 13 30 14z" fill="#BC5735"/><path d="M14 14 1 4 6 14 1 24z" fill="#D9784C"/><path d="M26 5 32 0 35 6z" fill="#9A4527"/><circle cx="41" cy="11.5" r="1.7" fill="#3A1E12"/></svg>`;
const LIFE = ['a', 'b', 'c'].map((k) => `<i class="bird bird--${k}">${BIRD}</i>`).join('') + ['a', 'b'].map((k) => `<i class="fish fish--${k}">${FISH}</i>`).join('');

/** pic = สไลด์รูป: ใช้แทนฉากเกาะกระดาษ น้ำกับเรือของน้องลอยอยู่หน้ารูป */
export function river({ say, href = '', size, top = '', pic = '' }) {
  return `<section class="river${pic ? ' river--pic' : ''}">
    <div class="river__sky">${top}</div>
    ${pic}
    <div class="river__water">
      ${pic ? '' : `<i class="cloud cloud--a"></i><i class="cloud cloud--b"></i>${ISLAND}${LIFE}`}
      ${wave(1200, 300, 9, 16, 'rv rv1')}${wave(1600, 400, 8, 16, 'rv rv2')}
      <div class="river__ong">${boat({ href, size })}<p class="say">${esc(say)}</p></div>
      ${wave(1200, 300, 8, 16, 'rv rv3')}${wave(1600, 400, 7, 18, 'rv rv4')}
    </div></section>`;
}

const REST = 5200;     // เวลาอ่านประโยคก่อนเกิดเหตุการณ์ถัดไป
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * ให้น้องพูดและมีปฏิกิริยา: พูด → ปลากระโดด (ตกใจ อ้าปาก) → พูด → นกบินผ่าน (มองตาม) → …
 * lines = ประโยคปกติ, onFish / onBird = ประโยคตอนเห็นปลาและนก (เป็นคีย์ภาษา) คืนค่าเป็นฟังก์ชันหยุด
 */
export function liveRiver(root, { lines, onFish, onBird }) {
  const scene = root.querySelector('.river'), ong = scene.querySelector('.ong'), bubble = scene.querySelector('.say'), water = scene.querySelector('.river__water');
  const fish = [...scene.querySelectorAll('.fish')], flock = [...scene.querySelectorAll('.bird--a, .bird--b')];
  let li = 0, fi = 0, bi = 0, beat = 0, timers = [], raf = 0, seen = true, stopped = false;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const mood = (m) => { ong.dataset.mood = m; };
  const play = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };
  const say = (key) => { bubble.textContent = t(key); play(bubble, 'is-new'); };
  const nextLine = () => { li = (li + 1) % lines.length; say(lines[li]); };
  const reset = () => {
    timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf);
    ong.classList.remove('ong--gasp', 'ong--jump', 'ong--lean'); mood('normal');
    [...fish, ...flock].forEach((e) => e.classList.remove('is-on'));
  };

  function fishBeat() {
    const box = water.getBoundingClientRect(), b = scene.querySelector('.boat').getBoundingClientRect();
    fish.forEach((f, i) => { f.style.left = `${Math.max(0, Math.min(b.right - box.left - 18 + i * 52, box.width - 104 + i * 6))}px`; });
    play(fish[0], 'is-on');
    later(() => { mood('wow'); play(ong, 'ong--gasp'); say(onFish[fi++ % onFish.length]); }, 330);
    later(() => play(fish[1], 'is-on'), 900);
    later(() => { ong.classList.remove('ong--gasp'); mood('yay'); play(ong, 'ong--jump'); }, 2500);
    later(() => { mood('normal'); ong.classList.remove('ong--jump'); }, 4300);
    return 4300;
  }
  function birdBeat() {
    flock.forEach((f) => play(f, 'is-on'));
    later(() => { mood('look'); ong.classList.add('ong--lean'); say(onBird[bi++ % onBird.length]); }, 700);
    const follow = () => {
      const a = ong.getBoundingClientRect(), f = flock[0].getBoundingClientRect();
      const dx = f.left + f.width / 2 - (a.left + a.width / 2), dy = f.top - (a.top + a.height / 2), d = Math.hypot(dx, dy) || 1;
      ong.style.setProperty('--gx', (dx / d).toFixed(2)); ong.style.setProperty('--gy', (dy / d).toFixed(2));
      raf = requestAnimationFrame(follow);
    };
    follow();
    later(() => { cancelAnimationFrame(raf); ong.classList.remove('ong--lean'); mood('normal'); }, 6600);
    return 6600;
  }
  function step() {
    if (stopped) return;
    if (document.hidden || !seen) { later(step, 1000); return; }
    const k = still() ? 0 : beat % 4; beat++;
    if (k === 0 || k === 2) { if (beat > 1) nextLine(); later(step, beat === 1 ? 2600 : REST); }
    else later(step, (k === 1 ? fishBeat() : birdBeat()) + 250);
  }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((e) => { seen = e[0].isIntersecting; }) : null;
  io?.observe(scene);
  const poke = () => {
    reset(); bubble.setAttribute('aria-live', 'polite'); nextLine();
    if (!still()) { mood('yay'); play(ong, 'ong--jump'); later(() => { mood('normal'); ong.classList.remove('ong--jump'); }, 1800); }
    beat = beat % 4 < 2 ? 1 : 3; later(step, REST);
  };
  scene.querySelector('.boat').addEventListener('click', poke);
  step();
  return () => { stopped = true; reset(); io?.disconnect(); };
}

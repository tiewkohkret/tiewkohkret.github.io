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
  const inner = `<span class="boat__sway">${ongSvg({ size, need, wear: have, cls: 'ong--idle' })}${BOAT}</span>`;
  return href ? `<a class="boat" href="${href}" aria-label="${esc(t('mascot.name'))}">${inner}</a>` : `<button type="button" class="boat" data-act="poke" aria-label="${esc(t('mascot.name'))}">${inner}</button>`;
};

/** pic = สไลด์รูป: ใช้แทนฉากเกาะกระดาษ น้ำกับเรือของน้องลอยอยู่หน้ารูป */
export function river({ say, href = '', size, top = '', pic = '' }) {
  return `<section class="river${pic ? ' river--pic' : ''}">
    <div class="river__sky">${top}</div>
    ${pic}
    <div class="river__water">
      ${pic ? '' : `<i class="cloud cloud--a"></i><i class="cloud cloud--b"></i>${ISLAND}`}
      ${wave(1200, 300, 9, 16, 'rv rv1')}${wave(1600, 400, 8, 16, 'rv rv2')}
      <div class="river__ong">${boat({ href, size })}<p class="say" aria-live="polite">${esc(say)}</p></div>
      ${wave(1200, 300, 8, 16, 'rv rv3')}${wave(1600, 400, 7, 18, 'rv rv4')}
    </div></section>`;
}

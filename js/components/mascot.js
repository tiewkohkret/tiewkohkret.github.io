// มาสคอต "น้องโอ่ง" — โอ่งดินเผาของเกาะเกร็ด (วาดด้วย SVG ไม่ต้องโหลดรูป)
import { t } from '../i18n/index.js';
import { esc } from '../lib/dom.js';

export function mascotSvg(size = 72, mood = 'smile') {
  const mouth = mood === 'wow'
    ? '<ellipse cx="50" cy="66" rx="4" ry="5" fill="#5A2A12"/>'
    : '<path d="M43 64 q7 7 14 0" stroke="#5A2A12" stroke-width="3" fill="none" stroke-linecap="round"/>';
  return `<svg class="mascot" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${esc(t('mascot.name'))}">
    <ellipse cx="50" cy="94" rx="26" ry="4" fill="#000" opacity=".08"/>
    <path d="M32 18 h36 v6 c0 3 -3 4 -3 7 c14 6 22 20 22 34 c0 17 -15 27 -37 27 s-37 -10 -37 -27 c0 -14 8 -28 22 -34 c0 -3 -3 -4 -3 -7z" fill="#B5532A"/>
    <rect x="30" y="14" width="40" height="8" rx="4" fill="#8E3E1E"/>
    <path d="M18 58 q32 10 64 0" stroke="#E7B48F" stroke-width="3" fill="none" opacity=".8"/>
    <path d="M22 72 q28 8 56 0" stroke="#8E3E1E" stroke-width="2" fill="none" opacity=".6"/>
    <circle cx="39" cy="52" r="4" fill="#2B1A10"/><circle cx="61" cy="52" r="4" fill="#2B1A10"/>
    <circle cx="40.5" cy="50.5" r="1.3" fill="#fff"/><circle cx="62.5" cy="50.5" r="1.3" fill="#fff"/>
    <ellipse cx="32" cy="61" rx="5" ry="3" fill="#E98A6A" opacity=".7"/><ellipse cx="68" cy="61" rx="5" ry="3" fill="#E98A6A" opacity=".7"/>
    ${mouth}
    <path d="M70 30 q8 -10 16 -6 q-4 8 -16 6z" fill="#3F7D20"/>
  </svg>`;
}

export function mascotBubble(key, { size = 64, mood } = {}) {
  return `<div class="mascot-bubble">${mascotSvg(size, mood)}<p class="bubble">${esc(t(key))}</p></div>`;
}

export const ECO_KEYS = ['mascot.m1', 'mascot.m2', 'mascot.m3', 'mascot.m4'];
export const randomEcoKey = () => ECO_KEYS[Math.floor(Math.random() * ECO_KEYS.length)];

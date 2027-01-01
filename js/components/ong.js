// น้องโอ่งอ่างแบบมีท่าทาง ใช้ในเกมภารกิจ (วาดด้วย SVG)
// need: ปัญหาที่น้องกำลังเจอ (crack hungry scared hot lost lonely tired) หรือ null = สบายดี
// wear: ชิ้นส่วนที่ใส่อยู่ (รหัสจาก lib/parts.js)
import { t } from '../i18n/index.js';
import { esc } from '../lib/dom.js';
import { PARTS } from '../lib/parts.js';

const INK = '#4A2412';

function face(need, yay) {
  if (yay) return `<path d="M33 52 q5 -6 10 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M57 52 q5 -6 10 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M40 62 q10 12 20 0 z" fill="${INK}"/><path d="M45 66 q5 3 10 0" fill="#E86F5C"/>`;
  const eyes = (l = '', r = '') => `<circle cx="38" cy="52" r="4.2" fill="${INK}"/><circle cx="62" cy="52" r="4.2" fill="${INK}"/>
    <circle cx="39.5" cy="50.5" r="1.4" fill="#fff"/><circle cx="63.5" cy="50.5" r="1.4" fill="#fff"/>${l}${r}`;
  switch (need) {
    case 'crack': return `<path d="M33 49 l7 4 l-7 4" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M67 49 l-7 4 l7 4" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M42 68 q8 -6 16 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    case 'hungry': return `${eyes()}<ellipse cx="50" cy="66" rx="6" ry="5" fill="${INK}"/>
      <path d="M55 69 q2 6 0 9 q-3 -3 0 -9z" fill="#9ED8F5"/>`;
    case 'scared': return `<circle cx="38" cy="52" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="38" cy="52" r="2" fill="${INK}"/>
      <circle cx="62" cy="52" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="62" cy="52" r="2" fill="${INK}"/>
      <path d="M41 67 l4 -3 l5 3 l5 -3 l4 3" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'hot': return `${eyes()}<path d="M43 66 q7 -4 14 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M76 38 q4 6 0 9 q-4 -3 0 -9z" fill="#9ED8F5"/><path d="M22 44 q3 5 0 7 q-3 -2 0 -7z" fill="#9ED8F5"/>`;
    case 'lost': return `<path d="M34 52 a4 4 0 1 1 8 0 a2.5 2.5 0 1 1 -5 0" stroke="${INK}" stroke-width="2.4" fill="none"/>
      <path d="M58 52 a4 4 0 1 1 8 0 a2.5 2.5 0 1 1 -5 0" stroke="${INK}" stroke-width="2.4" fill="none"/>
      <path d="M44 66 h12" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <text x="80" y="22" font-size="20" font-weight="700" fill="${INK}" font-family="system-ui,sans-serif">?</text>`;
    case 'lonely': return `${eyes()}<path d="M42 68 q8 -6 16 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M36 58 q2 5 0 8 q-3 -3 0 -8z" fill="#9ED8F5"/>
      <path d="M32 44 l9 2" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M68 44 l-9 2" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
    case 'tired': return `<path d="M33 53 h10" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M57 53 h10" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="50" cy="66" rx="4" ry="3" fill="${INK}"/>
      <text x="76" y="26" font-size="13" font-weight="700" fill="${INK}" font-family="system-ui,sans-serif">z</text><text x="84" y="16" font-size="10" font-weight="700" fill="${INK}" font-family="system-ui,sans-serif">z</text>`;
    default: return `${eyes()}<path d="M42 63 q8 8 16 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }
}

// หน้าแบบมีปฏิกิริยา: วาดไว้ทุกอารมณ์ แล้วเลือกแสดงด้วย data-mood (normal look wow yay)
const WOW = `<circle cx="37" cy="49" r="8" fill="#fff" stroke="${INK}" stroke-width="2"/><circle class="ong__pupil" cx="40" cy="50.5" r="3.2" fill="${INK}"/>
  <circle cx="63" cy="49" r="8" fill="#fff" stroke="${INK}" stroke-width="2"/><circle class="ong__pupil" cx="66" cy="50.5" r="3.2" fill="${INK}"/>
  <path d="M30 38 q6 -5 12 -2 M58 36 q6 -3 12 2" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <g class="ong__gasp"><ellipse cx="50" cy="70" rx="7.5" ry="9" fill="${INK}"/><path d="M44 74 q6 -5 12 0 q-2 5 -6 5 t-6 -5z" fill="#E86F5C"/></g>`;
const LOOK = `<g class="ong__eyes"><circle cx="38" cy="51" r="6" fill="#fff" stroke="${INK}" stroke-width="1.8"/><circle cx="62" cy="51" r="6" fill="#fff" stroke="${INK}" stroke-width="1.8"/>
  <g class="ong__gaze"><circle cx="38" cy="51" r="3.4" fill="${INK}"/><circle cx="62" cy="51" r="3.4" fill="${INK}"/><circle cx="39" cy="49.8" r="1.1" fill="#fff"/><circle cx="63" cy="49.8" r="1.1" fill="#fff"/></g></g>
  <path d="M44 63 q6 9 12 0 z" fill="${INK}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`;
const liveFace = (on) => `<g class="ong__head"><g class="mood mood--normal"><g class="ong__eyes">${face(null, false).replace('<path', '</g><path')}</g>
  <g class="mood mood--look">${LOOK}</g><g class="mood mood--wow">${WOW}</g><g class="mood mood--yay">${face(null, true)}</g>${on}</g>`;

// หน้าในฉากอนิเมชัน: ใช้ตาและปากแบบเดียวกับน้องบนเรือ ภาพนิ่งเห็นเป็นหน้ายิ้มปกติ
const actFace = (need) => need === 'tired'
  ? `<g class="ac-peek" opacity="0"><circle cx="62" cy="52" r="4.6" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="63" cy="51.4" r="2.5" fill="${INK}"/></g>
    <path class="ac-lid" d="M33 52 q5 4 10 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><path class="ac-lid ac-lid--r" d="M57 52 q5 4 10 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse class="ac-snore" cx="50" cy="66" rx="4.5" ry="3.6" fill="${INK}"/>`
  : `<g class="ac-open"><g class="ac-gaze"><g class="ac-blink"><circle cx="38" cy="52" r="4.2" fill="${INK}"/><circle cx="62" cy="52" r="4.2" fill="${INK}"/><circle cx="39.5" cy="50.5" r="1.4" fill="#fff"/><circle cx="63.5" cy="50.5" r="1.4" fill="#fff"/></g></g>
      <path class="ac-curve" d="M42 63 q8 8 16 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path class="ac-talk" opacity="0" d="M43 63 q7 10 14 0 z" fill="${INK}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/></g>
    <g class="ac-smile" opacity="0"><path d="M33 52 q5 -6 10 0 M57 52 q5 -6 10 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g class="ac-mouth"><path d="M40 62 q10 12 20 0 z" fill="${INK}"/><path d="M45 66 q5 3 10 0" fill="#E86F5C"/></g></g>`;

export function ongSvg({ size = 96, need = null, yay = false, wear = [], cls = '', live = false, roomy = false, at = null, act = false } = {}) {
  const hurtFoot = need === 'crack';
  const part = (slot) => wear.filter((id) => PARTS[id]?.slot === slot).map((id) => PARTS[id].svg).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="ong ${cls}" ${at ? `x="${at[0]}" y="${at[1]}" overflow="visible" ` : ''}width="${size}" height="${Math.round(size * (roomy ? .94 : 1.1))}" viewBox="${roomy ? '-26 -20 140 131.6' : '0 0 100 110'}" ${live ? 'data-mood="normal" ' : ''}role="img" aria-label="${esc(t('mascot.name'))}">
    <ellipse cx="50" cy="104" rx="28" ry="4" fill="#000" opacity=".1"/>
    <g class="ong__feet">
      <ellipse cx="37" cy="98" rx="8" ry="5" fill="#8E3E1E"/>
      <ellipse cx="63" cy="98" rx="8" ry="5" fill="#8E3E1E"/>
      ${hurtFoot ? `<path d="M58 95 l3 3 l-2 2 l4 3" stroke="#FFE7D6" stroke-width="1.6" fill="none" stroke-linecap="round"/>` : ''}
    </g>
    <g class="ong__body">
      ${part('side')}
      <path d="M32 18 h36 v6 c0 3 -3 4 -3 7 c14 6 22 20 22 34 c0 17 -15 27 -37 27 s-37 -10 -37 -27 c0 -14 8 -28 22 -34 c0 -3 -3 -4 -3 -7z" fill="#B5532A"/>
      <rect x="30" y="14" width="40" height="8" rx="4" fill="#8E3E1E"/>
      ${hurtFoot ? '<path d="M70 26 l-4 6 l3 3 l-3 5" stroke="#FFE7D6" stroke-width="1.6" fill="none" stroke-linecap="round"/>' : ''}
      <path d="M18 70 q32 10 64 0" stroke="#E7B48F" stroke-width="3" fill="none" opacity=".7"/>
      ${part('body')}
      <ellipse cx="30" cy="60" rx="5" ry="3" fill="#E98A6A" opacity="${need === 'hot' ? 1 : .7}"/><ellipse cx="70" cy="60" rx="5" ry="3" fill="#E98A6A" opacity="${need === 'hot' ? 1 : .7}"/>
      ${live ? liveFace(part('face')) : (act ? actFace(need) : face(need, yay)) + part('face')}
      ${part('neck')}
      ${part('head') || '<path class="ong__leaf" d="M70 30 q8 -10 16 -6 q-4 8 -16 6z" fill="#3F7D20"/>'}
      ${part('pin')}
    </g>
  </svg>`;
}

// น้องโอ่งอ่างแบบมีท่าทาง ใช้ในเกมภารกิจ (วาดด้วย SVG)
// need: ปัญหาที่น้องกำลังเจอ (crack hungry scared hot lost lonely tired) หรือ null = สบายดี
// wear: รายการชุดที่ใส่อยู่ (scarf pattern garland helmet hat star)
import { t } from '../i18n/index.js';
import { esc } from '../lib/dom.js';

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
const liveFace = () => `<g class="ong__head"><g class="mood mood--normal"><g class="ong__eyes">${face(null, false).replace('<path', '</g><path')}</g>
  <g class="mood mood--look">${LOOK}</g><g class="mood mood--wow">${WOW}</g><g class="mood mood--yay">${face(null, true)}</g></g>`;

const COSTUME_SVG = {
  pattern: `<g fill="none" stroke="#F3C9A6" stroke-width="1.8" opacity=".95">
      <circle cx="30" cy="78" r="3.5"/><circle cx="50" cy="82" r="3.5"/><circle cx="70" cy="78" r="3.5"/>
      <path d="M30 71 v-3 M30 85 v3 M23 78 h-3 M37 78 h3 M50 75 v-3 M50 89 v3 M43 82 h-3 M57 82 h3 M70 71 v-3 M70 85 v3 M63 78 h-3 M77 78 h3"/></g>`,
  scarf: `<g transform="translate(0 -12)"><path d="M24 40 q26 10 52 0 l-2 8 q-24 9 -48 0z" fill="#3E7EB6"/><path d="M60 46 l6 18 l-8 -2 l-4 -14z" fill="#2F6595"/>
      <path d="M28 42 l2 6 M38 45 l1 6 M48 46 v6 M58 45 l-1 6 M68 42 l-2 6" stroke="#9CC6EA" stroke-width="1.5"/></g>`,
  garland: `<g transform="translate(0 -9)">${[24, 32, 40, 48, 56, 64, 72].map((x, i) => `<circle cx="${x}" cy="${42 + Math.sin(i / 6 * Math.PI) * 6}" r="4.2" fill="${i % 2 ? '#F6D365' : '#FFFFFF'}" stroke="#E7A93B" stroke-width="1"/>`).join('')}</g>`,
  helmet: `<path d="M26 22 q24 -22 48 0 v4 h-48z" fill="#E4572E"/><path d="M38 8 l4 14 M50 4 v18 M62 8 l-4 14" stroke="#B8401F" stroke-width="2.5"/>
      <rect x="24" y="24" width="52" height="5" rx="2.5" fill="#2B2B2B"/>`,
  hat: `<ellipse cx="50" cy="20" rx="34" ry="7" fill="#E8C27A"/><path d="M34 19 q16 -22 32 0z" fill="#E1B464"/>
      <path d="M34 18 q16 4 32 0" stroke="#C0392B" stroke-width="3" fill="none"/>
      <path d="M24 21 q26 6 52 0" stroke="#C99A48" stroke-width="1" fill="none"/>`,
  star: `<path d="M74 60 l2.6 5.4 l5.9 .8 l-4.3 4.1 l1 5.8 l-5.2 -2.8 l-5.2 2.8 l1 -5.8 l-4.3 -4.1 l5.9 -.8z" fill="#F7C531" stroke="#C99212" stroke-width="1"/>`,
};

export function ongSvg({ size = 96, need = null, yay = false, wear = [], cls = '', live = false } = {}) {
  const hurtFoot = need === 'crack';
  const w = new Set(wear);
  return `<svg xmlns="http://www.w3.org/2000/svg" class="ong ${cls}" width="${size}" height="${size * 1.1}" viewBox="0 0 100 110" ${live ? 'data-mood="normal" ' : ''}role="img" aria-label="${esc(t('mascot.name'))}">
    <ellipse cx="50" cy="104" rx="28" ry="4" fill="#000" opacity=".1"/>
    <g class="ong__feet">
      <ellipse cx="37" cy="98" rx="8" ry="5" fill="#8E3E1E"/>
      <ellipse cx="63" cy="98" rx="8" ry="5" fill="#8E3E1E"/>
      ${hurtFoot ? `<path d="M58 95 l3 3 l-2 2 l4 3" stroke="#FFE7D6" stroke-width="1.6" fill="none" stroke-linecap="round"/>` : ''}
    </g>
    <g class="ong__body">
      <path d="M32 18 h36 v6 c0 3 -3 4 -3 7 c14 6 22 20 22 34 c0 17 -15 27 -37 27 s-37 -10 -37 -27 c0 -14 8 -28 22 -34 c0 -3 -3 -4 -3 -7z" fill="#B5532A"/>
      <rect x="30" y="14" width="40" height="8" rx="4" fill="#8E3E1E"/>
      ${hurtFoot ? '<path d="M70 26 l-4 6 l3 3 l-3 5" stroke="#FFE7D6" stroke-width="1.6" fill="none" stroke-linecap="round"/>' : ''}
      <path d="M18 70 q32 10 64 0" stroke="#E7B48F" stroke-width="3" fill="none" opacity=".7"/>
      ${w.has('pattern') ? COSTUME_SVG.pattern : ''}
      <ellipse cx="30" cy="60" rx="5" ry="3" fill="#E98A6A" opacity="${need === 'hot' ? 1 : .7}"/><ellipse cx="70" cy="60" rx="5" ry="3" fill="#E98A6A" opacity="${need === 'hot' ? 1 : .7}"/>
      ${live ? liveFace() : face(need, yay)}
      ${w.has('scarf') ? COSTUME_SVG.scarf : ''}${w.has('garland') ? COSTUME_SVG.garland : ''}
      ${w.has('helmet') ? COSTUME_SVG.helmet : w.has('hat') ? COSTUME_SVG.hat : '<path class="ong__leaf" d="M70 30 q8 -10 16 -6 q-4 8 -16 6z" fill="#3F7D20"/>'}
      ${w.has('star') ? COSTUME_SVG.star : ''}
    </g>
  </svg>`;
}

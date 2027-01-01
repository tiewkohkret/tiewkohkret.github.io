// คอลเลกชันอนิเมชันของน้องโอ่งอ่าง: เดินจบหนึ่งเส้นทางได้หนึ่งฉาก น้องในฉากใส่ชุดที่ผู้เล่นแต่งไว้
import { tl } from '../i18n/index.js';
import { store } from '../data/store.js';
import { allDone } from '../lib/quest.js';
import { wearing } from '../lib/story.js';
import { PARTS } from '../lib/parts.js';
import { ongSvg } from './ong.js';

const T = (th, en, zh) => ({ th, en, zh });
const sky = (c) => `<rect width="200" height="200" fill="${c}"/>`;
const bush = (x, s = 1) => `<g transform="translate(${x} 166) scale(${s})"><path d="M0 0 14 -34 28 0z" fill="#8FA982"/><path d="M14 -34 28 0H14z" fill="#6E8C66"/></g>`;
const wheel = (x) => `<g transform="translate(${x} 158)"><g class="sc-spin"><circle r="25" fill="none" stroke="#3B3030" stroke-width="5"/><path d="M-23 0H23M0 -23V23M-16 -16 16 16M-16 16 16 -16" stroke="#8C7B72" stroke-width="1.6"/></g><circle r="4" fill="#3B3030"/></g>`;
const flow = (y, c, amp = 5) => { let d = `M0 ${y}`; for (let x = 0; x < 400; x += 50) d += ` q12.5 ${-amp} 25 0 t25 0`; return `<path class="sc-flow" d="${d} V200 H0z" fill="${c}"/>`; };
const note = (x, y, n) => `<g class="sc-note sc-d${n}"><path d="M${x} ${y} v-16 l11 -3 v16" stroke="#9A4527" stroke-width="2.5" fill="none"/><ellipse cx="${x - 3}" cy="${y}" rx="4" ry="3" fill="#9A4527"/><ellipse cx="${x + 8}" cy="${y - 3}" rx="4" ry="3" fill="#9A4527"/></g>`;

// แต่ละฉากวาดบนพื้นที่ 200 × 200, ong(x, y, ขนาด, หน้า) วางตัวน้อง
const SCENES = {
  walk: { name: T('นักเดินทาง', 'Traveller', '旅行者'), draw: (ong) => `${sky('#FFE9DA')}<circle cx="160" cy="40" r="16" fill="#F6C667"/>
    <g class="sc-pass">${[10, 84, 150, 210, 284, 350].map((x, i) => bush(x, i % 3 === 1 ? 1.4 : .9)).join('')}</g><rect y="165" width="200" height="35" fill="#E3CDB9"/><path class="sc-dash" d="M0 183 H400" stroke="#FFF6EE" stroke-width="4" stroke-dasharray="26 24"/>
    <g class="sc-bob"><path d="M118 118 L34 66" stroke="#8A5A34" stroke-width="5" stroke-linecap="round"/><path d="M34 66 q-20 8 -17 24 q4 14 20 12 q16 -3 13 -19 q-2 -11 -16 -17z" fill="#57A8C9"/><path d="M27 62 l7 5 l9 -4 l-5 9z" fill="#3F86A6"/>${ong(52, 64, 104, { yay: true })}</g>` },
  potter: { name: T('ช่างปั้น', 'Potter', '陶艺师'), draw: (ong) => `${sky('#F7E4D4')}<path d="M0 30H200M0 62H78" stroke="#D9BBA5" stroke-width="5"/><path d="M14 30 v-10 h-4 v-4 h16 v4 h-4 v10z M44 30 v-14 h12 v14z M152 30 v-12 h-3 v-3 h18 v3 h-3 v12z M178 30 v-9 h10 v9z M20 62 v-14 h14 v14z" fill="#BC5735"/>
    <rect y="168" width="200" height="32" fill="#DDBFA7"/><g class="sc-lean">${ong(6, 58, 104, { yay: true })}</g>
    <path d="M137 162 h20 l6 24 h-32z" fill="#8A5A34"/><ellipse cx="147" cy="160" rx="42" ry="9" fill="#6F4526"/><ellipse cx="147" cy="157" rx="42" ry="9" fill="#A8703F"/><path class="sc-dash sc-fast" d="M108 158 q39 14 78 0" stroke="#C98B52" stroke-width="2.5" stroke-dasharray="12 10" fill="none"/>
    <g class="sc-throw"><path d="M129 156 q-14 -22 6 -40 q3 -4 0 -9 h24 q-3 5 0 9 q20 18 6 40z" fill="#C9683F"/><path d="M147 107 h12 q-3 5 0 9 q20 18 6 40 h-18z" fill="#A94D2C"/><path d="M123 136 q24 8 48 0" stroke="#F3C9A6" stroke-width="2.5" fill="none"/></g>` },
  dance: { name: T('รำมอญ', 'Mon dancer', '孟族舞者'), draw: (ong) => `${sky('#FDE0DA')}<path d="M0 0H200V16Q183 34 166 16Q150 34 133 16Q117 34 100 16Q83 34 67 16Q50 34 34 16Q17 34 0 16z" fill="#BC5735"/><ellipse cx="100" cy="176" rx="82" ry="14" fill="#F3BFAE"/>
    ${note(30, 96, 1)}${note(158, 88, 2)}${note(170, 134, 3)}<g class="sc-dance"><path d="M62 124 q-34 4 -38 -28" stroke="#F0B93A" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M138 124 q34 4 38 -28" stroke="#F0B93A" stroke-width="7" fill="none" stroke-linecap="round"/>${ong(46, 56, 108, { yay: true })}</g>
    ${[[24, 1], [70, 3], [118, 2], [172, 4]].map(([x, n]) => `<path class="sc-fall sc-d${n}" d="M${x} 20 q7 4 0 12 q-7 -5 0 -12z" fill="#E8839B"/>`).join('')}` },
  bike: { name: T('นักปั่น', 'Cyclist', '骑行者'), draw: (ong) => `${sky('#DDEFF4')}<g class="sc-pass">${[20, 120, 220, 320].map((x) => bush(x, 1.5)).join('')}</g><rect y="166" width="200" height="34" fill="#CFE0C4"/><rect y="176" width="200" height="16" fill="#E3CDB9"/><path class="sc-dash sc-fast" d="M0 184 H400" stroke="#FFF6EE" stroke-width="3" stroke-dasharray="20 30"/>
    <path class="sc-wind" d="M4 70h26M0 92h20M8 114h22" stroke="#9CC6D6" stroke-width="4" stroke-linecap="round"/><g class="sc-bob sc-fast">${ong(36, 30, 100, { yay: true })}${wheel(54)}${wheel(150)}<path d="M54 158 L82 126 H132 L102 158z M82 126 L102 158 M150 158 L130 112 H144" stroke="#D9413A" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M70 124 h24" stroke="#3B3030" stroke-width="7" stroke-linecap="round"/></g>` },
  nap: { name: T('งีบใต้ร่มไม้', 'Afternoon nap', '树下小憩'), draw: (ong) => `${sky('#E6EFDD')}<path d="M0 168 Q100 150 200 168 V200 H0z" fill="#B9CCA6"/><path d="M146 172 L152 84 H172 L180 172z" fill="#8A5A34"/><path d="M164 84 h8 l8 88 h-14z" fill="#6F4526"/><path d="M84 92 L116 30 L160 6 L206 34 V100 L150 86z" fill="#8FA982"/><path d="M160 6 L206 34 V100 L150 86z" fill="#6E8C66"/>
    <g class="sc-sleep">${ong(36, 62, 106, { need: 'tired', quiet: true })}</g><g fill="#5A4A44" font-family="system-ui,sans-serif" font-weight="700"><text class="sc-note sc-d1" x="46" y="66" font-size="15">z</text><text class="sc-note sc-d2" x="34" y="52" font-size="20">z</text><text class="sc-note sc-d3" x="18" y="36" font-size="27">Z</text></g>
    <path class="sc-fall sc-d2" d="M118 60 q11 2 8 13 q-10 -2 -8 -13z" fill="#6E8C66"/><path class="sc-fall sc-d4" d="M30 30 q11 2 8 13 q-10 -2 -8 -13z" fill="#8FA982"/>` },
  row: { name: T('นักพายเรือ', 'Rower', '划船手'), draw: (ong) => `${sky('#FFE3D0')}<circle cx="42" cy="44" r="18" fill="#F6C667"/><path d="M0 130 L50 112 L104 128 L160 108 L200 124 V150 H0z" fill="#E3CDB9"/>${flow(136, '#A9D2E4')}
    <g class="sc-rock">${ong(50, 38, 100, { yay: true })}<path d="M8 124 L60 136 H142 L194 122 L164 176 H38z" fill="#FFFDFB"/><path d="M8 124 L60 136 L38 176z" fill="#EBD9CA"/><path d="M194 122 L142 136 L164 176z" fill="#DCC3AF"/><g class="sc-oar"><path d="M128 104 L160 182" stroke="#A8703F" stroke-width="6" stroke-linecap="round"/><path d="M152 164 q16 4 16 26 q-16 2 -20 -18z" fill="#C98B52"/></g></g>${flow(170, '#3E8BB0', 6)}` },
};
export const SCENE_IDS = Object.keys(SCENES);
const ROUTE = { 'r-first': 'walk', 'r-pottery': 'potter', 'r-culture': 'dance', 'r-bike': 'bike', 'r-quiet': 'nap' };
const THEME = { pottery: 'potter', culture: 'dance', bike: 'bike', photo: 'nap' };

/** อนิเมชันที่ได้เมื่อจบเส้นทาง (เส้นทางที่จัดเอง = นักพายเรือ) */
export const sceneFor = (route) => ROUTE[route?.id] || THEME[route?.theme] || 'row';
export const sceneName = (id) => tl(SCENES[id].name);
/** อนิเมชันที่สะสมได้แล้ว */
export const collection = () => SCENE_IDS.filter((id) => Object.keys(allDone()).some((r) => sceneFor(store.route(r) || { id: r }) === id));

export function sceneSvg(id, { size = 160, play = true, dressed = true } = {}) {
  const wear = dressed ? wearing().filter((p) => PARTS[p].slot !== 'side') : []; // ของถือจะบังฉาก จึงไม่แสดงในนี้
  const ong = (x, y, s, o) => ongSvg({ size: s, wear, at: [x, y], ...o });
  return `<svg xmlns="http://www.w3.org/2000/svg" class="scene scene--${id}${play ? ' is-playing' : ''}" width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="${sceneName(id)}">${SCENES[id].draw(ong)}</svg>`;
}

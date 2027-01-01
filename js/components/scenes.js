// อนิเมชันของน้องโอ่งอ่าง ใช้เป็นท่าทางในห้องแต่งตัว น้องในทุกฉากใส่ชุดที่ผู้เล่นแต่งไว้
// ห้องแต่งตัวมีให้ตั้งแต่แรก ซ้อนฮาร์เลย์ได้เมื่อเดินทางจากบ้านมาถึงเกาะ ที่เหลือได้เมื่อเดินจบเส้นทาง
import { tl } from '../i18n/index.js';
import { store } from '../data/store.js';
import { allDone } from '../lib/quest.js';
import { wearing } from '../lib/story.js';
import { tripDone } from '../lib/trip.js';
import { PARTS } from '../lib/parts.js';
import { ongSvg } from './ong.js';
import { playSound } from '../lib/engine.js';

const T = (th, en, zh) => ({ th, en, zh });
const sky = (c) => `<rect width="200" height="200" fill="${c}"/>`;
// เมฆลอยกับนกบินในทุกฉาก: [x, y, ขนาด] x คือตำแหน่งตอนเป็นภาพนิ่ง ใช้กำหนดจังหวะเริ่มด้วย
const drift = (cls, [x, y, s], sec, from, to, art) => `<g transform="translate(0 ${y})"><g class="${cls}" transform="translate(${x} 0)" style="animation-duration:${sec}s;animation-delay:${(-sec * (x - from) / (to - from)).toFixed(1)}s"><g transform="scale(${s})">${art}</g></g></g>`;
const CLOUD = '<path d="M6 16 a7 7 0 0 1 2 -13 a10 10 0 0 1 19 -2 a8 8 0 0 1 11 5 a5.5 5.5 0 0 1 0 10z" fill="#fff" opacity=".88"/>';
const BIRD = '<g class="sc-glide"><path class="sc-wing" d="M10 1 L2 -9 L15 -1z" fill="#8A6552"/><path d="M-1 3 L10 -1.5 Q18 -2 21 1 L24 2 L20.5 3 Q14 6 7 4z" fill="#fff" stroke="#8A6552" stroke-width="1"/><circle cx="18.6" cy=".8" r=".9" fill="#3B3030"/><path d="M21 .8 L25 2 L21 3z" fill="#E0A93A"/><path class="sc-wing" d="M9 2 L5 -10 L15 1z" fill="#C79A80"/></g>';
const air = (clouds, birds, sec = 26) => clouds.map((c, i) => drift('sc-cloud', c, sec + i * 9, 215, -55, CLOUD)).join('') + birds.map((b, i) => drift('sc-bird', b, 9 + i * 3, -40, 225, BIRD)).join('');
let uid = 0;
const framed = (shape, art) => { const id = `sc-win${++uid}`; return `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${art}</g>`; };
const bush = (x, s = 1) => `<g transform="translate(${x} 166) scale(${s})"><path d="M0 0 14 -34 28 0z" fill="#8FA982"/><path d="M14 -34 28 0H14z" fill="#6E8C66"/></g>`;
const wheel = (x) => `<g transform="translate(${x} 158)"><g class="sc-spin"><circle r="25" fill="none" stroke="#3B3030" stroke-width="5"/><path d="M-23 0H23M0 -23V23M-16 -16 16 16M-16 16 16 -16" stroke="#8C7B72" stroke-width="1.6"/></g><circle r="4" fill="#3B3030"/></g>`;
const flow = (y, c, amp = 5) => { let d = `M0 ${y}`; for (let x = 0; x < 400; x += 50) d += ` q12.5 ${-amp} 25 0 t25 0`; return `<path class="sc-flow" d="${d} V200 H0z" fill="${c}"/>`; };
const note = (x, y, n) => `<g class="sc-note sc-d${n}"><path d="M${x} ${y} v-16 l11 -3 v16" stroke="#9A4527" stroke-width="2.5" fill="none"/><ellipse cx="${x - 3}" cy="${y}" rx="4" ry="3" fill="#9A4527"/><ellipse cx="${x + 8}" cy="${y - 3}" rx="4" ry="3" fill="#9A4527"/></g>`;

const moto = (x) => `<g transform="translate(${x} 160)"><g class="sc-spin"><circle r="20" fill="#EFE7E0" stroke="#2F2826" stroke-width="9"/><path d="M-15 0H15M0 -15V15M-11 -11 11 11M-11 11 11 -11" stroke="#8C8580" stroke-width="1.6"/></g><circle r="5" fill="#6B6460"/></g>`;
const spark = (x, y, n) => `<path class="sc-note sc-d${n}" d="M${x} ${y - 7} l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z" fill="#F0B93A"/>`;

// แต่ละฉากวาดบนพื้นที่ 200 × 200, ong(x, y, ขนาด, หน้า) วางตัวน้อง, side = น้องถือของอยู่ทางซ้าย
const SCENES = {
  room: { name: T('ห้องแต่งตัว', 'Studio', '试衣间'), draw: (ong) => `${sky('#FBE6D8')}<path d="M0 158 H200 V200 H0z" fill="#DDBFA7"/><path d="M0 158 H200" stroke="#CFA98D" stroke-width="3"/>
    <rect x="52" y="26" width="96" height="132" rx="46" fill="#BC5735"/><rect x="59" y="33" width="82" height="125" rx="39" fill="#CFE6EE"/>${framed('<rect x="59" y="33" width="82" height="125" rx="39"/>', air([[66, 62, .8], [112, 88, .6]], [[96, 50, .8], [72, 84, .6]], 20))}<path d="M76 118 L120 50 M92 128 L128 74" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>
    <g class="sc-bulbs" fill="#F6C667">${[[46, 62], [46, 90], [46, 118], [154, 62], [154, 90], [154, 118]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5"/>`).join('')}</g>
    <path d="M0 0 H34 Q36 60 18 96 Q24 130 22 172 H0z M200 0 H166 Q164 60 182 96 Q176 130 178 172 H200z" fill="#C9683F"/><path d="M10 0 Q12 80 8 172 M24 0 Q24 60 12 98 M190 0 Q188 80 192 172 M176 0 Q176 60 188 98" stroke="#A94D2C" stroke-width="2.5" fill="none"/><path d="M12 94 h13 v6 h-13z M175 94 h13 v6 h-13z" fill="#F0B93A"/>
    <ellipse cx="100" cy="178" rx="66" ry="12" fill="#F3BFAE"/><g class="sc-roam"><g class="sc-sway">${ong(53, 79, 94, { act: true })}</g></g>${spark(50, 50, 1)}${spark(150, 44, 2)}${spark(158, 142, 3)}` },
  harley: { name: T('ซ้อนฮาร์เลย์', 'Harley ride', '哈雷后座'), draw: (ong) => `${sky('#FFD9BF')}<circle cx="150" cy="52" r="24" fill="#F6B45A"/>${air([[14, 22, 1], [96, 14, .75]], [[28, 50, .9], [172, 26, .7]], 12)}<path d="M0 128 H200 V150 H0z" fill="#A9D2E4"/>
    <g class="sc-pass">${[0, 200].map((x) => `<g transform="translate(${x} 0)"><path d="M0 134 Q50 112 100 130 T200 134 V150 H0z" fill="#8FA982"/><g transform="rotate(7 44 128)"><path d="M30 130 h28 l-4 -12 h-20z M36 118 h16 l-4 -14 h-8z" fill="#FFFDFB"/><path d="M40 104 h8 l-4 -28z" fill="#E0A93A"/><path d="M36 118 h16 l-1 -4 h-14z" fill="#BC5735"/></g><path d="M112 132 v-14 l16 -12 l16 12 v14z" fill="#FFF3EA"/><path d="M106 120 l22 -18 l22 18z" fill="#BC5735"/></g>`).join('')}</g>
    <rect y="148" width="200" height="52" fill="#8C8079"/><path class="sc-dash sc-fast" d="M0 190 H400" stroke="#FFF6EE" stroke-width="4" stroke-dasharray="26 24"/>
    <g fill="#F3ECE6"><circle class="sc-puff" cx="14" cy="166" r="6"/><circle class="sc-puff sc-d2" cx="14" cy="166" r="5"/><circle class="sc-puff sc-d3" cx="14" cy="166" r="7"/></g>
    <g class="sc-bob sc-fast"><g transform="translate(10 0)">${moto(36)}${moto(154)}
      <path d="M36 160 L66 148 L90 160 H112 L134 110 M66 148 L60 134" stroke="#2F2826" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M62 132 L42 158" stroke="#6B6460" stroke-width="4" stroke-linecap="round"/><path d="M57 133 l8 5 M53 138 l8 5 M49 143 l8 5 M45 148 l8 5" stroke="#E0A93A" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M14 148 Q22 129 48 133 L58 140 Q34 134 20 150z" fill="#2F2826"/><path d="M15 143 l-4 -1 l1 -6 l6 1z" fill="#D9413A"/>
      <path d="M137 104 L154 160" stroke="#3B3230" stroke-width="7" stroke-linecap="round"/><path d="M145 131 L154 160" stroke="#C9C2BC" stroke-width="5" stroke-linecap="round"/><path d="M137 142 Q150 130 166 142" stroke="#2F2826" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M80 146 l8 -14 l13 8 l-5 18 h-13z" fill="#C9C2BC"/><path d="M98 148 l11 -15 l12 9 l-9 18 h-13z" fill="#A79F99"/><path d="M85 139 l13 7 M83 144 l13 7 M105 140 l12 7 M102 145 l12 7" stroke="#4A4340" stroke-width="2"/><circle cx="98" cy="158" r="8.5" fill="#3B3230"/><circle cx="98" cy="158" r="4" fill="#C9C2BC"/>
      <path d="M90 148 Q86 168 76 168 M110 148 Q112 172 92 171 L74 169" stroke="#C9C2BC" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M78 169 L14 158" stroke="#2F2826" stroke-width="10" stroke-linecap="round"/><path d="M70 166 L24 158" stroke="#5B4E4A" stroke-width="2" stroke-linecap="round"/><ellipse cx="11" cy="157.5" rx="2.6" ry="4.6" fill="#C9C2BC"/>
      <path d="M92 130 Q98 112 120 111 Q137 111 138 120 Q124 133 97 135z" fill="#9A2F22"/><path d="M100 127 Q108 117 126 116 L122 121 Q110 122 104 129z" fill="#FFF3EA"/>
      <path d="M24 134 Q24 124 40 124 L60 126 Q66 134 78 134 L97 131 Q96 141 82 142 L38 139 Q26 139 24 134z" fill="#3B3230"/><path d="M40 127 v10 M48 127 v11 M56 128 v11 M74 137 v4 M82 136 v5" stroke="#6B5B55" stroke-width="1.4"/>
      <path d="M134 108 L131 78 M138 84 Q134 75 125 80" stroke="#2F2826" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M139 82 l6 -8" stroke="#2F2826" stroke-width="2"/><circle cx="146" cy="72" r="3.5" fill="#2F2826"/>
      <path d="M131 90 Q134 76 148 79 Q154 84 155 92z" fill="#8FB7C6" opacity=".85"/><path d="M128 110 Q127 90 140 88 Q157 88 161 103 Q157 113 142 114z" fill="#9A2F22"/><path d="M130 108 Q142 104 160 104" stroke="#FFF3EA" stroke-width="2.5" fill="none"/><path d="M151 92 a8 8 0 0 1 8 15 q-7 -3 -8 -15z" fill="#FFF0B8" stroke="#2F2826" stroke-width="1.5"/>
      ${ong(4, 52, 84, { act: true })}
      <g class="sc-hair"><path d="M105 53 Q86 50 85 68 Q84 80 73 87 Q79 90 85 87 Q82 93 75 96 Q86 99 93 93 Q92 98 88 101 Q101 99 105 86z" fill="#D9AE52"/></g>
      <path d="M92 90 Q104 84 112 94 Q114 112 108 132 H84 Q82 106 92 90z" fill="#F4EFE8"/><path d="M104 97 l9 1 M103 105 l10 1 M102 113 l10 1 M101 121 l9 1" stroke="#9A2F22" stroke-width="3"/>
      <path d="M92 89 Q101 87 105 92 Q99 110 102 134 H80 Q78 104 92 89z" fill="#7F8F5A"/><path d="M104 92 Q98 112 101 134" stroke="#5F6E40" stroke-width="2.2" fill="none"/><path d="M84 128 h17" stroke="#5F6E40" stroke-width="3"/><g fill="#F4EFE8"><circle cx="98" cy="108" r="1.4"/><circle cx="98" cy="118" r="1.4"/></g>
      <path d="M88 131 Q112 124 122 137 L110 159" stroke="#7FA3C7" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M113 131 q7 0 9 7" stroke="#F0C3A0" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M112 130 l9 8 M116 129 l7 6" stroke="#E4EDF5" stroke-width="1.3"/>
      <path d="M104 156 l11 4 l9 5 q2 5 -3 5 h-18z" fill="#2F2826"/><path d="M117 162 l7 3 q2 5 -3 5 h-7z M102 169 h20" fill="#fff" stroke="#fff" stroke-width="1.8"/>
      <path d="M95 97 Q106 116 125 89" stroke="#8D9D66" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M120.5 95.5 L125 89" stroke="#5F6E40" stroke-width="9"/><circle cx="127" cy="83.5" r="4.5" fill="#F0C3A0"/>
      <path d="M97 80 h11 v10 q-6 4 -11 0z" fill="#E2AE88"/><path d="M93 66 Q93 55 105 55 Q116 56 116 66 L119 73 L116 75 Q116 85 107 86 Q95 84 93 66z" fill="#F0C3A0"/><path d="M98 77 Q106 82 116 77 Q115 86 107 86 Q100 85 98 77z" fill="#B07A4C" opacity=".62"/><path d="M109 79 q4 1.500 6 -1" stroke="#8E3E1E" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <path d="M91 74 Q86 51 105 50 Q118 51 118 64 Q112 56 106 58 Q104 74 98 89 Q92 90 87 87 Q93 82 91 74z" fill="#EBC76E"/><path d="M103 53 Q95 58 96 84 M108 53 Q100 56 99 76" stroke="#CFA348" stroke-width="1.4" fill="none"/>
      <path d="M100 66 h6" stroke="#fff" stroke-width="2.6"/><ellipse cx="111" cy="67.5" rx="6" ry="4.8" fill="#2B2422" stroke="#fff" stroke-width="2.4"/><path d="M108 66 q2 -2 4 -1.5" stroke="#8C7B72" stroke-width="1.2" fill="none"/>
      <path d="M72 112 q9 -4 17 3" stroke="#A94D2C" stroke-width="8" fill="none" stroke-linecap="round"/></g></g>` },
  walk: { name: T('นักเดินทาง', 'Hiker', '旅行者'), draw: (ong, side) => `${sky('#FFE9DA')}<circle cx="160" cy="40" r="16" fill="#F6C667"/>${air([[104, 30, 1], [30, 16, .75]], [[72, 48, .9], [128, 20, .7]])}
    <g class="sc-pass">${[10, 84, 150, 210, 284, 350].map((x, i) => bush(x, i % 3 === 1 ? 1.4 : .9)).join('')}</g><rect y="165" width="200" height="35" fill="#E3CDB9"/><path class="sc-dash" d="M0 183 H400" stroke="#FFF6EE" stroke-width="4" stroke-dasharray="26 24"/>
    <g class="sc-bob">${side ? '' : `<path d="M118 118 L34 66" stroke="#8A5A34" stroke-width="5" stroke-linecap="round"/><path d="M34 66 q-20 8 -17 24 q4 14 20 12 q16 -3 13 -19 q-2 -11 -16 -17z" fill="#57A8C9"/><path d="M27 62 l7 5 l9 -4 l-5 9z" fill="#3F86A6"/>`}${ong(52, 64, 104, { act: true })}</g>` },
  potter: { name: T('ช่างปั้น', 'Potter', '陶艺师'), draw: (ong, side) => `${sky('#F7E4D4')}<path d="M0 30H200M0 62H78" stroke="#D9BBA5" stroke-width="5"/><rect x="112" y="42" width="78" height="54" rx="5" fill="#BFDFEA"/>${framed('<rect x="112" y="42" width="78" height="54" rx="5"/>', `${air([[120, 56, .7], [162, 70, .55]], [[146, 54, .75], [122, 80, .55]], 20)}<path d="M108 96 q22 -16 44 -6 t44 -4 v12 h-88z" fill="#8FA982"/>`)}<rect x="112" y="42" width="78" height="54" rx="5" fill="none" stroke="#8A5A34" stroke-width="4.5"/><path d="M151 42 V96" stroke="#8A5A34" stroke-width="3"/><path d="M14 30 v-10 h-4 v-4 h16 v4 h-4 v10z M44 30 v-14 h12 v14z M152 30 v-12 h-3 v-3 h18 v3 h-3 v12z M178 30 v-9 h10 v9z M20 62 v-14 h14 v14z" fill="#BC5735"/>
    <rect y="168" width="200" height="32" fill="#DDBFA7"/><g class="sc-lean">${ong(side ? 24 : 6, 58, side ? 96 : 104, { act: true })}</g>
    <path d="M137 162 h20 l6 24 h-32z" fill="#8A5A34"/><ellipse cx="147" cy="160" rx="42" ry="9" fill="#6F4526"/><ellipse cx="147" cy="157" rx="42" ry="9" fill="#A8703F"/><path class="sc-dash sc-fast" d="M108 158 q39 14 78 0" stroke="#C98B52" stroke-width="2.5" stroke-dasharray="12 10" fill="none"/>
    <g class="sc-throw"><path d="M129 156 q-14 -22 6 -40 q3 -4 0 -9 h24 q-3 5 0 9 q20 18 6 40z" fill="#C9683F"/><path d="M147 107 h12 q-3 5 0 9 q20 18 6 40 h-18z" fill="#A94D2C"/><path d="M123 136 q24 8 48 0" stroke="#F3C9A6" stroke-width="2.5" fill="none"/></g>` },
  dance: { name: T('รำมอญ', 'Mon dancer', '孟族舞者'), draw: (ong, side) => `${sky('#FDE0DA')}${air([[20, 48, 1], [140, 42, .8]], [[104, 46, .85], [60, 40, .65]])}<path d="M0 0H200V16Q183 34 166 16Q150 34 133 16Q117 34 100 16Q83 34 67 16Q50 34 34 16Q17 34 0 16z" fill="#BC5735"/><ellipse cx="100" cy="176" rx="82" ry="14" fill="#F3BFAE"/>
    ${note(30, 96, 1)}${note(158, 88, 2)}${note(170, 134, 3)}<g class="sc-stroll"><g class="sc-dance">${side ? '' : '<path d="M62 124 q-34 4 -38 -28" stroke="#F0B93A" stroke-width="7" fill="none" stroke-linecap="round"/>'}<path d="M138 124 q34 4 38 -28" stroke="#F0B93A" stroke-width="7" fill="none" stroke-linecap="round"/>${ong(50, 64, 100, { act: true })}</g></g>
    ${[[24, 1], [70, 3], [118, 2], [172, 4]].map(([x, n]) => `<path class="sc-fall sc-d${n}" d="M${x} 20 q7 4 0 12 q-7 -5 0 -12z" fill="#E8839B"/>`).join('')}` },
  bike: { name: T('นักปั่น', 'Cyclist', '骑行者'), draw: (ong) => `${sky('#CFE6EE')}${air([[16, 30, 1.05], [128, 18, .8]], [[150, 58, .9], [20, 62, .65]], 14)}<g class="sc-pass">${[20, 120, 220, 320].map((x) => bush(x, 1.5)).join('')}</g><rect y="166" width="200" height="34" fill="#CFE0C4"/><rect y="176" width="200" height="16" fill="#E3CDB9"/><path class="sc-dash sc-fast" d="M0 184 H400" stroke="#FFF6EE" stroke-width="3" stroke-dasharray="20 30"/>
    <path class="sc-wind" d="M4 70h26M0 92h20M8 114h22" stroke="#9CC6D6" stroke-width="4" stroke-linecap="round"/><g class="sc-bob sc-fast">${ong(36, 30, 100, { act: true })}${wheel(54)}${wheel(150)}<path d="M54 158 L82 126 H132 L102 158z M82 126 L102 158 M150 158 L130 112 H144" stroke="#D9413A" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M70 124 h24" stroke="#3B3030" stroke-width="7" stroke-linecap="round"/></g>` },
  nap: { name: T('งีบใต้ร่มไม้', 'Nap time', '树下小憩'), draw: (ong) => `${sky('#DCEBE4')}${air([[14, 20, 1], [62, 42, .7]], [[74, 22, .85], [22, 62, .65]])}<path d="M0 168 Q100 150 200 168 V200 H0z" fill="#B9CCA6"/><path d="M146 172 L152 84 H172 L180 172z" fill="#8A5A34"/><path d="M164 84 h8 l8 88 h-14z" fill="#6F4526"/><path d="M84 92 L116 30 L160 6 L206 34 V100 L150 86z" fill="#8FA982"/><path d="M160 6 L206 34 V100 L150 86z" fill="#6E8C66"/>
    <g class="sc-sleep">${ong(36, 62, 106, { need: 'tired', act: true })}</g><g fill="#5A4A44" font-family="system-ui,sans-serif" font-weight="700"><text class="sc-note sc-d1" x="46" y="66" font-size="15">z</text><text class="sc-note sc-d2" x="34" y="52" font-size="20">z</text><text class="sc-note sc-d3" x="18" y="36" font-size="27">Z</text></g>
    <path class="sc-fall sc-d2" d="M118 60 q11 2 8 13 q-10 -2 -8 -13z" fill="#6E8C66"/><path class="sc-fall sc-d4" d="M30 30 q11 2 8 13 q-10 -2 -8 -13z" fill="#8FA982"/>` },
  row: { name: T('นักพายเรือ', 'Rower', '划船手'), draw: (ong) => `${sky('#FFE3D0')}<circle cx="42" cy="44" r="18" fill="#F6C667"/>${air([[140, 26, 1], [54, 46, .75]], [[148, 66, .9], [86, 18, .7]])}<path d="M0 130 L50 112 L104 128 L160 108 L200 124 V150 H0z" fill="#E3CDB9"/>${flow(136, '#A9D2E4')}
    <g class="sc-rock">${ong(50, 38, 100, { act: true })}<path d="M8 124 L60 136 H142 L194 122 L164 176 H38z" fill="#FFFDFB"/><path d="M8 124 L60 136 L38 176z" fill="#EBD9CA"/><path d="M194 122 L142 136 L164 176z" fill="#DCC3AF"/><g class="sc-oar"><path d="M128 104 L160 182" stroke="#A8703F" stroke-width="6" stroke-linecap="round"/><path d="M152 164 q16 4 16 26 q-16 2 -20 -18z" fill="#C98B52"/></g></g>${flow(170, '#3E8BB0', 6)}` },
};
export const SCENE_IDS = Object.keys(SCENES);
const ROUTE = { 'r-first': 'walk', 'r-pottery': 'potter', 'r-culture': 'dance', 'r-bike': 'bike', 'r-quiet': 'nap' };
const THEME = { pottery: 'potter', culture: 'dance', bike: 'bike', photo: 'nap' };

/** อนิเมชันที่ได้เมื่อจบเส้นทาง (เส้นทางที่จัดเอง = นักพายเรือ) */
export const sceneFor = (route) => ROUTE[route?.id] || THEME[route?.theme] || 'row';
export const sceneName = (id) => tl(SCENES[id].name);
const earned = (id) => id === 'room' || (id === 'harley' && tripDone());
/** อนิเมชันที่สะสมได้แล้ว */
export const collection = () => SCENE_IDS.filter((id) => earned(id) || Object.keys(allDone()).some((r) => sceneFor(store.route(r) || { id: r }) === id));

// อนิเมชันที่เลือกใช้ในห้องแต่งตัว
const POSE_KEY = 'kohkret.pose';
export function myPose() { let p = null; try { p = localStorage.getItem(POSE_KEY); } catch { /* */ } return collection().includes(p) ? p : 'room'; }
export function setPose(id) { try { localStorage.setItem(POSE_KEY, id); } catch { /* */ } }

/** เล่นฉากพร้อมเสียงประกอบหนึ่งรอบ เริ่มภาพใหม่ให้ตรงจังหวะเสียง (ห้องแต่งตัวเริ่มตอนน้องออกเดิน) */
export function playScene(svg, id) {
  if (id === 'harley') { rideOn(svg); return; }
  playSound(id, () => svg?.getAnimations?.({ subtree: true }).forEach((a) => { a.currentTime = id === 'room' ? 1250 : 0; }));
}
/** ฉากซ้อนฮาร์เลย์: เสียงเครื่องยนต์หนึ่งรอบ พร้อมยกล้อตามจังหวะ */
export function rideOn(svg) {
  playSound('harley');
  if (!svg) return;
  svg.classList.remove('is-ride'); void svg.getBoundingClientRect(); svg.classList.add('is-ride');
  setTimeout(() => svg.classList.remove('is-ride'), 4400);
}

export function sceneSvg(id, { size = 160, play = true, dressed = true } = {}) {
  const wear = dressed ? wearing() : [];
  const ong = (x, y, s, o) => ongSvg({ size: s, wear, at: [x, y], ...o });
  return `<svg xmlns="http://www.w3.org/2000/svg" class="scene scene--${id}${play ? ' is-playing' : ''}" width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="${sceneName(id)}">${SCENES[id].draw(ong, wear.some((p) => PARTS[p].slot === 'side'))}</svg>`;
}

// ชิ้นส่วนแต่งตัวน้องโอ่งอ่าง: วาดบนตัวน้องขนาด 100 × 110 แต่ละตำแหน่งใส่ได้ครั้งละหนึ่งชิ้น
const T = (th, en, zh) => ({ th, en, zh });
const INK = '#4A2412';
const pole = 'stroke="#8A5A34" stroke-width="3" stroke-linecap="round"';

// กรอบภาพย่อของแต่ละตำแหน่ง (viewBox)
const BOX = { head: '16 -10 72 42', face: '22 38 56 30', neck: '20 22 60 36', body: '14 62 72 34', pin: '60 54 28 28', side: '-26 -14 66 58' };

export const PARTS = {
  // หัว
  hat: { slot: 'head', name: T('หมวกสาน', 'Woven hat', '编织帽'), svg: `<ellipse cx="50" cy="20" rx="34" ry="7" fill="#E8C27A"/><path d="M34 19 q16 -22 32 0z" fill="#E1B464"/>
    <path d="M34 18 q16 4 32 0" stroke="#C0392B" stroke-width="3" fill="none"/><path d="M24 21 q26 6 52 0" stroke="#C99A48" stroke-width="1" fill="none"/>` },
  helmet: { slot: 'head', name: T('หมวกจักรยาน', 'Cycling helmet', '骑行头盔'), svg: `<path d="M25 25 q0 -25 25 -25 q25 0 25 25z" fill="#E4572E"/><path d="M33 20 q1 -11 7 -14 q-2 7 -1 14z M46 20 q-1 -11 4 -16 q5 5 4 16z M67 20 q-1 -11 -7 -14 q2 7 1 14z" fill="#8F2F14"/>
    <rect x="24" y="24" width="52" height="5" rx="2.5" fill="#2B2B2B"/>` },
  cap: { slot: 'head', name: T('หมวกแก๊ป', 'Cap', '鸭舌帽'), svg: `<path d="M29 21 q1 -19 21 -19 q20 0 21 19z" fill="#3E7EB6"/><path d="M50 2 v19" stroke="#2F6595" stroke-width="1.6"/><path d="M62 16 q22 0 26 8 q-16 2 -32 -2z" fill="#2F6595"/><circle cx="50" cy="2.5" r="2.4" fill="#F6D365"/>` },
  crown: { slot: 'head', name: T('มงกุฎดอกไม้', 'Flower crown', '花冠'), svg: `<path d="M28 17 q22 8 44 0" stroke="#5E8C4A" stroke-width="4" fill="none" stroke-linecap="round"/>${[[30, 15, '#F4A7B9'], [40, 18, '#FFFFFF'], [50, 19, '#F6D365'], [60, 18, '#FFFFFF'], [70, 15, '#F4A7B9']].map(([x, y, f]) => `<g fill="${f}" stroke="#D99A6C" stroke-width=".5"><circle cx="${x - 3}" cy="${y}" r="3"/><circle cx="${x + 3}" cy="${y}" r="3"/><circle cx="${x}" cy="${y - 3}" r="3"/><circle cx="${x}" cy="${y + 3}" r="3"/></g><circle cx="${x}" cy="${y}" r="2" fill="#E7A93B"/>`).join('')}` },
  lotus: { slot: 'head', name: T('ดอกบัว', 'Lotus', '莲花'), svg: `<path d="M50 17 q-26 -1 -25 -15 q14 1 25 15z M50 17 q26 -1 25 -15 q-14 1 -25 15z" fill="#F2A0B8"/><path d="M50 17 q-18 -8 -13 -23 q12 7 13 23z M50 17 q18 -8 13 -23 q-12 7 -13 23z" fill="#F7BACB"/><path d="M50 18 q-9 -13 0 -27 q9 14 0 27z" fill="#FBD5DF"/>` },
  // หน้า
  glasses: { slot: 'face', name: T('แว่นกลม', 'Round glasses', '圆眼镜'), svg: `<g fill="#fff" fill-opacity=".18" stroke="#2F2A28" stroke-width="2.4"><circle cx="38" cy="52" r="9.5"/><circle cx="62" cy="52" r="9.5"/></g><path d="M47 50 q3 -3 6 0" stroke="#2F2A28" stroke-width="2.4" fill="none"/>` },
  shades: { slot: 'face', name: T('แว่นกันแดด', 'Sunglasses', '墨镜'), svg: `<path d="M26 45 h48 v4 h-48z" fill="#2F2A28"/><path d="M27 47 h21 q0 15 -10 15 q-10 0 -11 -15z M52 47 h21 q-1 15 -11 15 q-10 0 -10 -15z" fill="#2F2A28"/><path d="M32 50 l6 0 M57 50 l6 0" stroke="#8FA3AE" stroke-width="2" stroke-linecap="round"/>` },
  moustache: { slot: 'face', name: T('หนวดคุณลุง', 'Moustache', '小胡子'), svg: `<path d="M50 60 q-6 -5 -12 0 q-4 3 -8 -1 q2 8 10 7 q7 0 10 -4 q3 4 10 4 q8 1 10 -7 q-4 4 -8 1 q-6 -5 -12 0z" fill="${INK}"/>` },
  hearts: { slot: 'face', name: T('แว่นหัวใจ', 'Heart glasses', '爱心眼镜'), svg: `<g fill="#F0506E" fill-opacity=".8" stroke="#B72C48" stroke-width="1.8"><path d="M38 63 q-13 -9 -11 -15 q3 -7 11 -1 q8 -6 11 1 q2 6 -11 15z"/><path d="M62 63 q-13 -9 -11 -15 q3 -7 11 -1 q8 -6 11 1 q2 6 -11 15z"/></g><path d="M32 49 l4 0 M56 49 l4 0" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` },
  // คอ
  scarf: { slot: 'neck', name: T('ผ้าพันคอ', 'Scarf', '围巾'), svg: `<g transform="translate(0 -12)"><path d="M24 40 q26 10 52 0 l-2 8 q-24 9 -48 0z" fill="#3E7EB6"/><path d="M60 46 l6 18 l-8 -2 l-4 -14z" fill="#2F6595"/>
    <path d="M28 42 l2 6 M38 45 l1 6 M48 46 v6 M58 45 l-1 6 M68 42 l-2 6" stroke="#9CC6EA" stroke-width="1.5"/></g>` },
  garland: { slot: 'neck', name: T('พวงมาลัย', 'Garland', '花环'), svg: `<g transform="translate(0 -9)">${[24, 32, 40, 48, 56, 64, 72].map((x, i) => `<circle cx="${x}" cy="${(42 + Math.sin(i / 6 * Math.PI) * 6).toFixed(1)}" r="4.2" fill="${i % 2 ? '#F6D365' : '#FFFFFF'}" stroke="#E7A93B" stroke-width="1"/>`).join('')}</g>` },
  bow: { slot: 'neck', name: T('โบว์แดง', 'Red bow', '红领结'), svg: `<path d="M50 35 l-16 -8 v16z M50 35 l16 -8 v16z" fill="#D9413A"/><path d="M34 27 l6 8 l-6 8z M66 27 l-6 8 l6 8z" fill="#B22F2A"/><circle cx="50" cy="35" r="4" fill="#F0665E"/>` },
  bell: { slot: 'neck', name: T('กระดิ่ง', 'Bell', '铃铛'), svg: `<path d="M27 32 q23 9 46 0" stroke="#C0392B" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M42 44 q0 -9 8 -9 q8 0 8 9 l2 2 h-20z" fill="#F0B93A" stroke="#B97F16" stroke-width="1"/><circle cx="50" cy="47.5" r="2.4" fill="#8A5A12"/>` },
  khaoma: { slot: 'neck', name: T('ผ้าขาวม้า', 'Pha khao ma', '泰式格巾'), svg: `<path d="M25 28 q25 9 50 0 l-1 9 q-24 9 -48 0z" fill="#F3E3C8"/><path d="M27 36 l-7 17 h9 l6 -15z" fill="#F3E3C8"/><path d="M25 31 q25 9 50 0 M26 35 q24 9 48 0 M32 30 v8 M40 32 v8 M48 33 v8 M56 33 v8 M64 32 v8 M24 43 h9 M22 48 h9 M30 38 l-6 15" stroke="#C2452F" stroke-width="1.7" fill="none"/>` },
  // ลายบนตัว
  pattern: { slot: 'body', name: T('ลายดอกไม้', 'Flower carving', '花卉刻纹'), svg: `<g fill="none" stroke="#F3C9A6" stroke-width="1.8" opacity=".95"><circle cx="30" cy="78" r="3.5"/><circle cx="50" cy="82" r="3.5"/><circle cx="70" cy="78" r="3.5"/>
    <path d="M30 71 v-3 M30 85 v3 M23 78 h-3 M37 78 h3 M50 75 v-3 M50 89 v3 M43 82 h-3 M57 82 h3 M70 71 v-3 M70 85 v3 M63 78 h-3 M77 78 h3"/></g>` },
  wave: { slot: 'body', name: T('ลายคลื่นน้ำ', 'River waves', '水波纹'), svg: `<g fill="none" stroke="#9CD3E8" stroke-width="2.6" stroke-linecap="round"><path d="M21 77 q5 -5 10 0 t10 0 t10 0 t10 0 t10 0 t8 -1"/><path d="M27 84 q5 -5 10 0 t10 0 t10 0 t10 0 t6 -1"/></g>` },
  rope: { slot: 'body', name: T('ลายเชือกทาบ', 'Rope carving', '绳纹'), svg: `<g fill="none" stroke="#F3C9A6" stroke-linecap="round"><path d="M20 74 q30 9 60 0 M24 84 q26 9 52 0" stroke-width="1.8"/><path d="M26 77 l4 6 M34 79 l4 6 M42 80 l4 6 M50 80 l4 6 M58 79 l4 6 M66 77 l4 6" stroke-width="2.4"/></g>` },
  petal: { slot: 'body', name: T('ลายกลีบบัว', 'Lotus petals', '莲瓣纹'), svg: `<g fill="#F3C9A6" fill-opacity=".9">${[26, 34, 42, 50, 58, 66, 74].map((x, i) => `<path d="M${x} ${[86, 89, 91, 92, 91, 89, 86][i]} q-5 -7 0 -14 q5 7 0 14z"/>`).join('')}</g>` },
  // เข็มกลัด
  star: { slot: 'pin', name: T('เข็มกลัดดาว', 'Star pin', '星星胸针'), svg: `<path d="M74 60 l2.6 5.4 l5.9 .8 l-4.3 4.1 l1 5.8 l-5.2 -2.8 l-5.2 2.8 l1 -5.8 l-4.3 -4.1 l5.9 -.8z" fill="#F7C531" stroke="#C99212" stroke-width="1"/>` },
  heart: { slot: 'pin', name: T('เข็มกลัดหัวใจ', 'Heart pin', '爱心胸针'), svg: `<path d="M74 77 q-10 -7 -8.5 -12.5 q2 -5 8.5 0 q6.5 -5 8.5 0 q1.5 5.5 -8.5 12.500z" fill="#F0506E" stroke="#B72C48" stroke-width="1"/><path d="M69 66 q1 -2 3 -1" stroke="#FFC4CF" stroke-width="1.4" fill="none" stroke-linecap="round"/>` },
  hong: { slot: 'pin', name: T('เข็มกลัดหงส์', 'Swan pin', '天鹅胸针'), svg: `<circle cx="74" cy="68" r="9" fill="#FFF6E5" stroke="#D9A441" stroke-width="1.6"/><path d="M68 71 q6 5 12 -1 q-4 1 -5 -2 q4 -1 2 -5 q-2 -2 -4 0 q2 1 0 3 q-3 2 -2 4 q-2 1 -3 1z" fill="#D9A441"/>` },
  // ของถือ
  umbrella: { slot: 'side', name: T('ร่มกระดาษ', 'Paper umbrella', '油纸伞'), svg: `<g transform="translate(7 0)"><path d="M8 90 L2 14" ${pole}/><path d="M-24 22 Q0 -18 30 16 Q16 11 3 15 Q-10 15 -24 22z" fill="#D9413A"/><path d="M3 -2 Q-8 4 -10 17 M3 -2 Q12 2 16 12" stroke="#F7B9A8" stroke-width="1.5" fill="none"/></g>` },
  balloon: { slot: 'side', name: T('ลูกโป่ง', 'Balloon', '气球'), svg: `<path d="M10 78 Q-4 55 0 32" stroke="#8C7B72" stroke-width="1.5" fill="none"/><ellipse cx="0" cy="12" rx="15" ry="18" fill="#57A8C9"/><path d="M-3 30 h6 l-3 -4z" fill="#3F86A6"/><path d="M-8 5 q2 -6 7 -7" stroke="#D5EEF7" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
  flag: { slot: 'side', name: T('ธงนำเที่ยว', 'Tour flag', '导游旗'), svg: `<path d="M8 90 L6 2" ${pole}/><path d="M6 4 L-20 12 L6 22z" fill="#F0B93A"/><path d="M6 13 L-20 12 L6 22z" fill="#D99A22"/>` },
  paddle: { slot: 'side', name: T('ไม้พาย', 'Paddle', '船桨'), svg: `<path d="M10 92 L2 26" stroke="#A8703F" stroke-width="3.6" stroke-linecap="round"/><path d="M3 32 Q-9 22 -5 2 Q0 -7 6 1 Q11 18 3 32z" fill="#C98B52"/><path d="M1 2 L2 26" stroke="#A8703F" stroke-width="1.4"/>` },
};
export const PART_IDS = Object.keys(PARTS);

/** ภาพย่อของชิ้นส่วนเดียว (ลายบนตัววางบนสีดินให้มองเห็น, bare = เฉพาะรูปทรง) */
export const partSvg = (id, size = 48, bare = false) => `<svg class="part" width="${size}" height="${size}" viewBox="${BOX[PARTS[id].slot]}" aria-hidden="true">${PARTS[id].slot === 'body' && !bare ? '<path d="M15 64 h70 q-2 30 -35 32 q-33 -2 -35 -32z" fill="#B5532A"/>' : ''}${PARTS[id].svg}</svg>`;

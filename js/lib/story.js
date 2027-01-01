// เนื้อเรื่องเกม "ภารกิจช่วยน้องโอ่งอ่าง"
// ระหว่างทางน้องจะมีปัญหา (ขาร้าว หิว ร้อน หลงทาง …) และของที่แก้ปัญหาได้จะหาได้ที่จุดถัดไป
// เป็นเรื่องแต่งของตัวการ์ตูนเท่านั้น ไม่ได้อ้างข้อเท็จจริงของสถานที่
import { tl } from '../i18n/index.js';
import { store } from '../data/store.js';
import { allDone } from './quest.js';

const T = (th, en, zh) => ({ th, en, zh });

// ของที่เก็บได้ แยกตามประเภทสถานที่
export const ITEMS = {
  clay: { ic: 'clay-lump', need: 'crack', name: T('ดินเหนียวเนื้อเนียน', 'smooth clay', '细腻陶土'),
    found: T('ที่นี่คือถิ่นของดินเผา ได้ดินเหนียวเนื้อเนียนมาก้อนนึงแล้ว', 'This is pottery country. You picked up a lump of smooth clay.', '这里是陶器之乡，你拿到了一块细腻的陶土。'),
    fix: T('ปะดินเหนียวตรงรอยร้าว ลูบ ๆ จนเรียบ… หายสนิทเหมือนใหม่! น้องกระโดดได้อีกแล้ว', 'A dab of clay on the crack, smooth it out… good as new! Ong-Ang can hop again.', '把陶土抹在裂缝上，抹平……完好如初！小翁昂又能蹦蹦跳跳了。') },
  snack: { ic: 'candy', need: 'hungry', name: T('ขนมหวาน', 'a sweet treat', '甜点'),
    found: T('กลิ่นหอม ๆ ลอยมาเลย ได้ขนมอร่อย ๆ มาฝากน้องแล้ว', 'Something smells lovely. You got a tasty treat for Ong-Ang.', '香味飘来，你给小翁昂带了好吃的点心。'),
    fix: T('งั่ม ๆ อร่อยมาก! น้องอิ่มแปล้ มีแรงเดินต่อแล้ว', 'Nom nom! Ong-Ang is full and ready to go.', '好吃！小翁昂吃饱了，又有力气了。') },
  lotus: { ic: 'flower-2', need: 'scared', name: T('ดอกบัว', 'a lotus flower', '莲花'),
    found: T('ในวัดเงียบสงบ ลมพัดเบา ๆ ได้ดอกบัวสวย ๆ มาให้น้องถือไว้', 'The temple grounds are calm and quiet. You found a lovely lotus for Ong-Ang to hold.', '寺院宁静祥和，你给小翁昂带来一朵美丽的莲花。'),
    fix: T('น้องหายใจลึก ๆ ใจสงบลง หายกลัวแล้ว', 'Ong-Ang takes a deep breath and calms down. No more fear.', '小翁昂深呼吸，心静下来，不怕了。') },
  breeze: { ic: 'wind', need: 'hot', name: T('ลมเย็นริมน้ำ', 'a cool river breeze', '河边凉风'),
    found: T('ลมจากแม่น้ำพัดมาเย็นสบาย เก็บใส่ขวดไว้ให้น้องหนึ่งขวด', 'A cool breeze blows off the river. You caught a bottle of it for Ong-Ang.', '河风清凉，你给小翁昂装了一瓶凉风。'),
    fix: T('ฟู่ว… เย็นชื่นใจ น้องหายร้อนแล้ว', 'Ahh… so refreshing. Ong-Ang has cooled down.', '呼……好凉快，小翁昂不热了。') },
  map: { ic: 'map', need: 'lost', name: T('แผนที่วาดมือ', 'a hand-drawn map', '手绘地图'),
    found: T('จำทางแถวนี้ไว้ แล้ววาดเป็นแผนที่เล็ก ๆ ให้น้องหนึ่งแผ่น', 'You noted the lanes around here and drew Ong-Ang a little map.', '你记下了这里的小路，给小翁昂画了一张小地图。'),
    fix: T('มีแผนที่แล้ว น้องไม่หลงอีกแน่นอน', 'With a map in hand, Ong-Ang won\'t get lost again.', '有了地图，小翁昂再也不会迷路了。') },
  photo: { ic: 'camera', need: 'lonely', name: T('รูปความทรงจำ', 'a memory photo', '回忆照片'),
    found: T('ตรงนี้สวยมาก ถ่ายรูปเก็บไว้ให้น้องหนึ่งใบ (ถ่ายจริงด้วยก็ได้นะ)', 'It\'s lovely here. Snap a photo for Ong-Ang (go on, take a real one too).', '这里很美，给小翁昂拍一张照片吧（也可以真的拍一张）。'),
    fix: T('รูปสวยมาก! น้องยิ้มแก้มปริ เก็บใส่กระเป๋าไว้อวดเพื่อน', 'What a photo! Ong-Ang is all smiles and tucks it away to show friends.', '照片真美！小翁昂笑开了花，收好准备给朋友看。') },
  star: { ic: 'star', need: 'tired', name: T('ดาวกำลังใจ', 'a star of courage', '勇气之星'),
    found: T('พักตรงนี้สักครู่ เก็บดาวกำลังใจไว้ให้น้องหนึ่งดวง', 'You rested here a moment and saved a star of courage for Ong-Ang.', '在这里歇一会儿，给小翁昂收集了一颗勇气之星。'),
    fix: T('ได้กำลังใจเต็มเปี่ยม น้องกลับมาสดใสแล้ว', 'Full of courage again, Ong-Ang is back to bright and bouncy.', '勇气满满，小翁昂又精神起来了。') },
};

const CAT_ITEM = {
  pottery: 'clay', workshop: 'clay', restaurant: 'snack', cafe: 'snack', temple: 'lotus', pier: 'breeze',
  village: 'map', checkin: 'photo', viewpoint: 'photo', attraction: 'photo',
};
export const itemFor = (place) => CAT_ITEM[place?.category] || 'star';

// ปัญหาของน้อง ({p} = จุดถัดไป) มีหลายแบบจะได้ไม่ซ้ำ
const PROBLEMS = {
  crack: [
    T('โอ๊ย! น้องโอ่งอ่างสะดุดก้อนหิน ขาร้าวเป็นทางเลย ต้องหาดินเหนียวมาปะ ไปที่ {p} กัน', 'Ouch! Ong-Ang tripped on a stone and cracked a foot. We need clay to patch it. Let\'s go to {p}.', '哎哟！小翁昂被石头绊倒，脚裂了。得找陶土来补，去{p}吧。'),
    T('แย่แล้ว ปากโอ่งของน้องบิ่นไปนิดนึง รีบไปหาดินเหนียวที่ {p} ก่อนจะร้าวลามนะ', 'Oh no, Ong-Ang chipped the rim. Hurry to {p} for clay before the crack spreads.', '糟了，小翁昂的缸口磕了个小口。赶快去{p}找陶土，别让裂缝变大。'),
  ],
  hungry: [
    T('จ๊อก ๆ… ท้องน้องร้องดังมาก เดินไม่ไหวแล้ว ไปหาของกินที่ {p} กัน', 'Grrrumble… Ong-Ang\'s tummy is so loud it can\'t walk on. Let\'s find food at {p}.', '咕噜噜……小翁昂肚子饿得走不动了，去{p}找吃的吧。'),
    T('น้องได้กลิ่นหอม ๆ ลอยมาแต่ไกล อยากชิมจนน้ำลายไหล ไปที่ {p} กัน', 'Ong-Ang smells something delicious from afar and is drooling. Off to {p}!', '小翁昂远远闻到香味，口水都流出来了，去{p}吧！'),
  ],
  scared: [
    T('ฟ้าร้องดังครืน น้องโอ่งอ่างตกใจตัวสั่น ไปหาที่สงบใจที่ {p} กัน', 'A clap of thunder! Ong-Ang is trembling. Let\'s find some calm at {p}.', '一声雷响，小翁昂吓得发抖。去{p}找个安静的地方吧。'),
    T('เมื่อคืนน้องฝันร้าย ยังใจไม่ค่อยดี ไปหาความสงบที่ {p} กันนะ', 'Ong-Ang had a bad dream last night and still feels uneasy. Let\'s find peace at {p}.', '小翁昂昨晚做了噩梦，心里还不踏实。去{p}静一静吧。'),
  ],
  hot: [
    T('แดดร้อนจัด น้องโอ่งอ่างตัวร้อนจี๋ เหงื่อแตก ไปหาลมเย็นที่ {p} กัน', 'The sun is blazing and Ong-Ang is overheating. Let\'s catch a cool breeze at {p}.', '太阳好晒，小翁昂热得冒汗。去{p}吹吹凉风吧。'),
    T('เดินมานาน น้องร้อนจนหน้าแดง ไปรับลมริมน้ำที่ {p} กัน', 'All this walking has Ong-Ang red in the face. Let\'s get some river air at {p}.', '走了好久，小翁昂热得脸都红了。去{p}吹吹河风吧。'),
  ],
  lost: [
    T('เอ๊ะ… ทางไหนนะ น้องโอ่งอ่างหลงทางซะแล้ว ไปจำทางที่ {p} กัน', 'Huh… which way? Ong-Ang is lost. Let\'s learn the way at {p}.', '咦……往哪走？小翁昂迷路了。去{p}认认路吧。'),
    T('ซอยเยอะจนน้องงง ช่วยพาไปที่ {p} แล้ววาดแผนที่ให้น้องหน่อย', 'So many lanes, Ong-Ang is confused. Take it to {p} and draw it a map.', '小巷太多，小翁昂晕了。带它去{p}，给它画张地图吧。'),
  ],
  lonely: [
    T('น้องโอ่งอ่างคิดถึงเพื่อน ๆ ที่บ้าน อยากมีรูปสวย ๆ ไว้อวด ไปถ่ายรูปที่ {p} กัน', 'Ong-Ang misses friends back home and wants a nice photo to show them. Let\'s take one at {p}.', '小翁昂想家里的朋友了，想要一张美照给他们看。去{p}拍照吧。'),
    T('น้องเหงานิดหน่อย อยากเก็บความทรงจำดี ๆ ไว้ ไปถ่ายรูปที่ {p} กัน', 'Ong-Ang feels a bit lonely and wants a happy memory. Let\'s take a photo at {p}.', '小翁昂有点孤单，想留下美好回忆。去{p}拍照吧。'),
  ],
  tired: [
    T('น้องเหนื่อยจนขาอ่อน อยากได้กำลังใจ ไปพักที่ {p} กัน', 'Ong-Ang is worn out and needs a boost. Let\'s rest at {p}.', '小翁昂累得腿软，需要打打气。去{p}歇一歇吧。'),
    T('เดินมาไกล น้องเริ่มหาวแล้ว ไปเติมพลังที่ {p} กัน', 'A long way already and Ong-Ang is yawning. Let\'s recharge at {p}.', '走了好远，小翁昂开始打哈欠了。去{p}充充电吧。'),
  ],
};

/** ข้อความปัญหาก่อนไปจุดที่ i (สลับแบบตามลำดับจุด) */
export function problemText(stops, i) {
  const p = stops[i]; if (!p) return '';
  const need = ITEMS[itemFor(p)].need;
  const list = PROBLEMS[need];
  return tl(list[i % list.length]).replace('{p}', tl(p.name).replace(/\s*[(（].*$/, ''));
}
export const needOf = (place) => ITEMS[itemFor(place)].need;

// ตัวเลือกให้เลือกช่วยน้อง: ของที่ถูก + ของหลอก 2 อย่าง (สุ่มตามตำแหน่งจุด ให้ได้ชุดเดิมทุกครั้ง)
export function choicesFor(place, i) {
  const right = itemFor(place);
  const others = Object.keys(ITEMS).filter((k) => k !== right);
  const a = others[(i * 3 + 1) % others.length], b = others[(i * 3 + 4) % others.length];
  const set = [right, a, b === a ? others[(i + 2) % others.length] : b];
  const r = i % 3; // ไม่ให้ของที่ถูกอยู่ตำแหน่งเดิมตลอด
  [set[0], set[r]] = [set[r], set[0]];
  return set;
}

// รางวัลเมื่อจบเส้นทาง: ชุดใหม่ของน้องโอ่งอ่าง
export const COSTUMES = {
  scarf: { ic: 'scarf', name: T('ผ้าพันคอนักเดินทาง', 'Traveller\'s scarf', '旅行者围巾') },
  pattern: { ic: 'flower', name: T('ลายสลักดอกไม้', 'Carved flower pattern', '雕花纹样') },
  garland: { ic: 'garland', name: T('พวงมาลัยดอกไม้', 'Flower garland', '花环') },
  helmet: { ic: 'hard-hat', name: T('หมวกปั่นจักรยาน', 'Cycling helmet', '骑行头盔') },
  hat: { ic: 'sun-hat', name: T('หมวกสานกันแดด', 'Woven sun hat', '编织遮阳帽') },
  star: { ic: 'star', name: T('เข็มกลัดดาวนักสำรวจ', 'Explorer\'s star pin', '探险家星星胸针') },
};
const ROUTE_COSTUME = { 'r-first': 'scarf', 'r-pottery': 'pattern', 'r-culture': 'garland', 'r-bike': 'helmet', 'r-quiet': 'hat' };
const THEME_COSTUME = { pottery: 'pattern', culture: 'garland', bike: 'helmet', photo: 'hat' };
export const costumeFor = (route) => ROUTE_COSTUME[route?.id] || THEME_COSTUME[route?.theme] || 'star';

/** ดาว 1-3 ตามสัดส่วนจุดที่ช่วยน้องได้ */
export const starsFor = (helped, total) => (total && helped / total >= 0.9 ? 3 : total && helped / total >= 0.5 ? 2 : 1);

/** ชุดที่ปลดล็อกแล้ว (จากเส้นทางที่ทำภารกิจจบ) */
export function closet() {
  const out = [];
  for (const id of Object.keys(allDone())) { const c = costumeFor(store.route(id) || { id }); if (!out.includes(c)) out.push(c); }
  return out;
}

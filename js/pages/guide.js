// คู่มือนักท่องเที่ยว "รู้จักเกาะเกร็ด / มาครั้งแรก" — เนื้อหาสรุปจากแหล่งสาธารณะ (ลิงก์ท้ายหน้า)
import { t, tl } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { PHOTOS } from '../data/photos.js';
import { photoCredit } from '../components/ui.js';

const T = (th, en, zh) => ({ th, en, zh });

const STEPS = [
  { ic: 'bus', title: T('1. มาที่ท่าน้ำปากเกร็ด', '1. Get to Pak Kret', '1. 前往北革'),
    body: T('นั่งรถเมล์ (เช่น สาย 166) แท็กซี่ หรือรถส่วนตัวมาที่ปากเกร็ด หรือมาทางเรือโดยสารแม่น้ำเจ้าพระยาที่ท่าปากเกร็ด (ตรวจสอบตารางเรือก่อน เพราะบางสายไม่ได้วิ่งทุกวัน)',
      'Take a bus (e.g. line 166), a taxi or drive to Pak Kret — or come by Chao Phraya river boat to the Pak Kret stop (check the timetable; not every line runs daily).',
      '乘公交（如166路）、出租车或自驾到北革；也可乘湄南河客船到北革站（请先查船班，并非每条线路每天运营）。'),
    link: '#/place/p-pier-pakkret' },
  { ic: 'ship', title: T('2. ข้ามเรือที่ท่าวัดสนามเหนือ', '2. Cross at Wat Sanam Nuea pier', '2. 在沙南努阿寺码头过河'),
    body: T('เดินไปท่าเรือวัดสนามเหนือ ลงเรือข้ามฟากไปท่าวัดปรมัยยิกาวาสบนเกาะ ใช้เวลาข้ามไม่กี่นาที',
      'Walk to Wat Sanam Nuea pier and take the cross-river ferry to Wat Paramai pier on the island — just a few minutes.',
      '步行到沙南努阿寺码头，乘渡船到岛上的波罗迈寺码头，几分钟即到。'),
    link: '#/place/p-pier-sanam' },
  { ic: 'footprints', title: T('3. เดินหรือปั่นตามเส้นทาง', '3. Walk or cycle a route', '3. 步行或骑行游览'),
    body: T('บนเกาะไม่มีรถยนต์ เดินเที่ยวรอบเกาะใช้เวลาประมาณ 2 ชั่วโมง หรือเช่าจักรยาน (ราว 40–60 บาท ตามข้อมูลจากรีวิวท่องเที่ยว) เปิดเส้นทาง "มาครั้งแรก" แล้วเดินตามได้เลย',
      'There are no cars on the island. Walking around takes about 2 hours, or rent a bike (about 40–60 baht according to travel reviews). Open the "First visit" route and follow it.',
      '岛上没有汽车。步行环岛约2小时，也可租自行车（据旅游评论约40–60泰铢）。打开“首次到访”路线跟着走即可。'),
    link: '#/route/r-first' },
];

const TIPS = [
  { ic: 'calendar', t: T('วันเสาร์–อาทิตย์คึกคัก ร้านเปิดเยอะ แต่คนแน่น · วันธรรมดาเงียบสบายกว่า แต่บางร้านปิด', 'Weekends are lively with most shops open but crowded; weekdays are calmer but some shops close.', '周末热闹、店铺多但人多；平日安静，但部分店铺不营业。') },
  { ic: 'wallet', t: T('เข้าเกาะไม่เสียค่าเข้า พกเงินสดติดตัวไว้สำหรับร้านเล็ก ๆ', 'No entry fee to the island. Carry some cash for small shops.', '上岛免费。小店建议备些现金。') },
  { ic: 'sun', t: T('อากาศร้อน พกน้ำ หมวก และร่ม ทางเดินส่วนใหญ่เป็นทางคอนกรีตแคบ ๆ', 'It’s hot — bring water, a hat and an umbrella. Most paths are narrow concrete walkways.', '天气炎热，请带水、帽子和伞。步道多为狭窄的水泥路。') },
  { ic: 'waves', t: T('ช่วงน้ำหลาก (ปลายฝน) ทางเดินบางช่วงอาจมีน้ำท่วม ดูรายงานล่าสุดในหน้า "ข่าวสาร" ก่อนไป', 'In high-water season (late rains) some paths can flood — check the latest reports on the News page before you go.', '汛期（雨季末）部分步道可能被淹，出发前请在“资讯”页查看最新报告。') },
];

const ETIQUETTE = [
  T('แต่งกายสุภาพเมื่อเข้าวัด (คลุมไหล่และเข่า) ถอดรองเท้าก่อนเข้าโบสถ์/วิหาร', 'Dress modestly in temples (cover shoulders and knees) and remove shoes before entering halls.', '进寺请着装得体（遮住肩膀和膝盖），进殿前脱鞋。'),
  T('ห้ามปีนเจดีย์หรือพระพุทธรูปเพื่อถ่ายรูป', 'Do not climb pagodas or Buddha images for photos.', '请勿攀爬佛塔或佛像拍照。'),
  T('บ้านริมทางคือบ้านของคนในชุมชน ขออนุญาตก่อนถ่ายรูปคนหรือเข้าพื้นที่ส่วนตัว', 'Houses along the path are people’s homes — ask before photographing people or entering private areas.', '路边是居民住家，拍人或进入私人区域前请先征得同意。'),
  T('ทางเดินแคบ ผู้ปั่นจักรยานให้ทางคนเดิน และใช้ความเร็วต่ำ', 'Paths are narrow: cyclists give way to walkers and ride slowly.', '步道狭窄，骑车者请礼让行人并慢行。'),
  T('ช่วยกันลดขยะ พกถุงผ้า/ขวดน้ำ ทิ้งขยะให้ถูกที่ หรือนำกลับออกไป', 'Cut waste: bring a bag and bottle, bin rubbish properly or take it with you.', '减少垃圾：自带购物袋和水瓶，垃圾分类投放或带走。'),
];

const FOOD = [
  { ic: 'utensils', t: T('ทอดมันหน่อกะลา ของกินขึ้นชื่อของเกาะ', 'Tod man nor kala — fried fish cakes with galangal shoots, the island’s signature snack', '姜花笋炸鱼饼 — 岛上招牌小吃') },
  { ic: 'soup', t: T('ข้าวแช่ อาหารมอญ ข้าวในน้ำลอยดอกไม้ กินกับเครื่องเคียง', 'Khao chae — Mon-style rice in scented cool water with side dishes', '冰镇花香水泡饭 — 孟族风味，配小菜') },
  { ic: 'coffee', t: T('ขนมไทยและเครื่องดื่มตามร้านริมทาง', 'Thai sweets and drinks along the walkway', '步道旁的泰式甜点与饮品') },
  { ic: 'amphora', t: T('ของฝาก: เครื่องปั้นดินเผาเกาะเกร็ด ทั้งชิ้นเล็กและงานแกะลาย', 'Souvenirs: Ko Kret pottery, from small pieces to carved work', '伴手礼：格叻岛陶器，从小件到雕花作品') },
];

const TRADITIONS = [
  T('สงกรานต์: แห่ข้าวแช่ และรำมอญ', 'Songkran: khao chae procession and Mon dance', '泼水节：冰镇水泡饭游行与孟族舞蹈'),
  T('ตักบาตรน้ำผึ้ง', 'Offering honey to monks (tak bat nam phueng)', '向僧侣布施蜂蜜'),
  T('ตักบาตรดอกไม้', 'Offering flowers to monks (tak bat dok mai)', '向僧侣布施鲜花'),
  T('ตักบาตรทางน้ำ', 'Alms-giving from boats on the river', '水上布施'),
];

const SOURCES = [
  ['ศิลปวัฒนธรรม: คลองลัดเกร็ด', 'https://www.silpa-mag.com/history/article_139510'],
  ['วิกิพีเดีย: เกาะเกร็ด', 'https://th.wikipedia.org/wiki/%E0%B9%80%E0%B8%81%E0%B8%B2%E0%B8%B0%E0%B9%80%E0%B8%81%E0%B8%A3%E0%B9%87%E0%B8%94'],
  ['อบต.เกาะเกร็ด: ข้อมูลหมู่บ้าน', 'https://www.kohkred-sao.go.th/public/list/data/index/menu/1168'],
  ['ศูนย์มานุษยวิทยาสิรินธร: วิกิชุมชนเกาะเกร็ด', 'https://wikicommunity.sac.or.th/community/358'],
  ['มติชน: พหุวัฒนธรรม 3 ชาติพันธุ์ของเกาะเกร็ด', 'https://www.matichon.co.th/education/news_1530943'],
  ['ไทยโพสต์: ปั้นภูมิปัญญาจากดิน', 'https://www.thaipost.net/softpower/1041373/'],
  ['Wikivoyage: Ko Kret', 'https://en.wikivoyage.org/wiki/Ko_Kret'],
  ['Wongnai: 1 day trip เกาะเกร็ด', 'https://www.wongnai.com/trips/1-day-trip-kokret'],
];

const FERRIES = [['p-pier-sanam', 'p-pier-poramai', true], ['p-pier-klangkret', 'p-pier-pafai'], ['p-pier-bangchak', 'p-pier-saothong'], ['p-pier-lopchai', 'p-pier-ongang'], ['p-pier-pakkret', null]];
const ASK = { th: 'สอบถามค่าโดยสารที่ท่าเรือ', en: 'Ask the fare at the pier', zh: '票价请在码头询问' };

const VILLAGE_IDS = ['v-latkret', 'v-salakun-nok', 'v-salakun-nai', 'v-khlongsa', 'v-thanam', 'v-saothong', 'p-ongang'];

const block = (id, ic, title, body) => `<section class="guide-block" id="${id}"><h2 class="h-sm">${icon(ic, 20)}${esc(title)}</h2>${body}</section>`;

export function render(root) {
  const villages = VILLAGE_IDS.map((id) => store.place(id)).filter(Boolean);
  const ph = PHOTOS.walkStreet;
  root.innerHTML = `
  <article class="page narrow guide">
    <header class="guide-hero">
      ${ph ? `<figure class="photo-fig"><img src="${ph.src}" alt="${esc(t('guide.title'))}" loading="lazy"><figcaption>${photoCredit(ph)}</figcaption></figure>` : ''}
      <h1>${esc(t('guide.title'))}</h1>
      <p class="lead">${esc(t('guide.sub'))}</p>
      <nav class="guide-toc" aria-label="${esc(t('guide.toc'))}">
        ${[['go', 'guide.go'], ['history', 'guide.history'], ['villages', 'guide.villages'], ['food', 'guide.food'], ['manners', 'guide.manners']]
          .map(([a, k]) => `<a class="chip" href="#/guide#${a}">${esc(t(k))}</a>`).join('')}
      </nav>
    </header>

    ${block('go', 'route', t('guide.go'), `<ol class="steps">${STEPS.map((s) => `<li class="step-card"><span class="step-card__ic">${icon(s.ic, 26)}</span>
      <div><h3>${esc(tl(s.title))}</h3><p>${esc(tl(s.body))}</p><a class="link-more" href="${s.link}">${esc(t('guide.seeOnMap'))}${icon('chevron-right', 16)}</a></div></li>`).join('')}</ol>
      <div class="action-row"><a class="btn btn--primary btn--lg" href="#/route/r-first">${icon('footprints', 20)}${esc(t('guide.startRoute'))}</a>
      <a class="btn btn--outline btn--lg" href="#/map">${icon('map', 20)}${esc(t('home.openMap'))}</a></div>
      <h3 class="h-xs" id="ferries">${icon('ship', 18)} ${esc(t('guide.crossings'))}</h3>
      <p class="small muted">${esc(t('guide.crossingsSub'))}</p>
      <div class="ferry-list">${FERRIES.map(([a, b, main]) => { const A = store.place(a); const B = b && store.place(b); if (!A) return '';
        return `<a class="ferry-row${main ? ' is-main' : ''}" href="#/place/${esc(a)}"><span class="ferry-row__ic">${icon('ship', 20)}</span>
          <span><b>${esc(tl(A.name).replace(/\s*\(.*\)$/, ''))}${B ? ` ⇄ ${esc(tl(B.name).replace(/\s*\(.*\)$/, ''))}` : ''}</b>
          <small>${icon('clock', 12)} ${esc(tl(A.hours) || '')}${A.price && tl(A.price) !== tl(ASK) ? ` · ${esc(tl(A.price))}` : ''}</small></span>${icon('chevron-right', 18)}</a>`; }).join('')}</div>
      <ul class="check-list tips">${TIPS.map((x) => `<li>${icon(x.ic, 18)}<span>${esc(tl(x.t))}</span></li>`).join('')}</ul>`)}

    ${block('history', 'landmark', t('guide.history'), `
      <p>${esc(t('guide.h1'))}</p>
      <p>${esc(t('guide.h2'))}</p>
      <p>${esc(t('guide.h3'))}</p>
      <p>${esc(t('guide.h4'))}</p>`)}

    ${block('villages', 'house', t('guide.villages'), `<p class="muted">${esc(t('guide.villagesSub'))}</p>
      <div class="village-list">${villages.map((v) => `<a class="village-card" href="#/place/${esc(v.id)}">
        <span class="village-card__no">${esc(String(v.villageNo))}</span>
        <span><b>${esc(tl(v.name).replace(/\s*[(（].*$/, ''))}</b><small>${esc(tl(v.summary))}</small></span>${icon('chevron-right', 18)}</a>`).join('')}</div>`)}

    ${block('food', 'utensils', t('guide.food'), `<ul class="check-list">${FOOD.map((x) => `<li>${icon(x.ic, 18)}<span>${esc(tl(x.t))}</span></li>`).join('')}</ul>
      <h3 class="h-xs">${esc(t('guide.traditions'))}</h3>
      <ul class="bullets">${TRADITIONS.map((x) => `<li>${esc(tl(x))}</li>`).join('')}</ul>
      <p class="small muted">${esc(t('guide.tradNote'))}</p>`)}

    ${block('manners', 'hand-heart', t('guide.manners'), `<ul class="check-list">${ETIQUETTE.map((x) => `<li>${icon('check', 18)}<span>${esc(tl(x))}</span></li>`).join('')}</ul>`)}

    ${block('help', 'phone', t('guide.help'), `<ul class="plain help-list">
      <li><a href="tel:1669">${icon('phone', 16)}1669</a> ${esc(t('guide.ems'))}</li>
      <li><a href="tel:1155">${icon('phone', 16)}1155</a> ${esc(t('guide.touristPolice'))}</li>
      <li><a href="tel:191">${icon('phone', 16)}191</a> ${esc(t('guide.police'))}</li>
      <li><a href="#/place/h-pakkret">${icon('cross', 16)}${esc(t('guide.hospital'))}</a></li>
      <li><a href="#/place/o-sao">${icon('building-2', 16)}${esc(t('cat.office'))}</a></li></ul>
      <h3 class="h-xs">${esc(t('guide.islandHealth'))}</h3>
      <ul class="bullets"><li>${esc(t('guide.rpsSalakun'))} <a href="tel:029608191">02-960-8191</a></li><li>${esc(t('guide.rpsSaothong'))}</li></ul>
      <p class="small muted">${esc(t('guide.rpsNote'))} <a href="https://www.kohkred-sao.go.th/public/list_upload/backend/list_710/files_1789_1.pdf" target="_blank" rel="noopener">${esc(t('guide.rpsSrc'))}</a></p>`)}

    <section class="meta">
      <p>${icon('file-text', 14)} <b>${esc(t('place.links'))}:</b> ${SOURCES.map(([l, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(l)}</a>`).join(' · ')}</p>
      <p class="small muted">${esc(t('guide.disclaimer'))} · <a href="#/about">${esc(t('nav.about'))}</a></p>
    </section>
  </article>`;
}

import { t, tl, fmtDate, getLang } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { activeFloods } from '../lib/reports.js';
import { routeCard } from './explore.js';
import { placeCard, sectionHead, photoCredit } from '../components/ui.js';
import { PHOTOS } from '../data/photos.js';
import { mascotSvg } from '../components/mascot.js';
import { getFloodLevel } from '../data/categories.js';
import { events, eventCard } from '../lib/events.js';

const GALLERY = [
  ['mutao', ['เจดีย์มุเตา', 'Mutao Pagoda', '慕道塔']],
  ['pottery', ['เครื่องปั้นดินเผาแกะลาย', 'Carved pottery', '雕花陶器']],
  ['dessert', ['ขนมไทย', 'Thai sweets', '泰式甜点']],
  ['walkStreet', ['ทางเดินบนเกาะ', 'Island walkway', '岛上步道']],
  ['poramaiCloister', ['ระเบียงคด วัดปรมัยยิกาวาส', 'Cloister, Wat Paramai', '波罗迈寺回廊']],
  ['alley', ['ตรอกร้านค้า', 'Shop alley', '商铺小巷']],
  ['potterySale', ['ร้านเครื่องปั้น', 'Pottery stall', '陶器摊']],
  ['market', ['ร้านขนมและของฝาก', 'Snacks & souvenirs', '小吃与纪念品']],
  ['chimphli2', ['วัดฉิมพลีสุทธาวาส', 'Wat Chimphli Sutthawat', '钦披素塔瓦寺']],
];
const LANG_IDX = { th: 0, en: 1, zh: 2 };
const gallery = () => `<div class="gallery" role="list">${GALLERY.filter(([k]) => PHOTOS[k]).map(([k, cap]) => {
  const ph = PHOTOS[k]; const c = cap[LANG_IDX[getLang()] ?? 0] || cap[0];
  return `<figure class="gallery__item" role="listitem"><img src="${ph.src}" alt="${esc(c)}" loading="lazy"><figcaption><b>${esc(c)}</b><small>${photoCredit(ph)}</small></figcaption></figure>`;
}).join('')}</div>`;

// ภาพประกอบ (วาดเอง) แทนภาพถ่าย จนกว่าจะได้ภาพที่ได้รับอนุญาตจากชุมชน
export const heroArt = () => `<svg class="hero__art" viewBox="0 0 640 360" role="img" aria-label="ภาพประกอบ: เจดีย์ริมน้ำ เรือ และโอ่งดินเผา" preserveAspectRatio="xMidYMax slice">
  <rect width="640" height="360" fill="#F6E7D3"/>
  <circle cx="520" cy="80" r="42" fill="#F2C38B"/>
  <path d="M0 210 q80 -30 160 -10 t170 -6 t160 4 t150 -12 v60 h-640z" fill="#7FA66A"/>
  <path d="M0 230 q90 -18 180 -4 t200 0 t260 -6 v140 h-640z" fill="#4F8A5B"/>
  <g transform="translate(468 112) rotate(-7)">
    <rect x="-6" y="-48" width="12" height="20" fill="#EDE3D2"/>
    <path d="M-20 -28 h40 l-6 30 h-28z" fill="#FBF6EE"/>
    <path d="M-30 2 h60 l-8 40 h-44z" fill="#FBF6EE"/>
    <path d="M-36 42 h72 v14 h-72z" fill="#E8DCC8"/>
    <path d="M0 -70 l5 22 h-10z" fill="#D9A441"/>
  </g>
  <rect x="0" y="262" width="640" height="98" fill="#5B9BC4"/>
  <path d="M0 280 q40 -6 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0" stroke="#9CC6E0" stroke-width="3" fill="none"/>
  <path d="M30 316 q40 -6 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0" stroke="#9CC6E0" stroke-width="3" fill="none" opacity=".7"/>
  <g transform="translate(210 286)">
    <path d="M-70 0 h140 q-10 22 -30 22 h-80 q-20 0 -30 -22z" fill="#7C4A2D"/>
    <path d="M-40 -26 h70 v26 h-70z" fill="#E8DCC8"/><path d="M-46 -30 h82 l-6 6 h-70z" fill="#B5532A"/>
  </g>
  <g transform="translate(96 226)">
    <path d="M-26 -50 h52 v6 c18 8 28 24 28 40 c0 22 -24 34 -54 34 s-54 -12 -54 -34 c0 -16 10 -32 28 -40z" fill="#B5532A"/>
    <path d="M-48 -6 q48 14 96 0" stroke="#E7B48F" stroke-width="3" fill="none"/>
  </g>
  <g transform="translate(160 240)">
    <path d="M-16 -32 h32 v4 c12 6 18 16 18 26 c0 14 -16 22 -34 22 s-34 -8 -34 -22 c0 -10 6 -20 18 -26z" fill="#9A4523"/>
    <path d="M-30 -2 q30 9 60 0" stroke="#E7B48F" stroke-width="2" fill="none"/>
  </g>
</svg>`;

const actItems = [
  { k: 'home.act.temple', ic: 'church', href: '#/map?cat=temple', tone: 'peach' },
  { k: 'home.act.pottery', ic: 'amphora', href: '#/map?cat=pottery,workshop', tone: 'butter' },
  { k: 'home.act.food', ic: 'utensils', href: '#/map?cat=restaurant,cafe', tone: 'pink' },
  { k: 'home.act.bike', ic: 'bike', href: '#/route/r-bike', tone: 'mint' },
  { k: 'home.act.photo', ic: 'camera', href: '#/map?cat=checkin,viewpoint', tone: 'sky' },
  { k: 'home.act.community', ic: 'house', href: '#/map?cat=village', tone: 'lilac' },
];

const scroller = (items) => items.length
  ? `<div class="h-scroll" role="list">${items.map((p) => `<div role="listitem">${placeCard(p)}</div>`).join('')}</div>`
  : `<p class="muted">${esc(t('c.empty'))}</p>`;

// แสดงบนหน้าแรกเฉพาะเรื่องเร่งด่วนที่กระทบการเดินทาง (ประกาศเตือน / น้ำท่วมระดับส้ม-แดง)
function urgentBanner() {
  const warnNews = store.news().filter((n) => n.level === 'warning');
  const bad = activeFloods().filter((f) => getFloodLevel(f.level).n >= 3);
  if (!warnNews.length && !bad.length) return '';
  const text = warnNews.length ? tl(warnNews[0].title) : t('home.floodAlert', { n: bad.length });
  return `<a class="urgent" href="#/report">${icon('triangle-alert', 20)}<span><b>${esc(text)}</b><small>${esc(t('home.urgentMore'))}</small></span>${icon('chevron-right', 18)}</a>`;
}

// งานเทศกาลที่กำลังจัด หรือจะจัดภายใน 30 วัน (แสดงสูงสุด 2 งาน)
function homeEvents() {
  const lim = new Date(Date.now() + (7 + 30 * 24) * 3600e3).toISOString().slice(0, 10);
  const list = events().filter((e) => e.startDate <= lim).slice(0, 2);
  return list.length ? `<section>${sectionHead(t('ev.title'), '#/report#events')}<div class="event-list">${list.map(eventCard).join('')}</div></section>` : '';
}

export function render(root) {
  const places = store.places().filter((p) => p.published !== false);
  const notVillage = (p) => p.category !== 'village';
  const featured = places.filter((p) => p.featured && notVillage(p) && p.category !== 'pier');
  const gems = places.filter((p) => p.hiddenGem && notVillage(p) && p.category !== 'pier').sort((a, b) => (a.popularity || 2) - (b.popularity || 2));
  const eats = places.filter((p) => ['shop', 'pottery', 'restaurant', 'cafe'].includes(p.category))
    .sort((a, b) => (a.popularity || 2) - (b.popularity || 2)); // ร้านที่คนไปน้อยขึ้นก่อน
  const villages = places.filter((p) => p.category === 'village' && p.villageNo).sort((a, b) => a.villageNo - b.villageNo);
  const routes = store.routes().filter((r) => r.published !== false).slice(0, 4);

  root.innerHTML = `
  <section class="hero">
    ${PHOTOS.mutao ? `<figure class="hero__art hero__photo"><img src="${PHOTOS.mutao.src}" alt="${esc(t('home.heroAlt'))}" fetchpriority="high"><figcaption>${photoCredit(PHOTOS.mutao)}</figcaption></figure>` : heroArt()}
    <div class="hero__content">
      <h1>${esc(t('home.heroTitle'))}</h1>
      <p class="hero__sub">${esc(t('home.heroSub'))}</p>
      <form class="search-box" role="search" id="home-search">
        <label class="sr-only" for="hs">${esc(t('c.search'))}</label>
        ${icon('search', 20)}
        <input id="hs" name="q" type="search" placeholder="${esc(t('home.searchPh'))}" autocomplete="off" enterkeyhint="search">
        <button class="btn btn--primary" type="submit">${esc(t('c.search'))}</button>
      </form>
      <div class="hero__ctas">
        <a class="btn btn--primary btn--lg" href="#/map">${icon('map', 20)}${esc(t('home.openMap'))}</a>
        <a class="btn btn--soft btn--lg" href="#/guide">${icon('book-open', 20)}${esc(t('home.firstBtn'))}</a>
      </div>
    </div>
  </section>

  <div class="page">
    ${urgentBanner()}

    <a class="first-card" href="#/guide#go">
      <span class="first-card__ic">${icon('ship', 26)}</span>
      <span><strong>${esc(t('home.firstTitle'))}</strong><small>${esc(t('home.firstSub'))}</small></span>
      ${icon('chevron-right', 22)}
    </a>

    ${homeEvents()}

    <section>
      ${sectionHead(t('home.activities'))}
      <div class="act-grid">${actItems.map((a) => `<a class="act-tile tone-${a.tone}" href="${a.href}"><span class="act-tile__ic">${icon(a.ic, 26)}</span><span>${esc(t(a.k))}</span></a>`).join('')}</div>
    </section>

    <section>${sectionHead(t('home.featured'), '#/map', t('home.featuredSub'))}${scroller(featured)}</section>

    <section>
      ${sectionHead(t('home.routes'), '#/explore#routes', t('home.routesSub'))}
      <div class="route-list">${routes.map(routeCard).join('')}</div>
    </section>

    <section>
      ${sectionHead(t('home.villages'), '#/guide#villages')}
      <div class="village-strip">${villages.map((v) => `<a class="village-chip" href="#/place/${esc(v.id)}"><span class="village-card__no">${esc(String(v.villageNo))}</span>${esc(tl(v.name).replace(/\s*[(（].*$/, ''))}</a>`).join('')}</div>
    </section>

    <section>${sectionHead(t('home.shops'), '#/map?cat=shop,pottery,restaurant,cafe', t('home.shopsSub'))}${scroller(eats)}</section>

    <section aria-labelledby="gems-h">
      ${sectionHead(t('home.hidden'), '#/explore#hidden', t('home.hiddenSub'))}
      ${scroller(gems)}
    </section>

    <section>${sectionHead(t('home.gallery'))}${gallery()}</section>

    <section class="resp">
      <div class="resp__text">
        <h2>${esc(t('home.responsible'))}</h2>
        <ul class="check-list">${['home.resp1', 'home.resp2', 'home.resp3', 'home.resp4'].map((k) => `<li>${icon('leaf', 18)}${esc(t(k))}</li>`).join('')}</ul>
      </div>
    </section>

    <section class="voice-cta">
      ${mascotSvg(72, 'wow')}
      <div><h2>${esc(t('home.voiceCta'))}</h2>
      <a class="btn btn--primary" href="#/voice">${icon('message-circle', 18)}${esc(t('home.voiceBtn'))}</a></div>
    </section>

    <a class="fb-cta" href="#/feedback?from=home">${icon('message-square-heart', 26)}
      <span><b>${esc(t('fb.ctaTitle'))}</b><small>${esc(t('fb.ctaSub'))}</small></span>${icon('chevron-right', 18)}</a>

    <p class="proto-note">${icon('info', 14)} ${esc(t('home.prototypeNote'))} · <a href="#/about">${esc(t('nav.about'))}</a></p>
  </div>`;

  root.querySelector('#home-search').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = new FormData(e.target).get('q').trim();
    location.hash = q ? `#/map?q=${encodeURIComponent(q)}` : '#/map';
  });
}

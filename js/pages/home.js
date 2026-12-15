import { t, tl } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc, on } from '../lib/dom.js';
import { getCategory } from '../data/categories.js';
import { icon } from '../lib/icons.js';
import { activeFloods } from '../lib/reports.js';
import { routeCard } from './explore.js';
import { placeThumb, photoCredit } from '../components/ui.js';
import { getFloodLevel } from '../data/categories.js';
import { events, eventCard } from '../lib/events.js';
import { villages, placesByVillage } from '../lib/villages.js';
import { PHOTOS } from '../data/photos.js';
import { heroSlider, mountHeroSlider } from '../components/heroSlider.js';

const quick = [
  { k: 'home.act.temple', ic: 'church', href: '#/map?cat=temple' },
  { k: 'home.act.pottery', ic: 'amphora', href: '#/map?cat=pottery,workshop' },
  { k: 'home.act.food', ic: 'utensils', href: '#/map?cat=restaurant,cafe' },
  { k: 'home.act.photo', ic: 'camera', href: '#/map?cat=checkin,viewpoint' },
  { k: 'home.act.pier', ic: 'ship', href: '#/map?cat=pier' },
];

// หัวข้อกลางหน้า มีเส้นบาง ๆ สองข้าง
export const secTitle = (title, link) => `<div class="sec-title"><h2>${esc(title)}</h2>${link ? `<a class="sec-title__more" href="${link}">${esc(t('c.seeAll'))}${icon('arrow-right', 15)}</a>` : ''}</div>`;

// การ์ดรูปเป็นหลัก (แบบแถบผลงานเด่น)
const photoCard = (p) => `<a class="pcard" href="#/place/${esc(p.id)}" role="listitem"><span class="pcard__img">${placeThumb(p)}</span>
  <span class="pcard__txt"><b>${esc(tl(p.name).replace(/\s*[(（].*$/, ''))}</b><small>${esc(t('cat.' + getCategory(p.category).id))}</small></span></a>`;

const scroller = (items) => items.length
  ? `<div class="p-scroll-wrap"><div class="p-scroll" role="list">${items.map(photoCard).join('')}</div>
     <button type="button" class="circle-btn p-scroll__next" aria-label="${esc(t('home.next'))}">${icon('arrow-right', 20)}</button></div>`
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
  return list.length ? `<section>${secTitle(t('ev.title'), '#/report#events')}<div class="event-list">${list.map(eventCard).join('')}</div></section>` : '';
}

// เที่ยวตามหมู่บ้าน: กดหมู่ไหน ดูว่ามีอะไรน่าสนใจบ้าง
function villageSection() {
  const vs = villages();
  if (!vs.length) return '';
  const by = placesByVillage();
  return `<section>${secTitle(t('home.villages'))}
    <div class="vgrid">${vs.map((v) => `<a class="vtile" href="#/place/${esc(v.id)}">
      <span class="vtile__no">${esc(String(v.villageNo))}</span>
      <span class="vtile__txt"><b>${esc(tl(v.name).replace(/\s*[(（].*$/, ''))}</b><small>${esc(t('home.villageCount', { n: by[v.id]?.length || 0 }))}</small></span></a>`).join('')}</div>
  </section>`;
}

const hasPic = (p) => !!(p.photos?.length || (p.photoKey && PHOTOS[p.photoKey]));

export function render(root) {
  const places = store.places().filter((p) => p.published !== false);
  // น่าสนใจ: ที่แนะนำขึ้นก่อน ตามด้วยวัด จุดถ่ายรูป ร้านเครื่องปั้น ร้านอาหาร คาเฟ่ ฯลฯ (ไม่รวมท่าเรือ/บริการ)
  const FUN = ['temple', 'attraction', 'checkin', 'viewpoint', 'pottery', 'workshop', 'shop', 'restaurant', 'cafe', 'stay'];
  const featured = places.filter((p) => FUN.includes(p.category))
    .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (hasPic(b) ? 1 : 0) - (hasPic(a) ? 1 : 0) || (b.popularity || 2) - (a.popularity || 2) || FUN.indexOf(a.category) - FUN.indexOf(b.category))
    .slice(0, 16);
  const routes = store.routes().filter((r) => r.published !== false).slice(0, 3);

  const big = PHOTOS.potterySale || PHOTOS.pottery, small = PHOTOS.dessert, band = PHOTOS.chimphli2 || PHOTOS.riverside;
  root.innerHTML = `
  <section class="hero2">
    <div class="hero2__media">${heroSlider()}</div>
    <div class="hero2__content">
      <p class="eyebrow">${esc(t('home.eyebrow'))}</p>
      <h1 class="display">${esc(t('home.h1a'))} <em class="script">${esc(t('home.h1b'))}</em></h1>
      <p class="hero2__sub">${esc(t('home.heroSub'))}</p>
      <div class="hero2__ctas">
        <a class="btn btn--primary btn--lg" href="#/map">${esc(t('home.openMap'))}${icon('arrow-right', 18)}</a>
        <a class="circle-link" href="#/guide#go"><span class="circle-btn">${icon('ship', 20)}</span>${esc(t('home.howGet'))}</a>
      </div>
      <form class="search-box" role="search" id="home-search">
        <label class="sr-only" for="hs">${esc(t('c.search'))}</label>
        ${icon('search', 20)}
        <input id="hs" name="q" type="search" placeholder="${esc(t('home.searchPh'))}" autocomplete="off" enterkeyhint="search">
      </form>
      <nav class="quick" aria-label="${esc(t('home.activities'))}">${quick.map((a) => `<a href="${a.href}">${icon(a.ic, 18)}<span>${esc(t(a.k))}</span></a>`).join('')}</nav>
    </div>
  </section>

  <div class="page home2">
    ${urgentBanner()}

    <section class="about2">
      <div class="about2__pics">
        ${big ? `<figure class="about2__big"><img src="${big.src}" alt="" loading="lazy"><figcaption>${photoCredit(big)}</figcaption></figure>` : ''}
        ${small ? `<figure class="about2__small"><img src="${small.src}" alt="" loading="lazy"><figcaption>${photoCredit(small)}</figcaption></figure>` : ''}
      </div>
      <div class="about2__txt">
        <p class="eyebrow">${esc(t('home.aboutEyebrow'))}</p>
        <h2 class="display-sm">${esc(t('home.aboutTitle'))}</h2>
        <p>${esc(t('home.aboutBody'))}</p>
        <a class="link-arrow" href="#/guide">${esc(t('home.aboutMore'))}${icon('arrow-right', 16)}</a>
        <span class="about2__deco" aria-hidden="true">${icon('amphora', 120)}</span>
      </div>
    </section>

    ${homeEvents()}

    <section>${secTitle(t('home.featured'), '#/map')}${scroller(featured)}</section>

    ${villageSection()}

    <section>
      ${secTitle(t('home.routes'), '#/explore#routes')}
      <div class="route-list">${routes.map(routeCard).join('')}</div>
    </section>
  </div>

  <section class="quote-band">
    ${band ? `<img src="${band.src}" alt="" loading="lazy">` : ''}
    <blockquote><span class="quote-band__mark" aria-hidden="true">“</span><p class="script">${esc(t('home.quote'))}</p></blockquote>
    ${band ? `<small class="quote-band__credit">${photoCredit(band)}</small>` : ''}
  </section>
  <footer class="home-foot">
    <a href="#/about">${esc(t('nav.about'))}</a>
    <p>${esc(t('home.prototypeNote'))}</p>
  </footer>`;

  mountHeroSlider(root);
  root.querySelector('#home-search').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = new FormData(e.target).get('q').trim();
    location.hash = q ? `#/map?q=${encodeURIComponent(q)}` : '#/map';
  });
  // ปุ่มลูกศรเลื่อนแถบรูป (ถึงท้ายแล้ววนกลับต้น)
  on(root, 'click', '.p-scroll__next', (e, b) => {
    const sc = b.parentElement.querySelector('.p-scroll');
    const end = sc.scrollLeft + sc.clientWidth >= sc.scrollWidth - 8;
    sc.scrollTo({ left: end ? 0 : sc.scrollLeft + sc.clientWidth * 0.8, behavior: 'smooth' });
  });
}

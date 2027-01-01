import { t, tl } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { activeFloods } from '../lib/reports.js';
import { routeCard } from './explore.js';
import { placeCard, sectionHead } from '../components/ui.js';
import { getFloodLevel } from '../data/categories.js';
import { events, eventCard } from '../lib/events.js';
import { villages, placesByVillage } from '../lib/villages.js';
import { heroSlider, mountHeroSlider } from '../components/heroSlider.js';
import { river } from '../components/river.js';

const quick = [
  { k: 'home.act.temple', ic: 'church', href: '#/map?cat=temple' },
  { k: 'home.act.pottery', ic: 'amphora', href: '#/map?cat=pottery,workshop' },
  { k: 'home.act.food', ic: 'utensils', href: '#/map?cat=restaurant,cafe' },
  { k: 'home.act.photo', ic: 'camera', href: '#/map?cat=checkin,viewpoint' },
  { k: 'home.act.pier', ic: 'ship', href: '#/map?cat=pier' },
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
  return `<a class="urgent" href="#/report">${icon('triangle-alert', 20)}<span><b>${esc(text)}</b></span>${icon('chevron-right', 18)}</a>`;
}

// งานเทศกาลที่กำลังจัด หรือจะจัดภายใน 30 วัน (แสดงสูงสุด 2 งาน)
function homeEvents() {
  const lim = new Date(Date.now() + (7 + 30 * 24) * 3600e3).toISOString().slice(0, 10);
  const list = events().filter((e) => e.startDate <= lim).slice(0, 2);
  return list.length ? `<section>${sectionHead(t('ev.title'), '#/report#events')}<div class="event-list">${list.map(eventCard).join('')}</div></section>` : '';
}

// เที่ยวตามหมู่บ้าน: กดหมู่ไหน ดูว่ามีอะไรน่าสนใจบ้าง
function villageSection() {
  const vs = villages();
  if (!vs.length) return '';
  const by = placesByVillage();
  return `<section>${sectionHead(t('home.villages'))}
    <div class="vgrid">${vs.map((v) => `<a class="vtile" href="#/place/${esc(v.id)}">
      <span class="vtile__no">${esc(String(v.villageNo))}</span>
      <span class="vtile__txt"><b>${esc(tl(v.name).replace(/\s*[(（].*$/, ''))}</b><small>${esc(t('home.villageCount', { n: by[v.id]?.length || 0 }))}</small></span></a>`).join('')}
      <a class="vtile" href="#/map"><span class="vtile__no">${icon('map', 18)}</span><span class="vtile__txt"><b>${esc(t('home.wholeIsland'))}</b><small>${esc(t('home.villageCount', { n: store.places().filter((p) => p.published !== false).length }))}</small></span></a></div>
  </section>`;
}

export function render(root) {
  const places = store.places().filter((p) => p.published !== false);
  // น่าสนใจ: ที่แนะนำขึ้นก่อน ตามด้วยวัด จุดถ่ายรูป ร้านเครื่องปั้น ร้านอาหาร คาเฟ่ ฯลฯ (ไม่รวมท่าเรือ/บริการ)
  const FUN = ['temple', 'attraction', 'checkin', 'viewpoint', 'pottery', 'workshop', 'shop', 'restaurant', 'cafe', 'stay'];
  const featured = places.filter((p) => FUN.includes(p.category))
    .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.popularity || 2) - (a.popularity || 2) || FUN.indexOf(a.category) - FUN.indexOf(b.category))
    .slice(0, 16);
  const routes = store.routes().filter((r) => r.published !== false).slice(0, 3);

  const allRoutes = store.routes().filter((r) => r.published !== false);
  const tab = (id, label, on) => `<button type="button" role="tab" id="tab-${id}" aria-controls="pane-${id}" aria-selected="${!!on}" ${on ? '' : 'tabindex="-1"'}>${esc(label)}</button>`;
  const go = (ic, label) => `<button class="btn btn--primary" type="submit">${icon(ic, 18)}${esc(label)}</button>`;

  root.innerHTML = `
  ${river({ say: t('ong.hi'), href: '#/ong', size: 132, top: `<h1>${esc(t('home.heroTitle'))}</h1><p>${esc(t('home.heroSub'))}</p>` })}
  <div class="desk">
    <div class="folder">
      <div class="folder__tabs" role="tablist">${tab('ong', t('mascot.name'), true)}${tab('find', t('c.search'))}${tab('plan', t('explore.generate'))}</div>
      <form class="folder__pane" role="tabpanel" id="pane-ong" aria-labelledby="tab-ong">
        <label for="f-route">${esc(t('ong.pick'))}</label>
        <div class="folder__row"><select id="f-route">${allRoutes.map((r) => `<option value="${esc(r.id)}">${esc(tl(r.name))}</option>`).join('')}</select></div>
        ${go('flag', t('ong.goWith'))}</form>
      <form class="folder__pane" role="tabpanel" id="pane-find" aria-labelledby="tab-find" hidden>
        <label for="f-q">${esc(t('home.findQ'))}</label>
        <div class="folder__row"><input id="f-q" type="search" placeholder="${esc(t('home.searchPh'))}" autocomplete="off" enterkeyhint="search"></div>
        ${go('search', t('c.search'))}</form>
      <form class="folder__pane" role="tabpanel" id="pane-plan" aria-labelledby="tab-plan" hidden>
        <label for="f-min">${esc(t('home.planQ'))}</label>
        <div class="folder__row"><select id="f-min">${[60, 180, 420].map((m) => `<option value="${m}" ${m === 180 ? 'selected' : ''}>${esc(t('explore.d' + m))}</option>`).join('')}</select>
          <select id="f-like" aria-label="${esc(t('explore.interest'))}">${['pottery', 'food', 'culture', 'photo', 'community'].map((k) => `<option value="${k}">${esc(t('explore.i.' + k))}</option>`).join('')}</select></div>
        ${go('route', t('explore.generate'))}</form>
    </div>
    <nav class="quick" aria-label="${esc(t('home.activities'))}">${quick.map((a) => `<a href="${a.href}">${icon(a.ic, 22)}<span>${esc(t(a.k))}</span></a>`).join('')}</nav>
  </div>

  <div class="page">
    ${urgentBanner()}

    <a class="row-link" href="#/guide#go">${icon('ship', 22)}
      <span><b>${esc(t('home.firstTitle'))}</b></span>${icon('chevron-right', 20)}</a>

    ${homeEvents()}

    <section class="show">${heroSlider()}</section>

    <section>${sectionHead(t('home.featured'), '#/map')}${scroller(featured)}</section>

    ${villageSection()}

    <section>
      ${sectionHead(t('home.routes'), '#/explore#routes')}
      <div class="route-list">${routes.map(routeCard).join('')}</div>
    </section>

    <footer class="home-foot">
      <a href="#/feedback?from=home">${esc(t('fb.ctaTitle'))}</a> · <a href="#/about">${esc(t('nav.about'))}</a>
      <p>${esc(t('home.prototypeNote'))}</p>
    </footer>
  </div>`;

  mountHeroSlider(root);
  const tabs = [...root.querySelectorAll('.folder [role="tab"]')];
  const pick = (b, focus) => {
    tabs.forEach((x) => { const sel = x === b; x.setAttribute('aria-selected', String(sel)); x.tabIndex = sel ? 0 : -1; root.querySelector('#' + x.getAttribute('aria-controls')).hidden = !sel; });
    if (focus) b.focus();
  };
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => pick(b));
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } });
  });
  const submit = (id, fn) => root.querySelector(id).addEventListener('submit', (e) => { e.preventDefault(); location.hash = fn(); });
  const val = (id) => root.querySelector(id).value;
  submit('#pane-ong', () => `#/route/${encodeURIComponent(val('#f-route'))}`);
  submit('#pane-find', () => { const q = val('#f-q').trim(); return q ? `#/map?q=${encodeURIComponent(q)}` : '#/map'; });
  submit('#pane-plan', () => `#/explore?min=${val('#f-min')}&like=${val('#f-like')}#plan-result`);
}

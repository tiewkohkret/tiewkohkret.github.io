// ส่วนหัว เมนูล่าง (มือถือ) และแถบสถานะการเชื่อมต่อ
import { t, getLang, setLang, LANGS } from '../i18n/index.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { mascotSvg } from './mascot.js';

export const NAV = [
  { href: '#/', key: 'nav.home', short: 'nav.home', ic: 'house', match: (r) => r === '' },
  { href: '#/map', key: 'nav.mapFull', short: 'nav.map', ic: 'map', match: (r) => r === 'map' || r === 'place' },
  { href: '#/ong', key: 'mascot.name', short: 'mascot.name', ong: true, match: (r) => r === 'ong' },
  { href: '#/explore', key: 'nav.explore', short: 'nav.exploreShort', ic: 'route', match: (r) => r === 'explore' || r === 'route' },
  { href: '#/guide', key: 'nav.guide', short: 'nav.guideShort', ic: 'book-open', match: (r) => r === 'guide', topOnly: true },
  { href: '#/report', key: 'nav.report', short: 'nav.reportShort', ic: 'megaphone', match: (r) => ['report', 'voice', 'edit', 'add', 'my', 'feedback'].includes(r) },
  { href: '#/about', key: 'nav.about', short: 'nav.aboutShort', ic: 'info', match: (r) => r === 'about' || r === 'admin', topOnly: true },
];

export function renderShell(route) {
  const top = document.getElementById('topbar');
  const langBtns = LANGS.map((l) => `<button type="button" class="lang-btn${l.code === getLang() ? ' is-on' : ''}" data-lang="${l.code}" lang="${l.html}" aria-pressed="${l.code === getLang()}" title="${esc(l.label)}">${esc(l.short)}</button>`).join('');
  top.innerHTML = `<div class="topbar__in">
    <a class="brand" href="#/" aria-label="${esc(t('app.name'))}">${mascotSvg(34)}<span><b>${esc(t('app.name'))}</b></span></a>
    <nav class="topnav" aria-label="${esc(t('nav.home'))}">
      ${NAV.map((n) => `<a href="${n.href}" class="${n.match(route) ? 'is-on' : ''}" ${n.match(route) ? 'aria-current="page"' : ''}>${esc(t(n.key))}</a>`).join('')}
    </nav>
    <div class="topbar__tools">
      <a class="btn btn--ghost btn--icon" href="#/my" aria-label="${esc(t('nav.my'))}" title="${esc(t('nav.my'))}">${icon('bookmark', 20)}</a>
      <div class="lang-switch" role="group" aria-label="${esc(t('lang.label'))}">${icon('languages', 16, 'lang-ic')}${langBtns}</div>
    </div></div>`;
  top.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

  const bottom = document.getElementById('bottom-nav');
  bottom.setAttribute('aria-label', t('nav.home'));
  bottom.innerHTML = NAV.filter((n) => !n.topOnly).map((n) => `<a href="${n.href}" class="${n.match(route) ? 'is-on' : ''}${n.ong ? ' nav-ong' : ''}" ${n.match(route) ? 'aria-current="page"' : ''}>${n.ong ? `<i>${mascotSvg(44)}</i>` : icon(n.ic, 22)}<span>${esc(t(n.short))}</span></a>`).join('');
  document.querySelector('.skip-link').textContent = t('nav.skip');
}

export function initNetworkBanner() {
  const b = document.getElementById('net-banner');
  const update = (fromEvent) => {
    if (!navigator.onLine) { b.hidden = false; b.className = 'net-banner net-banner--off'; b.innerHTML = `${icon('wifi-off', 16)} ${esc(t('c.offline'))}`; }
    else if (fromEvent) { b.hidden = false; b.className = 'net-banner net-banner--on'; b.innerHTML = `${icon('circle-check', 16)} ${esc(t('c.backOnline'))}`; setTimeout(() => { b.hidden = true; }, 2500); }
    else b.hidden = true;
  };
  window.addEventListener('online', () => update(true));
  window.addEventListener('offline', () => update(true));
  update(false);
  return () => update(false);
}

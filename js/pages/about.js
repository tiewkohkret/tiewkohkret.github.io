import { t } from '../i18n/index.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { pageHead } from '../components/ui.js';
import { mascotBubble } from '../components/mascot.js';
import { CONFIG } from '../config.js';

const list = (keys, ic) => `<ul class="check-list">${keys.map((k) => `<li>${icon(ic, 18)}${esc(t(k))}</li>`).join('')}</ul>`;

export function render(root) {
  root.innerHTML = `<div class="page narrow about">
    ${pageHead(t('about.title'))}
    ${mascotBubble('mascot.hello', { size: 80 })}
    <p class="lead">${esc(t('about.p1'))}</p>
    <section><h2>${esc(t('about.problems'))}</h2>${list(['about.pr1', 'about.pr2', 'about.pr3', 'about.pr4'], 'message-circle')}</section>
    <section><h2>${esc(t('about.goals'))}</h2>${list(['about.g1', 'about.g2', 'about.g3', 'about.g4'], 'circle-check')}</section>
    <section class="card card--warn"><h2>${icon('flag', 20)} ${esc(t('about.status'))}</h2>${list(['about.s1', 'about.s2', 'about.s3', 'about.s4'], 'info')}</section>
    <section class="install-card"><h2>${icon('download', 20)} ${esc(t('c.install'))}</h2>
      <button type="button" class="btn btn--primary install-btn" data-install>${icon('download', 18)}${esc(t('c.install'))}</button>
      <p class="small muted">iOS Safari: Share → Add to Home Screen · Android Chrome / Samsung Internet: ⋮ → Install app</p></section>
    <a class="fb-cta" href="#/feedback?from=about">${icon('message-square-heart', 26)}
      <span><b>${esc(t('fb.ctaTitle'))}</b><small>${esc(t('fb.ctaSub'))}</small></span>${icon('chevron-right', 18)}</a>
    <section><h2>${esc(t('about.credits'))}</h2>
      <p>${esc(t('about.creditMap'))}</p><p>${esc(t('about.creditPhotos'))}</p><p>${esc(t('about.creditIcons'))}</p>
      <p class="small muted">v${esc(CONFIG.appVersion)}</p></section>
    <section><h2>${esc(t('about.contactAdmin'))}</h2>
      <a class="btn btn--outline" href="#/admin">${icon('lock', 18)}${esc(t('nav.admin'))}</a></section>
  </div>`;
  root.querySelector('[data-install]').addEventListener('click', () => window.__promptInstall?.());
}

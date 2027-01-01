// จุดเริ่มต้นของแอป: ตัวจัดเส้นทางหน้า (hash router) + ส่วนกลาง
import { applyDocumentLang, onLangChange, t } from './i18n/index.js';
import { renderShell, initNetworkBanner } from './components/shell.js';
import { toast } from './lib/toast.js';
import { store } from './data/store.js';
import { initCloud } from './data/cloud.js';
import { initNearbyAlerts } from './lib/nearby.js';
import { esc } from './lib/dom.js';

import * as home from './pages/home.js';
import * as mapPage from './pages/map.js';
import * as place from './pages/place.js';
import * as explore from './pages/explore.js';
import * as report from './pages/report.js';
import * as voice from './pages/voice.js';
import * as contribute from './pages/contribute.js';
import * as my from './pages/my.js';
import * as about from './pages/about.js';
import * as guide from './pages/guide.js';
import * as admin from './pages/admin.js';
import * as feedback from './pages/feedback.js';
import * as ong from './pages/ong.js';
import * as navPage from './pages/nav.js';
import * as trip from './pages/trip.js';
import { watchTrip } from './lib/trip.js';

// เส้นทาง → โมดูลหน้า (แต่ละโมดูล export render(root, ctx) และอาจคืนฟังก์ชัน cleanup)
const ROUTES = {
  '': home.render,
  map: mapPage.render,
  place: place.render,
  explore: ong.render,           // ลิงก์เดิมของหน้าเส้นทาง รวมอยู่ในหน้าน้องโอ่งอ่างแล้ว
  route: explore.renderRoute,
  report: report.render,
  voice: voice.render,
  edit: contribute.renderEdit,
  add: contribute.renderAdd,
  my: my.render,
  about: about.render,
  guide: guide.render,
  feedback: feedback.render,
  admin: admin.render,
  nav: navPage.render,
  trip: trip.render,
  ong: ong.render,
};

const main = document.getElementById('main');
let cleanup = null;
let lastPath = null;

export function parseHash() {
  const [raw, anchor] = location.hash.replace(/^#\/?/, '').split('#');
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { name: parts[0] || '', params: parts.slice(1), query: Object.fromEntries(new URLSearchParams(qs || '')), path, anchor };
}

function render({ keepScroll = false } = {}) {
  const ctx = parseHash();
  const fn = ROUTES[ctx.name];
  if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.error(e); } }
  cleanup = null;
  document.body.dataset.route = ctx.name || 'home';
  renderShell(ctx.name);
  main.innerHTML = '';
  if (!fn) {
    main.innerHTML = `<section class="page narrow center"><h1>${esc(t('c.notFound'))}</h1><a class="btn btn--primary" href="#/">${esc(t('c.goHome'))}</a></section>`;
    return;
  }
  // ให้แต่ละหน้ามี root ใหม่ทุกครั้ง — ตัวดักอีเวนต์ของหน้าเก่าจะถูกทิ้งไปพร้อม element เดิม
  // (ป้องกันปุ่มทำงานซ้ำหลายครั้งเมื่อกลับมาหน้าเดิม)
  const pageRoot = document.createElement('div');
  pageRoot.className = 'page-root';
  main.replaceChildren(pageRoot);
  try { cleanup = fn(pageRoot, ctx); }
  catch (e) {
    console.error(e);
    pageRoot.innerHTML = `<section class="page narrow"><p class="notice notice--warn">Error: ${esc(e.message)}</p></section>`;
  }
  if (ctx.anchor) requestAnimationFrame(() => document.getElementById(ctx.anchor)?.scrollIntoView({ block: 'start' }));
  else if (!keepScroll && lastPath !== ctx.path) { window.scrollTo(0, 0); }
  lastPath = ctx.path;
}

/** ให้หน้าต่าง ๆ เรียกเพื่อวาดหน้าปัจจุบันใหม่ (เช่น หลังบันทึกข้อมูล) */
export const rerender = () => render({ keepScroll: true });
window.addEventListener('app:rerender', rerender);

applyDocumentLang();
window.addEventListener('hashchange', () => render());
onLangChange(() => { render({ keepScroll: true }); refreshBanner(); });
const refreshBanner = initNetworkBanner();
window.addEventListener('store:quota', () => toast(t('c.quota'), 'error', 6000));
render();

// ── ฐานข้อมูลกลาง: เมื่อมีข้อมูลใหม่จากเซิร์ฟเวอร์ วาดหน้าใหม่ (ยกเว้นตอนผู้ใช้กำลังกรอกแบบฟอร์ม) ──
const FORM_ROUTES = new Set(['edit', 'add', 'nav', 'trip']); // nav: ไม่วาดใหม่ระหว่างนำทาง
let remoteTimer = null;
store.subscribeRemote(() => {
  clearTimeout(remoteTimer);
  remoteTimer = setTimeout(() => {
    const ctx = parseHash();
    const a = document.activeElement;
    const typing = a && main.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
    const formPage = FORM_ROUTES.has(ctx.name) || (ctx.name === 'report' && ctx.params.length) || main.querySelector('.ticket, dialog[open]');
    const voiceDraft = ctx.name === 'voice' && [...main.querySelectorAll('#vf input[type=text], #vf textarea, #vf input:not([type])')].some((x) => x.value.trim());
    const fbDraft = ctx.name === 'feedback' && !!main.querySelector('#fbt')?.value.trim();
    if (!typing && !formPage && !voiceDraft && !fbDraft) render({ keepScroll: true });
  }, 250);
});
window.addEventListener('cloud:writefail', () => toast(t('c.cloudFail'), 'error', 6000));
initCloud();
initNearbyAlerts();
watchTrip();
window.addEventListener('trip:done', () => { if (parseHash().name !== 'trip') toast(t('trip.toast'), 'ok', 7000); });

// ── PWA: ลงทะเบียน Service Worker และปุ่มติดตั้ง ──
const inFrame = (() => { try { return window.top !== window; } catch { return true; } })();
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !inFrame) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e)));
}
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); deferredPrompt = e;
  document.body.classList.add('can-install');
});
export async function promptInstall() {
  if (!deferredPrompt) return false;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null; document.body.classList.remove('can-install');
  return true;
}
window.__promptInstall = promptInstall;

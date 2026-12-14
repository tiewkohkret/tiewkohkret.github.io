import { STRINGS } from './strings.js';
import { CONFIG } from '../config.js';
import { userPrefs } from '../data/store.js';

export const LANGS = [
  { code: 'th', label: 'ไทย', short: 'TH', html: 'th', idx: 0 },
  { code: 'en', label: 'English', short: 'EN', html: 'en', idx: 1 },
  { code: 'zh', label: '简体中文', short: '中文', html: 'zh-Hans', idx: 2 },
];

let current = userPrefs.get().lang || CONFIG.defaultLang;
const listeners = new Set();

export const getLang = () => current;
export function setLang(code) {
  if (!LANGS.some((l) => l.code === code)) return;
  current = code;
  userPrefs.set({ lang: code });
  applyDocumentLang();
  listeners.forEach((fn) => fn(code));
}
export const onLangChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export function applyDocumentLang() {
  const l = LANGS.find((x) => x.code === current);
  document.documentElement.lang = l.html;
  document.documentElement.dataset.lang = current;
}

/** ข้อความหน้าเว็บ */
export function t(key, vars) {
  const row = STRINGS[key];
  const idx = LANGS.find((l) => l.code === current).idx;
  let s = row ? (row[idx] || row[0]) : key;
  if (!row && location.hostname === 'localhost') console.warn('missing i18n key', key);
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}

/** ข้อมูลเนื้อหาหลายภาษา {th,en,zh} → ข้อความตามภาษาปัจจุบัน (ถ้าไม่มี ใช้ภาษาไทย) */
export function tl(obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[current] || obj.th || obj.en || '';
}

export function fmtDateTime(iso) {
  if (!iso) return '';
  const loc = { th: 'th-TH', en: 'en-GB', zh: 'zh-CN' }[current];
  return new Date(iso).toLocaleString(loc, { dateStyle: 'medium', timeStyle: 'short' });
}
export function fmtDate(iso) {
  if (!iso) return '';
  const loc = { th: 'th-TH', en: 'en-GB', zh: 'zh-CN' }[current];
  return new Date(iso).toLocaleDateString(loc, { dateStyle: 'medium' });
}
export function timeAgo(iso) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 2) return t('c.justNow');
  if (min < 60) return t('c.agoMin', { n: min });
  const h = Math.round(min / 60);
  if (h < 48) return t('c.agoHour', { n: h });
  return t('c.agoDay', { n: Math.round(h / 24) });
}
export function fmtDistance(m) {
  return m < 1000 ? t('c.m', { n: Math.round(m / 10) * 10 }) : t('c.km', { n: (m / 1000).toFixed(1) });
}
export function fmtDuration(min) {
  if (min < 60) return t('c.minutes', { n: Math.round(min) });
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return t('c.hoursN', { n: h }) + (m ? ' ' + t('c.minutes', { n: m }) : '');
}

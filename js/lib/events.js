// งานเทศกาลและกิจกรรม: เก็บรวมกับประกาศ (news) โดยมี kind = 'event' และวันที่เริ่ม-สิ้นสุด (YYYY-MM-DD)
import { t, tl, getLang } from '../i18n/index.js';
import { store } from '../data/store.js';
import { esc } from './dom.js';
import { icon } from './icons.js';

/** วันที่วันนี้ตามเวลาประเทศไทย (YYYY-MM-DD) */
export const todayBkk = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const LOC = () => ({ th: 'th-TH', en: 'en-GB', zh: 'zh-CN' }[getLang()] || 'th-TH');
const asDate = (d) => new Date(d + 'T12:00:00+07:00');
const daysBetween = (a, b) => Math.round((asDate(b) - asDate(a)) / 86400e3);

export const isEvent = (n) => n.kind === 'event' && !!n.startDate;
export const notices = () => store.news().filter((n) => !isEvent(n));

/** สถานะของงาน: now = กำลังจัด, soon = กำลังจะมาถึง, past = จบแล้ว */
export function eventStatus(e, today = todayBkk()) {
  const end = e.endDate || e.startDate;
  if (end < today) return 'past';
  return e.startDate <= today ? 'now' : 'soon';
}

/** งานที่ยังไม่จบ เรียงตามวันเริ่ม (ถ้า includePast จะต่อด้วยงานที่จบแล้ว ล่าสุดก่อน) */
export function events({ includePast = false } = {}) {
  const today = todayBkk();
  const all = store.news().filter(isEvent);
  const live = all.filter((e) => eventStatus(e, today) !== 'past').sort((a, b) => a.startDate.localeCompare(b.startDate));
  if (!includePast) return live;
  const past = all.filter((e) => eventStatus(e, today) === 'past').sort((a, b) => b.startDate.localeCompare(a.startDate));
  return [...live, ...past];
}

export function fmtRange(e) {
  const f = (d, o) => asDate(d).toLocaleDateString(LOC(), o);
  const full = { day: 'numeric', month: 'short', year: 'numeric' };
  if (!e.endDate || e.endDate === e.startDate) return f(e.startDate, { weekday: 'short', ...full });
  return `${f(e.startDate, { day: 'numeric', month: 'short' })} – ${f(e.endDate, full)}`;
}

function statusBadge(e) {
  const s = eventStatus(e);
  if (s === 'now') return `<span class="badge badge--now">${icon('sparkles', 12)}${esc(t('ev.now'))}</span>`;
  if (s === 'past') return `<span class="badge badge--stale">${esc(t('ev.past'))}</span>`;
  const n = daysBetween(todayBkk(), e.startDate);
  return `<span class="badge">${icon('calendar', 12)}${esc(n === 1 ? t('ev.tomorrow') : t('ev.inDays', { n }))}</span>`;
}

export function eventCard(e) {
  const d = asDate(e.startDate);
  const place = e.placeId ? store.place(e.placeId) : null;
  return `<article class="event-card${eventStatus(e) === 'past' ? ' is-past' : ''}">
    <div class="event-card__date" aria-hidden="true"><b>${d.toLocaleDateString(LOC(), { day: 'numeric' })}</b><span>${esc(d.toLocaleDateString(LOC(), { month: 'short' }))}</span></div>
    <div class="event-card__body">
      <div class="badges">${statusBadge(e)}</div>
      <h3><a class="news-card__link" href="#/report/news/${esc(e.id)}">${esc(tl(e.title))}</a></h3>
      <p class="event-card__when">${icon('clock', 14)} ${esc(fmtRange(e))}${e.timeText && tl(e.timeText) ? ` · ${esc(tl(e.timeText))}` : ''}</p>
      ${place ? `<p class="event-card__where"><a href="#/place/${esc(place.id)}">${icon('map-pin', 14)} ${esc(tl(place.name))}</a></p>`
        : (e.where && tl(e.where) ? `<p class="event-card__where">${icon('map-pin', 14)} ${esc(tl(e.where))}</p>` : '')}
      ${tl(e.body) ? `<p>${esc(tl(e.body))}</p>` : ''}
    </div></article>`;
}

// ตัวห่อ Leaflet — หน้าเว็บอื่นเรียกใช้ผ่านฟังก์ชันในไฟล์นี้เท่านั้น
// (หากเปลี่ยนไปใช้ MapLibre หรือผู้ให้บริการแผนที่อื่น แก้เฉพาะไฟล์นี้)
import { CONFIG } from '../config.js';
import { t, tl, fmtDistance } from '../i18n/index.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { getCategory, getFloodLevel, REPORT_LAYERS } from '../data/categories.js';
import { freshness } from '../lib/reports.js';
import { distance } from '../lib/geo.js';
import { BASEMAP, BASEMAP_ORIGIN } from '../data/basemap.js';

const L = window.L;
export const mapAvailable = () => !!window.L;

function markerHtml({ color, ic, shape, label, extraClass = '', badge = '' }) {
  return `<div class="mk mk--${shape} ${extraClass}" style="--c:${color}" ${label ? `aria-label="${esc(label)}"` : ''}>
    <span class="mk__b">${icon(ic, 16)}</span>${badge}</div>`;
}

export function placeIcon(p, selected = false) {
  const c = getCategory(p.category);
  return L.divIcon({
    className: 'mk-wrap', iconSize: [34, 40], iconAnchor: [17, 38], popupAnchor: [0, -34],
    html: markerHtml({ color: c.color, ic: c.icon, shape: c.shape, extraClass: (selected ? 'is-sel ' : '') }),
  });
}
export function floodIcon(r) {
  const l = getFloodLevel(r.level);
  const f = freshness('flood', r);
  return L.divIcon({
    className: 'mk-wrap', iconSize: [36, 36], iconAnchor: [18, 18],
    html: `<div class="mk mk--diamond ${f !== 'fresh' ? 'is-stale' : ''} ${r.verify === 'unverified' ? 'is-unverified' : ''}" style="--c:${l.color}">
      <span class="mk__b">${icon('waves', 14)}<b class="mk__n" style="color:${l.text}">${l.n}</b></span></div>`,
  });
}
export function wasteIcon(r) {
  const c = REPORT_LAYERS.find((x) => x.id === 'waste');
  return L.divIcon({
    className: 'mk-wrap', iconSize: [34, 32], iconAnchor: [17, 28],
    html: `<div class="mk mk--triangle ${r.status === 'resolved' ? 'is-stale' : ''}" style="--c:${c.color}"><span class="mk__b">${icon('trash-2', 13)}</span></div>`,
  });
}
const userIcon = () => L.divIcon({ className: 'mk-wrap', iconSize: [22, 22], iconAnchor: [11, 11], html: '<div class="mk-user"></div>' });
/** จุดสีฟ้าแบบติดตามสด + กรวยบอกทิศที่หันหน้า */
export const liveUserIcon = () => L.divIcon({ className: 'mk-wrap', iconSize: [72, 72], iconAnchor: [36, 36],
  html: '<div class="mk-me"><div class="mk-me__cone" hidden></div><div class="mk-me__dot"></div></div>' });
const pickIcon = () => L.divIcon({ className: 'mk-wrap', iconSize: [34, 40], iconAnchor: [17, 38],
  html: markerHtml({ color: '#B5532A', ic: 'map-pin', shape: 'pin', extraClass: 'is-sel' }) });

const BASE_STYLE = {
  water: { stroke: false, fillColor: '#A9CFE6', fillOpacity: 1 },
  island: { color: '#C9B79A', weight: 1.5, fillColor: '#F7F1E3', fillOpacity: 1 },
  green: { stroke: false, fillColor: '#D5E6C0', fillOpacity: 1 },
  bldg: { color: '#D9C8AF', weight: 0.5, fillColor: '#E8DBC7', fillOpacity: 1 },
  canal: { color: '#A9CFE6', weight: 3, lineCap: 'round' },
  path: { color: '#B79A7A', weight: 1.6, dashArray: '3 4' },
  minor: { color: '#FFFFFF', weight: 3.5, lineCap: 'round', lineJoin: 'round' },
  major: { color: '#FFFFFF', weight: 6, lineCap: 'round', lineJoin: 'round' },
};
let decoded = null;
function decodeBasemap() {
  if (decoded) return decoded;
  const [la0, ln0] = BASEMAP_ORIGIN;
  const line = (a) => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([la0 + a[i] / 1e5, ln0 + a[i + 1] / 1e5]); return r; };
  decoded = {};
  for (const k of Object.keys(BASEMAP)) {
    decoded[k] = BASEMAP[k].map((g) => (Array.isArray(g[0]) ? g.map(line) : line(g)));
  }
  return decoded;
}
function addBasemap(map) {
  const pane = map.createPane('basePane');
  pane.style.zIndex = 150; // ใต้ tilePane (200)
  const renderer = L.canvas({ pane: 'basePane', padding: 0.3 });
  const d = decodeBasemap();
  const opts = (k) => ({ ...BASE_STYLE[k], renderer, pane: 'basePane', interactive: false });
  const layers = [];
  for (const k of ['water', 'island', 'green', 'bldg']) for (const poly of d[k]) layers.push(L.polygon(poly, opts(k)));
  for (const k of ['canal', 'path', 'minor', 'major']) for (const ln of d[k]) layers.push(L.polyline(ln, opts(k)));
  const casing = d.major.map((ln) => L.polyline(ln, { color: '#D8C7AE', weight: 8, renderer, pane: 'basePane', interactive: false }));
  const group = L.layerGroup([...layers.slice(0, -d.major.length), ...casing, ...layers.slice(-d.major.length)]);
  group.addTo(map);
  map.attributionControl.addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors');
  return group;
}

export function createMap(container, { interactive = true, zoom = CONFIG.map.zoom, center = CONFIG.map.center, onTileError } = {}) {
  const map = L.map(container, {
    center, zoom, minZoom: CONFIG.map.minZoom, maxZoom: CONFIG.map.maxZoom,
    maxBounds: CONFIG.map.bounds, maxBoundsViscosity: 0.8, zoomControl: false,
    attributionControl: true, tap: true, scrollWheelZoom: interactive, dragging: true,
  });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
  L.control.zoom({ position: 'bottomright', zoomInTitle: '+', zoomOutTitle: '−' }).addTo(map);
  // 1) แผนที่พื้นฐานที่ฝังในไฟล์ (ข้อมูล OSM) — แสดงได้เสมอ แม้ออฟไลน์หรือโหลดภาพแผนที่ไม่ได้
  addBasemap(map);
  // 2) ภาพแผนที่ออนไลน์ (ละเอียดกว่า) วางทับด้านบน หากโหลดไม่ได้ก็ยังเห็นแผนที่ฝังอยู่
  const providers = CONFIG.map.tiles;
  let idx = 0;
  let tiles = null, errors = 0, loaded = 0;
  const useProvider = () => {
    const pr = providers[idx];
    tiles?.remove();
    errors = 0; loaded = 0;
    tiles = L.tileLayer(pr.url, { attribution: pr.attribution, maxZoom: pr.maxZoom || 19, subdomains: pr.subdomains || 'abc', crossOrigin: true, pane: 'tilePane' });
    tiles.on('tileerror', () => {
      errors++;
      if (errors >= 3 && loaded === 0) {
        if (idx < providers.length - 1) { idx++; useProvider(); }
        else { tiles.remove(); tiles = null; onTileError?.({ fallback: true }); }
      }
    });
    tiles.on('tileload', () => { loaded++; });
    tiles.addTo(map);
  };
  if (navigator.onLine !== false) useProvider();
  // ให้แผนที่คำนวณขนาดใหม่เมื่อ layout เปลี่ยน (หมุนจอ / เปิดแผงด้านข้าง)
  map.on('unload', () => { map._animatingZoom = false; }); // ออกจากหน้ากลางคันตอนกำลังซูม: กัน Leaflet เรียกแผนที่ที่ปิดไปแล้ว
  const ro = new ResizeObserver(() => map.invalidateSize());
  ro.observe(container);
  map.on('unload', () => ro.disconnect());
  return map;
}

/** ตำแหน่งปัจจุบันของผู้ใช้ (ขออนุญาตเมื่อผู้ใช้กดปุ่มเท่านั้น) */
export function getUserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('unsupported'));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy }),
      reject, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });
}

export function showUser(map, loc, layerRef = {}) {
  layerRef.m?.remove(); layerRef.c?.remove();
  layerRef.c = L.circle([loc.lat, loc.lng], { radius: Math.min(loc.acc || 30, 300), color: '#1D6FA3', weight: 1, fillOpacity: 0.12 }).addTo(map);
  layerRef.m = L.marker([loc.lat, loc.lng], { icon: userIcon(), keyboard: false, interactive: false }).addTo(map);
  return layerRef;
}

export function isNearIsland(loc) {
  return distance(loc, { lat: CONFIG.map.center[0], lng: CONFIG.map.center[1] }) < 5000;
}

/** เส้นลำดับจุดแวะ (เส้นตรงต่อจุด ไม่ใช่เส้นทางถนนจริง) */
export function routeLayer(stops) {
  const g = L.layerGroup();
  const latlngs = stops.map((p) => [p.lat, p.lng]);
  L.polyline(latlngs, { color: '#fff', weight: 8, opacity: 0.9 }).addTo(g);
  L.polyline(latlngs, { color: '#B5532A', weight: 4, dashArray: '8 8' }).addTo(g);
  stops.forEach((p, i) => L.marker([p.lat, p.lng], {
    icon: L.divIcon({ className: 'mk-wrap', iconSize: [24, 24], iconAnchor: [12, 30], html: `<div class="mk-num">${i + 1}</div>` }),
    interactive: false, keyboard: false, zIndexOffset: 800,
  }).addTo(g));
  return g;
}

/** ตัวเลือกตำแหน่งในแบบฟอร์ม: แตะแผนที่เพื่อปักหมุด / ลากหมุด / ใช้ตำแหน่งปัจจุบัน */
export function locationPicker(container, { initial, onChange, context = [] } = {}) {
  if (!mapAvailable()) { container.innerHTML = `<p class="notice notice--warn">${esc(t('map.tileError'))}</p>`; return { get: () => null }; }
  container.innerHTML = `<div class="picker">
    <div class="picker__map" tabindex="0" aria-label="${esc(t('c.pickOnMap'))}"></div>
    <div class="picker__bar">
      <span class="picker__status" aria-live="polite">${esc(t('c.noPin'))}</span>
      <button type="button" class="btn btn--sm btn--outline" data-act="locate">${icon('locate-fixed', 16)}${esc(t('c.useMyLocation'))}</button>
    </div></div>`;
  const map = createMap(container.querySelector('.picker__map'), { zoom: 16 });
  context.forEach((p) => L.circleMarker([p.lat, p.lng], { radius: 4, color: getCategory(p.category).color, weight: 1, fillOpacity: 0.6 })
    .bindTooltip(esc(tl(p.name))).addTo(map));
  let marker = null, value = null;
  const status = container.querySelector('.picker__status');
  const set = (ll, pan) => {
    value = { lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6) };
    if (!marker) {
      marker = L.marker([value.lat, value.lng], { icon: pickIcon(), draggable: true, autoPan: true }).addTo(map);
      marker.on('dragend', () => set(marker.getLatLng()));
    } else marker.setLatLng([value.lat, value.lng]);
    if (pan) map.setView([value.lat, value.lng], Math.max(map.getZoom(), 16));
    status.innerHTML = `${icon('circle-check', 14)} ${esc(t('c.pinSet'))} <span class="mono">${value.lat}, ${value.lng}</span>`;
    onChange?.(value);
  };
  map.on('click', (e) => set(e.latlng));
  if (initial?.lat) set(initial, true);
  container.querySelector('[data-act="locate"]').addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true; status.textContent = t('map.locating');
    try { const loc = await getUserLocation(); set(loc, true); }
    catch { status.textContent = t('map.locDenied'); }
    finally { b.disabled = false; }
  });
  return { get: () => value, set: (v) => set(v, true), map };
}

export { L, fmtDistance };

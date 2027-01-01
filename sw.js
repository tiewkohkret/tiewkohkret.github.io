// Service Worker — ทำให้เปิดหน้าเว็บที่เคยโหลดได้แม้ไม่มีอินเทอร์เน็ต
// หมายเหตุ: ข้อมูลรายงานคำนวณ "ความสดใหม่" จากเวลาปัจจุบันทุกครั้งที่แสดงผล
// จึงไม่แสดงรายงานที่หมดอายุว่าเป็นสถานการณ์ปัจจุบัน แม้เปิดแบบออฟไลน์
const VERSION = 'kk-v1.35';
const SHELL = `${VERSION}-shell`;
const TILES = `${VERSION}-tiles`;
const FONTS = `${VERSION}-fonts`;
const MAX_TILES = 400;

const SHELL_FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/tokens.css', 'css/app.css',
  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css',
  'assets/icons/icon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  'js/app.js', 'js/config.js',
  'js/i18n/index.js', 'js/i18n/strings.js',
  'js/data/categories.js', 'js/data/seed.js', 'js/data/store.js', 'js/data/basemap.js', 'js/data/photos.js', 'js/data/cloud.js', 'js/lib/adminAuth.js',
  'js/lib/dom.js', 'js/lib/geo.js', 'js/lib/icons.js', 'js/lib/photo.js', 'js/lib/planner.js', 'js/lib/reports.js', 'js/lib/toast.js',
  'js/components/forms.js', 'js/components/map.js', 'js/components/mascot.js', 'js/components/modal.js', 'js/components/shell.js', 'js/components/ui.js',
  'js/pages/about.js', 'js/pages/guide.js', 'js/pages/admin.js', 'js/pages/contribute.js', 'js/pages/explore.js', 'js/pages/home.js', 'js/pages/map.js',
  'js/pages/my.js', 'js/pages/ong.js', 'js/components/river.js', 'js/pages/place.js', 'js/pages/report.js', 'js/pages/voice.js', 'js/pages/feedback.js', 'js/lib/tracker.js', 'js/lib/nearby.js', 'js/lib/events.js', 'js/lib/qrcode.js', 'js/lib/router.js', 'js/pages/nav.js', 'js/lib/quest.js', 'js/lib/villages.js', 'js/components/heroSlider.js', 'js/lib/story.js', 'js/lib/parts.js', 'js/lib/engine.js', 'js/lib/trip.js', 'js/pages/trip.js', 'js/components/scenes.js', 'js/lib/incidents.js', 'js/components/ong.js', 'js/lib/rewardCard.js', 'assets/data/paths.json', 'assets/snd/harley.mp3', 'assets/snd/room.mp3', 'assets/snd/walk.mp3', 'assets/snd/potter.mp3', 'assets/snd/dance.mp3', 'assets/snd/bike.mp3', 'assets/snd/nap.mp3', 'assets/snd/row.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function trim(cacheName, max) {
  const c = await caches.open(cacheName);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // ภาพแผนที่ OSM: ใช้แคชก่อน (จำกัดจำนวน) — ตามนโยบายการใช้งาน tile ของ OSM
  if (url.hostname.endsWith('tile.openstreetmap.org') || url.hostname.endsWith('basemaps.cartocdn.com')) {
    e.respondWith(caches.open(TILES).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') { c.put(req, res.clone()); trim(TILES, MAX_TILES); }
        return res;
      } catch { return new Response('', { status: 504 }); }
    }));
    return;
  }

  // ฟอนต์ Google: stale-while-revalidate
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async (c) => {
      const hit = await c.match(req);
      const net = fetch(req).then((res) => { c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }

  if (url.origin !== location.origin) return;

  // ไฟล์ของเว็บ: network-first (ได้เวอร์ชันล่าสุดเมื่อออนไลน์) → ถ้าออฟไลน์ใช้แคช
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) caches.open(SHELL).then((c) => c.put(req, res.clone()));
    return res;
  }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});

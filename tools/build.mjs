// สร้างไฟล์สำหรับเผยแพร่
//   node tools/build.mjs            → dist/  (เว็บไซต์สาธารณะ "เที่ยวเกาะเกร็ด" พร้อม Firebase)
//   SITE_URL=https://xxx node ...   → ใส่ลิงก์จริงใน sitemap/og:url
// ใช้ esbuild รวมโค้ดเป็นไฟล์เดียว (บราว์เซอร์ทั่วไปเปิดได้ ไม่ต้องติดตั้งอะไร)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'dist');
const SITE = (process.env.SITE_URL || '').replace(/\/$/, '');
const now = new Date().toISOString().slice(0, 10);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const res = await build({
  entryPoints: [join(ROOT, 'js/app.js')], bundle: true, format: 'iife', target: 'es2020',
  minify: true, legalComments: 'eof', write: false, logLevel: 'warning',
});
const js = res.outputFiles[0].contents;
const ver = createHash('sha256').update(js).digest('hex').slice(0, 10);
writeFileSync(join(OUT, `app.${ver}.js`), js);

const css = ['css/tokens.css', 'css/app.css'].map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n');
const cssVer = createHash('sha256').update(css).digest('hex').slice(0, 10);
writeFileSync(join(OUT, `app.${cssVer}.css`), css);

for (const d of ['vendor', 'assets']) cpSync(join(ROOT, d), join(OUT, d), { recursive: true });
cpSync(join(ROOT, 'manifest.webmanifest'), join(OUT, 'manifest.webmanifest'));
cpSync(join(ROOT, 'firestore.rules'), join(OUT, 'firestore.rules')); // ให้ผู้ดูแลหลักคัดลอกไปวางใน Firebase ได้
if (existsSync(join(ROOT, 'assets/og.png'))) cpSync(join(ROOT, 'assets/og.png'), join(OUT, 'og.png'));

let html = readFileSync(join(ROOT, 'index.html'), 'utf8');
html = html.replace('<link rel="stylesheet" href="css/tokens.css">\n  <link rel="stylesheet" href="css/app.css">', `<link rel="stylesheet" href="app.${cssVer}.css">`);
html = html.replace('<script type="module" src="js/app.js"></script>', `<script src="app.${ver}.js" defer></script>`);
const ogUrl = SITE ? `${SITE}/` : '';
const og = `
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="เที่ยวเกาะเกร็ด">
  <meta property="og:title" content="เที่ยวเกาะเกร็ด — แผนที่และคู่มือเที่ยวเกาะเกร็ด นนทบุรี">
  <meta property="og:description" content="วิธีข้ามเรือ วัดมอญ เครื่องปั้นดินเผา ร้านค้าชุมชน 7 หมู่บ้าน และเส้นทางเที่ยวพร้อมใช้ (ไทย / English / 中文)">
  <meta property="og:image" content="${SITE ? SITE + '/og.png' : 'og.png'}">
  ${ogUrl ? `<meta property="og:url" content="${ogUrl}">\n  <link rel="canonical" href="${ogUrl}">` : ''}
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'เที่ยวเกาะเกร็ด', alternateName: ['Tiew Koh Kret', 'Koh Kret Travel Map'], url: ogUrl || undefined, inLanguage: ['th', 'en', 'zh'] })}</script>`;
html = html.replace('</title>', `</title>${og}`);
writeFileSync(join(OUT, 'index.html'), html);
writeFileSync(join(OUT, '404.html'), html);

// Service Worker สำหรับเว็บสาธารณะ (เปิดซ้ำได้แม้สัญญาณหาย)
const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8')
  .replace(/const VERSION = '[^']+';/, `const VERSION = 'kk-${ver}';`)
  .replace(/const SHELL_FILES = \[[\s\S]*?\];/, `const SHELL_FILES = [\n  './', 'index.html', 'app.${ver}.js', 'app.${cssVer}.css', 'manifest.webmanifest',\n  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css',\n  'assets/icons/icon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/data/paths.json', 'assets/snd/harley.mp3', 'assets/snd/room.mp3', 'assets/snd/walk.mp3', 'assets/snd/potter.mp3', 'assets/snd/dance.mp3', 'assets/snd/bike.mp3', 'assets/snd/nap.mp3', 'assets/snd/row.mp3',\n];`);
writeFileSync(join(OUT, 'sw.js'), sw);

writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ''}`);
if (SITE) writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE}/</loc><lastmod>${now}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`);
writeFileSync(join(OUT, '.nojekyll'), '');
console.log(`dist/ ready · app.${ver}.js ${(js.length / 1024).toFixed(0)} KB${SITE ? ' · ' + SITE : ''}`);

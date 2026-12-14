// รวมโค้ดสำหรับเวอร์ชันบน claude.ai (ไม่ใส่ Firebase เพื่อให้ไฟล์เล็กลง)
//   node tools/build-artifact.mjs <ไฟล์ปลายทาง>
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const noFirebase = { name: 'no-firebase', setup(b) {
  b.onResolve({ filter: /\/fb\.js$/ }, () => ({ path: 'fb-stub', namespace: 'stub' }));
  b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export async function startFirebase(){throw new Error("firebase not in this build")}', loader: 'js' }));
} };
await build({ entryPoints: [join(ROOT, 'js/app.js')], bundle: true, format: 'iife', target: 'es2020', outfile: process.argv[2], plugins: [noFirebase], logLevel: 'warning' });

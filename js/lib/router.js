// หาเส้นทางเดิน/ปั่นจักรยานบนเกาะเกร็ด (รวมเรือข้ามฟาก) จากข้อมูลทางเดินของ OpenStreetMap
// ─────────────────────────────────────────────────────────────
// • ข้อมูลทางอยู่ที่ assets/data/paths.json (สร้างด้วย tools/build-paths.py) โหลดเมื่อกดนำทางครั้งแรก
// • คำนวณในเครื่องทั้งหมด ไม่ส่งตำแหน่งไปที่ใด
// ─────────────────────────────────────────────────────────────
import { distance } from './geo.js';

const SPEED = { walk: 4.2 / 3.6, bike: 11 / 3.6 }; // เมตร/วินาที
const FERRY_SEC = 8 * 60; // รอเรือ + ข้ามฟาก (ประมาณ)
const F_FERRY = 1, F_STEPS = 2, F_BIG = 4;

let G = null, loading = null;

/** โหลดโครงข่ายทาง (ครั้งเดียว) */
export function loadPaths() {
  if (G) return Promise.resolve(G);
  if (!loading) {
    loading = fetch('assets/data/paths.json').then((r) => { if (!r.ok) throw new Error('paths ' + r.status); return r.json(); })
      .then((d) => { G = buildGraph(d); return G; })
      .catch((e) => { loading = null; throw e; });
  }
  return loading;
}

function buildGraph(d) {
  const n = d.n.length / 2, [la0, lo0] = d.o;
  const lat = new Float64Array(n), lng = new Float64Array(n);
  for (let i = 0; i < n; i++) { lat[i] = la0 + d.n[2 * i] / 1e5; lng[i] = lo0 + d.n[2 * i + 1] / 1e5; }
  const adj = Array.from({ length: n }, () => []);
  for (let k = 0; k < d.e.length; k += 3) {
    const u = d.e[k], v = d.e[k + 1], f = d.e[k + 2];
    const len = distance({ lat: lat[u], lng: lng[u] }, { lat: lat[v], lng: lng[v] });
    adj[u].push([v, len, f]); adj[v].push([u, len, f]);
  }
  // ตารางค้นจุดใกล้สุดแบบกริด (~110 ม. ต่อช่อง)
  const cell = 0.001, grid = new Map();
  const key = (a, b) => Math.floor(a / cell) + ':' + Math.floor(b / cell);
  for (let i = 0; i < n; i++) { const k = key(lat[i], lng[i]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  return { n, lat, lng, adj, grid, cell, key };
}

const pt = (i) => ({ lat: G.lat[i], lng: G.lng[i] });

/** จุดบนโครงข่ายที่ใกล้ตำแหน่งนี้ที่สุด → { i, d } (ค้นห่างสุด ~maxM เมตร) */
export function snap(p, maxM = 2500) {
  const r = Math.ceil(maxM / 110);
  const ci = Math.floor(p.lat / G.cell), cj = Math.floor(p.lng / G.cell);
  let best = -1, bd = Infinity;
  for (let ring = 0; ring <= r; ring++) {
    for (let a = ci - ring; a <= ci + ring; a++) for (let b = cj - ring; b <= cj + ring; b++) {
      if (Math.max(Math.abs(a - ci), Math.abs(b - cj)) !== ring) continue;
      for (const i of G.grid.get(a + ':' + b) || []) { const d = distance(p, pt(i)); if (d < bd) { bd = d; best = i; } }
    }
    if (best >= 0 && bd < ring * 110) break; // ช่องถัดไปไม่มีทางใกล้กว่านี้แล้ว
  }
  return best < 0 ? null : { i: best, d: bd };
}

// ── คิวลำดับความสำคัญ (binary heap) ──
function heap() {
  const a = [];
  return {
    get size() { return a.length; },
    push(x) { a.push(x); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } },
    pop() {
      const top = a[0], last = a.pop();
      if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } }
      return top;
    },
  };
}

function edgeCost(len, f, mode) {
  if (f & F_FERRY) return FERRY_SEC;
  let s = len / SPEED[mode];
  if (f & F_STEPS) s *= mode === 'bike' ? 6 : 1.5; // จักรยานต้องยกขึ้นบันได
  if (f & F_BIG) s *= 1.4; // เลี่ยงถนนใหญ่ถ้าทำได้
  return s;
}

/** ฉายจุด p ลงบนเส้นทางที่ใกล้ที่สุด (ไม่นับเส้นเรือ) → { u, v, t, d, p, len, f } */
function snapEdge(p, maxM) {
  const near = snap(p, maxM);
  if (!near) return null;
  const r = Math.ceil((near.d + 150) / 110);
  const ci = Math.floor(p.lat / G.cell), cj = Math.floor(p.lng / G.cell);
  const kx = Math.cos(p.lat * toRad) * 111320, ky = 110540;
  let best = null;
  for (let a = ci - r; a <= ci + r; a++) for (let b = cj - r; b <= cj + r; b++) {
    for (const u of G.grid.get(a + ':' + b) || []) for (const [v, len, f] of G.adj[u]) {
      if (f & F_FERRY) continue;
      const ax = (G.lng[u] - p.lng) * kx, ay = (G.lat[u] - p.lat) * ky;
      const bx = (G.lng[v] - p.lng) * kx, by = (G.lat[v] - p.lat) * ky;
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
      const tt = L2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L2)) : 0;
      const d = Math.hypot(ax + tt * dx, ay + tt * dy);
      if (!best || d < best.d) best = { u, v, t: tt, d, len, f };
    }
  }
  if (!best) return null;
  const { u, v, t: tt } = best;
  best.p = { lat: G.lat[u] + (G.lat[v] - G.lat[u]) * tt, lng: G.lng[u] + (G.lng[v] - G.lng[u]) * tt };
  return best;
}

/** หาเส้นทางจาก from → to ({lat,lng}) โหมด walk|bike */
export function findRoute(from, to, mode = 'walk') {
  if (!G) return null; // ข้อมูลทางยังโหลดไม่เสร็จ
  const s = snapEdge(from, 2500), t = snapEdge(to, 600);
  if (!s || !t) return null;
  const c = (len, f) => edgeCost(len, f, mode);
  const dist = new Float64Array(G.n).fill(Infinity), prev = new Int32Array(G.n).fill(-1), pflag = new Uint8Array(G.n);
  const q = heap();
  const seed = (i, d) => { if (d < dist[i]) { dist[i] = d; prev[i] = -1; pflag[i] = s.f; q.push([d, i]); } };
  seed(s.u, c(s.len * s.t, s.f)); seed(s.v, c(s.len * (1 - s.t), s.f));
  const tCost = (i) => i === t.u ? c(t.len * t.t, t.f) : c(t.len * (1 - t.t), t.f);
  let best = Infinity, bestEnd = -1;
  // อยู่บนเส้นเดียวกันทั้งต้นและปลาย → เดินตรงไปได้เลย
  const sameEdge = (s.u === t.u && s.v === t.v) || (s.u === t.v && s.v === t.u);
  if (sameEdge) best = c(s.len * Math.abs((s.u === t.u ? t.t : 1 - t.t) - s.t), s.f);
  while (q.size) {
    const [d, u] = q.pop();
    if (d > dist[u]) continue;
    if (d >= best) break;
    if (u === t.u || u === t.v) { const tot = d + tCost(u); if (tot < best) { best = tot; bestEnd = u; } }
    for (const [v, len, f] of G.adj[u]) {
      const nd = d + c(len, f);
      if (nd < dist[v]) { dist[v] = nd; prev[v] = u; pflag[v] = f; q.push([nd, v]); }
    }
  }
  if (best === Infinity) return null;
  const nodes = [], nflags = [];
  for (let v = bestEnd; v !== -1; v = prev[v]) { nodes.push(v); nflags.push(pflag[v]); }
  nodes.reverse(); nflags.reverse(); // nflags[k] = ชนิดของเส้นที่มาถึงจุด nodes[k]
  // เส้นเต็ม: ตำแหน่งจริง → จุดบนทาง → … → จุดบนทางใกล้ปลายทาง → หมุดปลายทาง
  const raw = [[from, 0, -1], [s.p, 0, -1]];
  nodes.forEach((i, k) => raw.push([pt(i), nflags[k], i]));
  raw.push([t.p, t.f, -1], [to, 0, -1]);
  const line = [], flags = [], nodeAt = [];
  for (const [p, f, i] of raw) {
    if (line.length && distance(line[line.length - 1], p) < 0.5 && !(f & F_FERRY)) { if (i >= 0) nodeAt[nodeAt.length - 1] = i; continue; }
    line.push(p); flags.push(f); nodeAt.push(i);
  }
  flags[0] = 0;
  const cum = [0];
  for (let k = 1; k < line.length; k++) cum.push(cum[k - 1] + (flags[k] & F_FERRY ? 0 : distance(line[k - 1], line[k])));
  const walkM = cum[cum.length - 1];
  let ferries = 0;
  for (let k = 1; k < flags.length; k++) if (flags[k] & F_FERRY && !(flags[k - 1] & F_FERRY)) ferries++;
  const sec = walkM / SPEED[mode] * (mode === 'walk' ? 1.05 : 1.1) + ferries * FERRY_SEC;
  return { line, flags, cum, meters: walkM, sec, ferries, steps: maneuvers(line, flags, nodeAt, cum), mode, startGap: s.d, endGap: t.d };
}

// ── คำแนะนำเลี้ยว ──
const toRad = Math.PI / 180;
function bearing(a, b) {
  const y = Math.sin((b.lng - a.lng) * toRad) * Math.cos(b.lat * toRad);
  const x = Math.cos(a.lat * toRad) * Math.sin(b.lat * toRad) - Math.sin(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.cos((b.lng - a.lng) * toRad);
  return (Math.atan2(y, x) / toRad + 360) % 360;
}
/** จุดบนเส้นที่อยู่ห่างจากจุด k ไปข้างหน้า/ข้างหลังอย่างน้อย m เมตร (กันทิศเพี้ยนจากจุดถี่ ๆ) */
function along(line, cum, k, m, dir) {
  let j = k;
  while (j + dir >= 0 && j + dir < line.length && Math.abs(cum[j + dir] - cum[k]) < m) j += dir;
  if (j + dir >= 0 && j + dir < line.length) j += dir;
  return line[j];
}

/** รายการจุดเลี้ยว: { k (ตำแหน่งบนเส้น), at (เมตรจากต้นทาง), type, turn, ferry? } */
function maneuvers(line, flags, nodeAt, cum) {
  const out = [{ k: 0, at: 0, type: 'start', dir: Math.round(bearing(line[0], along(line, cum, 0, 15, 1))) }];
  for (let k = 0; k < line.length - 1; k++) {
    if (flags[k + 1] & 1) { // จุดลงเรือ
      let e = k + 1; while (e + 1 < line.length && flags[e + 1] & 1) e++;
      out.push({ k, at: cum[k], type: 'ferry', from: line[k], to: line[e] });
      k = e; continue;
    }
    if (k === 0) continue;
    const node = nodeAt[k];
    const deg = node >= 0 ? G.adj[node].length : 2;
    const inB = bearing(along(line, cum, k, 12, -1), line[k]);
    const outB = bearing(line[k], along(line, cum, k, 12, 1));
    let turn = ((outB - inB + 540) % 360) - 180; // + = ขวา
    const abs = Math.abs(turn);
    if ((deg >= 3 && abs >= 30) || abs >= 75) {
      const type = abs >= 150 ? 'uturn' : abs >= 50 ? (turn > 0 ? 'right' : 'left') : (turn > 0 ? 'slight-right' : 'slight-left');
      const last = out[out.length - 1];
      if (last.type !== 'start' && cum[k] - last.at < 10) continue; // จุดเลี้ยวติดกัน → ใช้อันแรก
      out.push({ k, at: cum[k], type, turn: Math.round(turn) });
    }
  }
  out.push({ k: line.length - 1, at: cum[cum.length - 1], type: 'arrive' });
  return out;
}

/** ตำแหน่งปัจจุบันอยู่ตรงไหนของเส้น → { k, off (ห่างจากเส้นกี่เมตร), done (เดินมาแล้วกี่เมตร) } */
export function progressOn(route, p, fromK = 0) {
  const { line, cum } = route;
  let best = { k: fromK, off: Infinity, done: cum[fromK] };
  const end = Math.min(line.length - 1, fromK + 400);
  for (let k = Math.max(0, fromK - 5); k < end; k++) {
    const a = line[k], b = line[k + 1];
    // ฉายจุดลงบนส่วนของเส้นแบบระนาบ (ระยะสั้น ใช้ได้)
    const kx = Math.cos(a.lat * toRad) * 111320, ky = 110540;
    const ax = 0, ay = 0, bx = (b.lng - a.lng) * kx, by = (b.lat - a.lat) * ky;
    const px = (p.lng - a.lng) * kx, py = (p.lat - a.lat) * ky;
    const L2 = bx * bx + by * by;
    const tt = L2 ? Math.max(0, Math.min(1, (px * bx + py * by) / L2)) : 0;
    const dx = px - (ax + tt * bx), dy = py - (ay + tt * by);
    const off = Math.hypot(dx, dy);
    if (off < best.off) best = { k, off, done: cum[k] + (cum[k + 1] - cum[k]) * tt };
  }
  return best;
}

export const routeReady = () => !!G;

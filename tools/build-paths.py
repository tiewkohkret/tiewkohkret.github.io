#!/usr/bin/env python3
"""สร้างโครงข่ายทางเดิน/ทางจักรยาน + เรือข้ามฟาก สำหรับระบบนำทางในเว็บ (assets/data/paths.json)

ข้อมูลจาก OpenStreetMap (© OpenStreetMap contributors, ODbL)
วิธีใช้:
  curl -o map.osm "https://api.openstreetmap.org/api/0.6/map?bbox=100.462,13.897,100.497,13.926"
  python3 tools/build-paths.py map.osm assets/data/paths.json

รูปแบบไฟล์ผลลัพธ์ (ย่อให้เล็ก):
  o: จุดอ้างอิง [lat0, lng0]  พิกัดจริง = lat0 + a/1e5, lng0 + b/1e5
  n: [a0, b0, a1, b1, ...]     พิกัดของจุดเชื่อม
  e: [u, v, flags, u, v, flags, ...]  เส้นเชื่อม  flags: 1 = เรือข้ามฟาก, 2 = บันได (จักรยานผ่านไม่ได้), 4 = ถนนใหญ่
  f: [[u, v, ชื่อท่าเรือต้นทาง, ชื่อท่าเรือปลายทาง], ...]  ข้อมูลเรือแต่ละเส้น
"""
import sys, json, math, xml.etree.ElementTree as ET
from collections import defaultdict

src, out = sys.argv[1], sys.argv[2]
root = ET.parse(src).getroot()
nodes = {n.get('id'): (float(n.get('lat')), float(n.get('lon'))) for n in root.iter('node')}
ntags = {n.get('id'): {t.get('k'): t.get('v') for t in n.findall('tag')} for n in root.iter('node') if n.find('tag') is not None}

WALK = {'footway', 'path', 'pedestrian', 'steps', 'cycleway', 'track', 'residential', 'service', 'unclassified',
        'tertiary', 'secondary', 'primary', 'living_street', 'tertiary_link', 'secondary_link', 'primary_link', 'road'}
BIG = {'primary', 'secondary', 'primary_link', 'secondary_link'}
FERRIES = {'124856999', '270796186', '352097803', '1243933301', '1235298034'}  # เรือข้ามฟาก (ไม่รวมเรือด่วน)

def dist(a, b):
    R = 6371000
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dp, dl = p2 - p1, math.radians(b[1] - a[1])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))

edges = {}  # (u,v) -> flags
ferry_ways = []
for w in root.iter('way'):
    t = {x.get('k'): x.get('v') for x in w.findall('tag')}
    refs = [n.get('ref') for n in w.findall('nd') if n.get('ref') in nodes]
    if w.get('id') in FERRIES:
        ferry_ways.append((w.get('id'), refs, t))
        continue
    hw = t.get('highway')
    if hw not in WALK: continue
    if t.get('foot') == 'no' or t.get('access') in ('private', 'no') and t.get('foot') not in ('yes', 'designated'): continue
    flag = (2 if hw == 'steps' else 0) | (4 if hw in BIG else 0)
    for a, b in zip(refs, refs[1:]):
        if a != b: edges[(a, b)] = flag

adj = defaultdict(set)
for (a, b) in edges: adj[a].add(b); adj[b].add(a)

def nearest(p, maxd=120):
    best, bd = None, maxd
    for nid in adj:
        d = dist(p, nodes[nid])
        if d < bd: best, bd = nid, d
    return best

def pier_name(nid):
    p = nodes[nid]; best, bd = '', 150
    for k, t in ntags.items():
        if t.get('amenity') == 'ferry_terminal' and t.get('name'):
            d = dist(p, nodes[k])
            if d < bd: best, bd = t['name'], d
    return best

ferry_info = []
for wid, refs, t in ferry_ways:
    a, b = refs[0], refs[-1]
    ends = []
    for e in (a, b):
        if e in adj: ends.append(e); continue
        nn = nearest(nodes[e])
        if nn is None: ends = None; break
        edges[(e, nn)] = 0; adj[e].add(nn); adj[nn].add(e); ends.append(e)
    if not ends: continue
    edges[(ends[0], ends[1])] = 1
    adj[ends[0]].add(ends[1]); adj[ends[1]].add(ends[0])
    ferry_info.append((ends[0], ends[1], pier_name(ends[0]), pier_name(ends[1])))

# เก็บเฉพาะกลุ่มเส้นทางที่เชื่อมกับเกาะ (ส่วนที่ใหญ่ที่สุดหลังรวมเรือ)
seen, comps = set(), []
for s in adj:
    if s in seen: continue
    comp, stack = [], [s]; seen.add(s)
    while stack:
        x = stack.pop(); comp.append(x)
        for y in adj[x]:
            if y not in seen: seen.add(y); stack.append(y)
    comps.append(comp)
comps.sort(key=len, reverse=True)
keep = set(comps[0])

ids = sorted(keep, key=lambda k: (nodes[k][0], nodes[k][1]))
index = {k: i for i, k in enumerate(ids)}
O = [13.9, 100.47]
n_out = []
for k in ids:
    la, lo = nodes[k]
    n_out += [round((la - O[0]) * 1e5), round((lo - O[1]) * 1e5)]
e_out = []
for (a, b), f in edges.items():
    if a in keep and b in keep: e_out += [index[a], index[b], f]
f_out = [[index[a], index[b], na, nb] for a, b, na, nb in ferry_info if a in keep]
json.dump({'o': O, 'n': n_out, 'e': e_out, 'f': f_out,
           'src': 'OpenStreetMap contributors (ODbL)'}, open(out, 'w'), separators=(',', ':'), ensure_ascii=False)
print('nodes', len(ids), 'edges', len(e_out) // 3, 'ferries', f_out, 'components', [len(c) for c in comps[:5]])

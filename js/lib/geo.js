// คำนวณระยะทาง (เมตร) แบบเส้นตรงบนผิวโลก
export function distance(a, b) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function nearest(origin, list, n = 5, exclude) {
  return list.filter((p) => p !== exclude && p.id !== exclude?.id)
    .map((p) => ({ item: p, d: distance(origin, p) }))
    .sort((x, y) => x.d - y.d).slice(0, n);
}

/** ลิงก์นำทางภายนอก (ผู้ใช้เลือกแอปเองได้) */
export function directionsUrl(p) {
  return `https://www.openstreetmap.org/directions?route=%3B${p.lat}%2C${p.lng}#map=17/${p.lat}/${p.lng}`;
}
export function geoUri(p, label) {
  return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
}

// ติดตามตำแหน่งผู้ใช้แบบต่อเนื่อง (เหมือนจุดสีฟ้าใน Google Maps)
// ─────────────────────────────────────────────────────────────
// • เริ่มเมื่อผู้ใช้กดปุ่มเท่านั้น ไม่ขอตำแหน่งเอง ไม่ส่งตำแหน่งไปที่ใด (ใช้ในเครื่องเท่านั้น)
// • ทิศที่หันหน้า: ใช้เข็มทิศของมือถือ ถ้าไม่มีใช้ทิศการเคลื่อนที่จาก GPS ตอนเดิน/ปั่น
// • ทำงานต่อเนื่องแม้เปลี่ยนหน้า จนกว่าผู้ใช้กด "หยุด"
// ─────────────────────────────────────────────────────────────

const st = {
  active: false, loc: null, heading: null, headingSrc: null, at: 0,
  watchId: null, listeners: new Set(), compass: false, lastCompassAt: 0,
};

const emit = () => st.listeners.forEach((fn) => { try { fn(st); } catch (e) { console.warn(e); } });

function screenAngle() {
  return (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (window.orientation || 0);
}

// ── เข็มทิศ ──
let rafPending = false;
function onOrient(e) {
  let h = null;
  if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading; // iOS (ทิศจริงแล้ว)
  else if (e.absolute && typeof e.alpha === 'number') h = 360 - e.alpha; // Android (deviceorientationabsolute)
  if (h == null || Number.isNaN(h)) return;
  h = (h + screenAngle() + 360) % 360;
  st.heading = h; st.headingSrc = 'compass'; st.lastCompassAt = Date.now();
  if (!rafPending) { rafPending = true; requestAnimationFrame(() => { rafPending = false; emit(); }); }
}

/** เปิดเข็มทิศ — ต้องเรียกจากการกดปุ่มโดยตรง (iPhone ต้องขออนุญาต) */
export async function enableCompass() {
  if (st.compass) return true;
  try {
    const DOE = window.DeviceOrientationEvent;
    if (!DOE) return false;
    // ฟังก่อนเสมอ (ถ้าเครื่องไม่อนุญาต ก็แค่ไม่มีข้อมูลส่งมา → ใช้ทิศจาก GPS แทน)
    if ('ondeviceorientationabsolute' in window) window.addEventListener('deviceorientationabsolute', onOrient);
    else window.addEventListener('deviceorientation', onOrient);
    st.compass = true;
    if (typeof DOE.requestPermission === 'function') {
      try { return (await DOE.requestPermission()) === 'granted'; } catch { return false; }
    }
    return true;
  } catch { return false; }
}
function disableCompass() {
  window.removeEventListener('deviceorientationabsolute', onOrient);
  window.removeEventListener('deviceorientation', onOrient);
  st.compass = false;
}

// ── GPS ──
function onPos(pos) {
  const c = pos.coords;
  st.loc = { lat: c.latitude, lng: c.longitude, acc: c.accuracy, speed: c.speed };
  st.at = Date.now();
  // ไม่มีเข็มทิศ (หรือเข็มทิศเงียบไป) → ใช้ทิศการเคลื่อนที่ เมื่อเดินเร็วกว่า ~2.5 กม./ชม.
  const compassFresh = Date.now() - st.lastCompassAt < 3000;
  if (!compassFresh && typeof c.heading === 'number' && !Number.isNaN(c.heading) && (c.speed || 0) > 0.7) {
    st.heading = c.heading; st.headingSrc = 'gps';
  }
  emit();
}

/** เริ่มติดตาม → resolve เมื่อได้ตำแหน่งแรก */
export function startTracking() {
  if (!navigator.geolocation) return Promise.reject(new Error('unsupported'));
  if (st.active && st.loc) return Promise.resolve(st.loc);
  return new Promise((resolve, reject) => {
    let first = true;
    st.active = true;
    st.watchId = navigator.geolocation.watchPosition((pos) => {
      onPos(pos);
      if (first) { first = false; resolve(st.loc); }
    }, (err) => {
      if (err.code === 1) { stopTracking(); if (first) { first = false; reject(err); } } // ไม่อนุญาต
      else if (first && !st.loc) { first = false; stopTracking(); reject(err); }
      // หาสัญญาณไม่เจอชั่วคราวหลังจากเริ่มแล้ว → รอต่อ (จุดจะเป็นสีเทาเมื่อข้อมูลเก่า)
    }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
    emit();
  });
}

export function stopTracking() {
  if (st.watchId != null) navigator.geolocation.clearWatch(st.watchId);
  st.watchId = null; st.active = false; st.heading = null; st.headingSrc = null;
  disableCompass();
  emit();
}

export const tracker = {
  get active() { return st.active; },
  get loc() { return st.loc; },
  get heading() { return st.heading; },
  get stale() { return !st.at || Date.now() - st.at > 30000; },
  subscribe(fn) { st.listeners.add(fn); return () => st.listeners.delete(fn); },
};

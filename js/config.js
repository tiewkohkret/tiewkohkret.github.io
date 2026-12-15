// ค่าตั้งค่าหลักของระบบ — แก้ไขที่ไฟล์นี้ได้โดยไม่ต้องแตะโค้ดส่วนอื่น
export const CONFIG = {
  appVersion: '1.14.1',
  defaultLang: 'th',
  storageKey: 'kohkret.db.v1',

  map: {
    // จุดกึ่งกลางของเกาะเกร็ดโดยประมาณ (ใช้จัดมุมมองเริ่มต้นเท่านั้น)
    center: [13.9095, 100.4815],
    zoom: 15,
    minZoom: 14,
    maxZoom: 19,
    // ขอบเขตการเลื่อนแผนที่ (ครอบคลุมเกาะและท่าเรือฝั่งปากเกร็ด)
    bounds: [[13.893, 100.455], [13.930, 100.505]],
    // ผู้ให้บริการภาพแผนที่: ใช้ตัวแรก ถ้าโหลดไม่ได้ จะเปลี่ยนไปตัวถัดไปอัตโนมัติ
    // OSM เป็นหลัก (ต้องมี Referer จึงใช้ไม่ได้เมื่อเปิดไฟล์จากเครื่องโดยตรง → สลับไป CARTO)
    // หมายเหตุ: CARTO ส่งภาพ "API KEY REQUIRED" ให้เว็บไซต์ที่ไม่ได้ลงทะเบียน จึงไม่ใช้เป็นตัวหลัก
    tiles: [
      { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', maxZoom: 19,
        // ข้อความเดียวกับแผนที่ฝัง เพื่อไม่ให้ขึ้นซ้ำสองครั้ง
        attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' },
      { url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', maxZoom: 20, subdomains: 'abcd',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>' },
    ],
  },

  // อายุของรายงาน (ชั่วโมง) — ใช้แยก "ข้อมูลล่าสุด" ออกจาก "ข้อมูลเก่า" และ "หมดอายุ"
  reportFreshness: {
    flood: { staleAfterHours: 6, expireAfterHours: 24 },
    waste: { staleAfterHours: 72, expireAfterHours: 24 * 14 },
  },

  // ระยะ (เมตร) ที่ถือว่ารายงานน้ำท่วมส่งผลต่อสถานที่/เส้นทาง
  floodImpactRadius: 150,

  // ความเร็วเฉลี่ย (กม./ชม.) ใช้ประมาณเวลาในระบบแนะนำเส้นทาง
  speedKmh: { walk: 4, bike: 10 },
  // ตัวคูณเผื่อทางคดเคี้ยว (ระยะเส้นตรง × ค่านี้)
  pathFactor: 1.35,


  maxPhotoPx: 800,
};

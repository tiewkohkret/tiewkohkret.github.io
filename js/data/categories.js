// หมวดหมู่หมุดบนแผนที่: สี + ไอคอน + รูปทรง (ไม่สื่อความด้วยสีเพียงอย่างเดียว)
// group ใช้จัดกลุ่มในตัวกรอง / layer ใช้เปิด-ปิดชั้นข้อมูล
export const CATEGORIES = [
  { id: 'attraction', icon: 'landmark',      color: '#B5532A', shape: 'pin',    group: 'see',     layer: 'places' },
  { id: 'village',    icon: 'house',         color: '#5E7D2E', shape: 'pin',    group: 'see',     layer: 'places' },
  { id: 'temple',     icon: 'church',        color: '#8A5A00', shape: 'pin',    group: 'see',     layer: 'places' },
  { id: 'restaurant', icon: 'utensils',      color: '#C2410C', shape: 'pin',    group: 'eat',     layer: 'places' },
  { id: 'cafe',       icon: 'coffee',        color: '#9A3412', shape: 'pin',    group: 'eat',     layer: 'places' },
  { id: 'shop',       icon: 'shopping-bag',  color: '#7C4A2D', shape: 'pin',    group: 'shop',    layer: 'places' },
  { id: 'pottery',    icon: 'amphora',       color: '#A14A1E', shape: 'pin',    group: 'shop',    layer: 'places' },
  { id: 'stay',       icon: 'bed',           color: '#7A4E8C', shape: 'pin',    group: 'service', layer: 'places' },
  { id: 'workshop',   icon: 'hand',          color: '#6D4C9F', shape: 'pin',    group: 'do',      layer: 'places' },
  { id: 'checkin',    icon: 'camera',        color: '#BE185D', shape: 'pin',    group: 'see',     layer: 'places' },
  { id: 'viewpoint',  icon: 'binoculars',    color: '#2F7D4F', shape: 'pin',    group: 'see',     layer: 'places' },
  { id: 'pier',       icon: 'ship',          color: '#1D6FA3', shape: 'square', group: 'service', layer: 'services' },
  { id: 'bike',       icon: 'bike',          color: '#0F766E', shape: 'square', group: 'service', layer: 'services' },
  { id: 'office',     icon: 'building-2',    color: '#334155', shape: 'square', group: 'service', layer: 'services' },
  { id: 'atm',        icon: 'banknote',      color: '#1E6B52', shape: 'square', group: 'service', layer: 'services' },
  { id: 'health',     icon: 'cross',         color: '#C0262D', shape: 'square', group: 'service', layer: 'services' },
  { id: 'toilet',     icon: 'toilet',        color: '#475569', shape: 'square', group: 'service', layer: 'services' },
  { id: 'bin',        icon: 'trash-2',       color: '#3F7D20', shape: 'square', group: 'service', layer: 'bins' },
];

// ชั้นข้อมูลรายงาน (ไม่ใช่สถานที่)
export const REPORT_LAYERS = [
  { id: 'waste', icon: 'trash-2', color: '#7A5C12', shape: 'triangle' },
  { id: 'flood', icon: 'waves',   color: '#1D6FA3', shape: 'diamond' },
];

export const LAYERS = ['places', 'services', 'bins', 'waste', 'flood', 'routes'];

// ระดับน้ำท่วม: สี + ตัวเลข + ลวดลาย (ไม่พึ่งสีอย่างเดียว)
export const FLOOD_LEVELS = [
  { id: 'green',  n: 1, color: '#2F7D4F', text: '#fff' },
  { id: 'yellow', n: 2, color: '#E0B100', text: '#2B2116' },
  { id: 'orange', n: 3, color: '#E06B10', text: '#fff' },
  { id: 'red',    n: 4, color: '#B42318', text: '#fff' },
];

// ความสามารถในการสัญจร — แยกจากระดับน้ำ
export const PASSABILITY = ['walk_ok', 'walk_careful', 'bike_no', 'closed', 'unknown'];

export const WASTE_TYPES = ['general', 'plastic', 'foam', 'organic', 'bulky', 'hazard', 'other'];
export const WASTE_AMOUNTS = ['small', 'medium', 'large'];
export const WASTE_STATUS = ['pending', 'verified', 'in_progress', 'resolved'];

export const REQUEST_STATUS = ['pending', 'reviewing', 'approved', 'rejected'];

export const VOICE_CATEGORIES = ['spots', 'shops', 'transport', 'facilities', 'clean', 'safety', 'flood', 'promo', 'other'];
export const VOICE_STATUS = ['received', 'considering', 'forwarded', 'in_progress', 'done'];
export const USER_GROUPS = ['tourist', 'resident', 'owner'];

export const EDIT_FIELDS = ['name', 'hours', 'contact', 'price', 'products', 'description', 'history', 'location', 'photo', 'closed', 'other'];

export const ACCESS_STATUS = ['open', 'limited', 'closed', 'unknown'];

export const getCategory = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
export const getFloodLevel = (id) => FLOOD_LEVELS.find((l) => l.id === id) || FLOOD_LEVELS[0];

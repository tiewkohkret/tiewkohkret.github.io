// ข้อมูลเริ่มต้นของเว็บไซต์ (ครอบคลุมทั้งเกาะเกร็ด 7 หมู่บ้าน)
// ─────────────────────────────────────────────────────────────
// หลักการ:
//  • ชื่อและพิกัดทุกจุดมาจาก OpenStreetMap (coordStatus: 'osm') — ไม่เดาพิกัด
//  • "ความเป็นมา" เขียนจากแหล่งสาธารณะที่อ้างอิงได้ (ลิงก์ใน sourceLinks) เท่านั้น
//    ถ้าค้นแล้วไม่พบ จะเขียนตรง ๆ ว่ายังไม่พบข้อมูลที่ยืนยันได้ ไม่แต่งเพิ่ม
//  • ร้านค้า: ใส่เฉพาะชื่อ/ประเภท/ตำแหน่งจาก OSM ไม่แต่งเวลาเปิด ราคา หรือประวัติร้าน
//  • ภาพถ่ายจาก Wikimedia Commons (photoKey → js/data/photos.js) แสดงเครดิตผู้ถ่ายเสมอ
//  • ไม่มีรายงานน้ำท่วม/ขยะ/ความคิดเห็นตั้งต้น — มีเฉพาะที่ผู้ใช้ส่งจริง
// ─────────────────────────────────────────────────────────────

const T = (th, en, zh) => ({ th, en, zh });
const PENDING = T('รอข้อมูลจากชุมชน / เจ้าของสถานที่', 'Awaiting information from the community / owner', '等待社区或业主提供信息');
const NO_HIST = T('ยังไม่พบประวัติที่ยืนยันได้จากแหล่งข้อมูลสาธารณะ หากคุณทราบความเป็นมา กด "แจ้งแก้ไขข้อมูล" เพื่อช่วยเพิ่มได้',
  'No verifiable history found in public sources yet. If you know the story, tap "Suggest an edit" to add it.',
  '尚未在公开资料中找到可核实的历史。如果您了解，请点击“建议修改”补充。');
const SHOP_HIST = T('ร้านในชุมชน ยังไม่มีข้อมูลความเป็นมาของร้าน — เจ้าของร้านเพิ่มได้ผ่าน "แจ้งแก้ไขข้อมูล"',
  'A local business. No shop history yet — the owner can add it via "Suggest an edit".',
  '社区店铺，暂无店铺历史，店主可通过“建议修改”补充。');
const SRC_OSM = T('ชื่อและพิกัดจาก OpenStreetMap · ความเป็นมาสรุปจากแหล่งสาธารณะตามลิงก์ด้านล่าง (รอตรวจสอบกับชุมชน)', 'Name & position from OpenStreetMap · history summarised from the public sources linked below (pending community check)', '名称与位置来自 OpenStreetMap · 历史摘自下方公开来源（待社区核实）');
const SRC_OSM_ONLY = T('ชื่อและพิกัดจาก OpenStreetMap เท่านั้น ยังไม่มีรายละเอียดอื่น', 'Name & position from OpenStreetMap only — no other details yet', '仅有 OpenStreetMap 的名称与位置，暂无其他信息');
const SRC_VILLAGE = T('ชื่อหมู่บ้านตามเว็บไซต์ อบต.เกาะเกร็ด · ตำแหน่งจุดกลางหมู่บ้านจาก OpenStreetMap (เป็นจุดอ้างอิง ไม่ใช่ขอบเขต)', 'Village names per the Ko Kret SAO website · village centre point from OpenStreetMap (a reference point, not a boundary)', '村名依据格叻岛区行政机构网站 · 村中心点来自 OpenStreetMap（仅为参考点，非边界）');

const SRC_FERRY = T('ตำแหน่งท่าเรือ เส้นทางเรือ เวลา และค่าโดยสาร (ถ้ามี) จาก OpenStreetMap · เวลาเดินเรืออาจเปลี่ยน โปรดสอบถามที่ท่าเรือ', 'Pier positions, ferry lines, hours and fares (where recorded) from OpenStreetMap · schedules can change, please check at the pier', '码头位置、航线、时间与票价（如有）来自 OpenStreetMap · 时刻可能变动，请在码头确认');
const H_MAIN = T('จันทร์–เสาร์ 05:00–21:30 · อาทิตย์ 05:00–21:00', 'Mon–Sat 05:00–21:30 · Sun 05:00–21:00', '周一至周六 05:00–21:30 · 周日 05:00–21:00');
const H_KLANG = T('ทุกวัน 04:30–21:00', 'Daily 04:30–21:00', '每天 04:30–21:00');
const H_BANGCHAK = T('ทุกวัน 06:00–19:00', 'Daily 06:00–19:00', '每天 06:00–19:00');
const H_LOPCHAI = T('เสาร์–อาทิตย์ และวันหยุดนักขัตฤกษ์ 08:00–17:00', 'Sat–Sun & public holidays 08:00–17:00', '周六、周日及公众假期 08:00–17:00');
const H_EXPRESS = T('จันทร์–ศุกร์ ช่วงเช้าและเย็น (ตรวจสอบตารางก่อนเดินทาง)', 'Mon–Fri, morning & evening rush hours (check timetable)', '周一至周五早晚高峰（请先查时刻表）');
const P_LOPCHAI = T('10 บาท', '10 baht', '10 泰铢');
const ASK_PRICE = T('สอบถามค่าโดยสารที่ท่าเรือ', 'Ask the fare at the pier', '票价请在码头询问');
const L_FERRY_MAIN = { label: 'OSM: เรือข้ามฟากเกาะเกร็ด', url: 'https://www.openstreetmap.org/way/124856999' };
const L_FERRY_KLANG = { label: 'OSM: เรือข้ามฟากวัดกลางเกร็ด–ป่าฝ้าย', url: 'https://www.openstreetmap.org/way/270796186' };
const L_FERRY_BANGCHAK = { label: 'OSM: เรือข้ามฟากวัดบางจาก–วัดเสาธงทอง', url: 'https://www.openstreetmap.org/way/352097803' };
const L_FERRY_LOPCHAI = { label: 'OSM: เรือตลาดเก่าปากเกร็ด–บ้านโอ่งอ่าง', url: 'https://www.openstreetmap.org/way/1243933301' };
const L_EXPRESS = { label: 'OSM: เรือด่วนพิเศษธงเขียว', url: 'https://www.openstreetmap.org/relation/2403872' };
const L_EXPRESS_OP = { label: 'เรือด่วนเจ้าพระยา', url: 'https://www.chaophrayaexpressboat.com/' };
const L_OSM = { label: 'OpenStreetMap', url: 'https://www.openstreetmap.org/#map=16/13.9090/100.4810' };
const L_WP_PORAMAI = { label: 'Wikipedia: Wat Paramaiyikawat', url: 'https://en.wikipedia.org/wiki/Wat_Paramaiyikawat' };
const L_WP_KOKRET = { label: 'Wikipedia: Ko Kret', url: 'https://en.wikipedia.org/wiki/Ko_Kret' };
const L_WP_TH = { label: 'วิกิพีเดีย: เกาะเกร็ด', url: 'https://th.wikipedia.org/wiki/%E0%B9%80%E0%B8%81%E0%B8%B2%E0%B8%B0%E0%B9%80%E0%B8%81%E0%B8%A3%E0%B9%87%E0%B8%94' };
const L_SILPA = { label: 'ศิลปวัฒนธรรม: เจดีย์เอียง', url: 'https://www.silpa-mag.com/history/article_6198' };
const L_SILPA_ISLAND = { label: 'ศิลปวัฒนธรรม: คลองลัดเกร็ด', url: 'https://www.silpa-mag.com/history/article_139510' };
const L_SAO = { label: 'อบต.เกาะเกร็ด: ข้อมูลหมู่บ้าน', url: 'https://www.kohkred-sao.go.th/public/list/data/index/menu/1168' };
const L_SAC = { label: 'ศูนย์มานุษยวิทยาสิรินธร: วิกิชุมชนเกาะเกร็ด', url: 'https://wikicommunity.sac.or.th/community/358' };
const L_SAC_LK = { label: 'ศูนย์มานุษยวิทยาสิรินธร: บ้านลัดเกร็ด', url: 'https://wikicommunity.sac.or.th/community/1875' };
const L_MATICHON = { label: 'มติชน: พหุวัฒนธรรม 3 ชาติพันธุ์ของเกาะเกร็ด', url: 'https://www.matichon.co.th/education/news_1530943' };
const L_TRUE_MON = { label: 'TrueID: วัดมอญเกาะเกร็ด', url: 'https://travel.trueid.net/detail/Ngxrr1lz1q9R' };
const L_TRUE_SAO = { label: 'TrueID: วัดเสาธงทอง', url: 'https://travel.trueid.net/detail/gY1L5v5oDQXN' };
const L_LOVE_CHIM = { label: 'LoveThailand: วัดฉิมพลีสุทธาวาส', url: 'https://www.lovethailand.org/travel/-/24-%E0%B8%99%E0%B8%99%E0%B8%97%E0%B8%9A%E0%B8%B8%E0%B8%A3%E0%B8%B5/1810-%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B8%89%E0%B8%B4%E0%B8%A1%E0%B8%9E%E0%B8%A5%E0%B8%B5%E0%B8%AA%E0%B8%B8%E0%B8%97%E0%B8%98%E0%B8%B2%E0%B8%A7%E0%B8%B2%E0%B8%AA.html' };
const L_KHAOSOD = { label: 'ข่าวสด: วัดศาลากุล', url: 'https://www.khaosod.co.th/newspaper-column/amulets/news_1771559' };
const L_THAIPOST = { label: 'ไทยโพสต์: ปั้นภูมิปัญญาจากดิน', url: 'https://www.thaipost.net/softpower/1041373/' };
const L_THAIJO = { label: 'วารสาร: ลวดลายเครื่องปั้นดินเผาเกาะเกร็ด', url: 'https://so02.tci-thaijo.org/index.php/jica/article/view/94218' };
const L_WV = { label: 'Wikivoyage: Ko Kret', url: 'https://en.wikivoyage.org/wiki/Ko_Kret' };

const base = {
  photos: [], photoKey: null, history: NO_HIST, products: [], activities: [], hours: null, price: null,
  contact: null, access: 'unknown', coordStatus: 'osm', infoStatus: 'unverified', sourceLinks: [L_OSM],
  featured: false, hiddenGem: false, popularity: 2, visitMinutes: 20, published: true,
  updatedAt: '2026-12-13T09:00:00+07:00',
};
const pier = (id, lat, lng, th, en, zh, sumTh, sumEn, sumZh, extra = {}) => ({ ...base, id, category: 'pier', lat, lng, visitMinutes: 5, access: 'open',
  name: T(th, en, zh), summary: T(sumTh, sumEn, sumZh), description: PENDING, history: NO_HIST, source: SRC_OSM_ONLY, ...extra });
const shop = (id, category, lat, lng, name, sum, extra = {}) => ({ ...base, id, category, lat, lng, name, summary: sum,
  description: PENDING, history: SHOP_HIST, source: SRC_OSM_ONLY, visitMinutes: 30, ...extra });
const village = (id, no, lat, lng, th, en, zh, sum, desc, hist, links, extra = {}) => ({ ...base, id, category: 'village', lat, lng, visitMinutes: 5, access: 'open',
  villageNo: no, name: T(`${th} (หมู่ที่ ${no})`, `${en} (Village ${no})`, `${zh}（第${no}村）`), summary: sum, description: desc, history: hist,
  source: SRC_VILLAGE, sourceLinks: [L_SAO, ...links, L_OSM], ...extra });

const MON_SETTLE = T(
  'ชาวมอญตั้งถิ่นฐานบนเกาะเกร็ดตั้งแต่สมัยกรุงธนบุรีถึงต้นกรุงรัตนโกสินทร์ และในสมัยรัชกาลที่ 2 (พ.ศ. 2358) มีชาวมอญอพยพมาอยู่ที่ปากเกร็ดอีกระลอกหนึ่ง',
  'Mon people settled on Ko Kret from the Thonburi period into early Rattanakosin, and another wave of Mon refugees came to Pak Kret under King Rama II (1815).',
  '孟族人自吞武里时期至曲克里王朝初期定居格叻岛；拉玛二世时期（1815年）又有一批孟族难民迁至北革。');

export const SEED_PLACES = [
  // ════════ วัดและสถานที่สำคัญ ════════
  { ...base, id: 'p-mutao', category: 'checkin', lat: 13.91330, lng: 100.49040, popularity: 3, featured: true, visitMinutes: 15, photoKey: 'mutao', access: 'open',
    name: T('เจดีย์มุเตา (เจดีย์เอียง)', 'Mutao Pagoda (Leaning Pagoda)', '慕道塔（斜塔）'),
    summary: T('เจดีย์ทรงมอญสีขาวที่หัวแหลมของเกาะ ริมแม่น้ำเจ้าพระยา สัญลักษณ์ของเกาะเกร็ด', 'A white Mon-style pagoda on the tip of the island by the Chao Phraya — the symbol of Koh Kret', '位于岛尖、湄南河畔的白色孟族风格佛塔，是格叻岛的象征'),
    description: T('เจดีย์ของวัดปรมัยยิกาวาส ตั้งอยู่มุมเกาะตรงที่แม่น้ำเจ้าพระยาบรรจบคลองลัดเกร็ด เดินจากท่าเรือวัดปรมัยฯ เพียงไม่กี่นาที เป็นจุดถ่ายรูปยอดนิยมที่สุดของเกาะ',
      'Part of Wat Paramaiyikawat, on the corner where the Chao Phraya meets the Lat Kret canal — a few minutes’ walk from the Wat Paramai pier and the island’s most popular photo spot.',
      '属于波罗迈耶卡瓦寺，位于湄南河与叻格运河交汇的岛角，离波罗迈寺码头步行几分钟，是岛上最受欢迎的拍照点。'),
    history: T('สร้างตามแบบเจดีย์มุเตา (ชเวมอดอ) แห่งเมืองหงสาวดีของมอญ ภาพถ่ายเก่าสมัยรัชกาลที่ 5 แสดงว่าเดิมเจดีย์ตั้งตรง ต่อมาตลิ่งทรุดพังทำให้องค์เจดีย์เอียงอย่างที่เห็นในปัจจุบัน จึงถูกเรียกว่า "เจดีย์เอียง" ส่วนคลองลัดเกร็ดที่อยู่ข้าง ๆ ขุดขึ้นเมื่อ พ.ศ. 2265 ในสมัยพระเจ้าท้ายสระ เพื่อลัดทางน้ำ จนพื้นที่ตรงนี้กลายเป็นเกาะ',
      'Modelled on the Mutao (Shwemawdaw) pagoda of the Mon city of Hongsawadi (Bago). Photos from the reign of King Rama V show it standing upright; the riverbank later subsided and the pagoda tilted, hence "the leaning pagoda". The Lat Kret canal beside it was dug in 1722 under King Thai Sa as a shortcut, which turned this land into an island.',
      '仿照孟族汉沙瓦底（勃固）的慕道塔（瑞摩屠塔）而建。拉玛五世时期的老照片显示佛塔原本直立，后因河岸下沉而倾斜，故称“斜塔”。旁边的叻格运河于1722年泰沙王时期开凿以截弯取直，使这片土地成为岛屿。'),
    activities: [T('ถ่ายภาพริมแม่น้ำ', 'Riverside photography', '河畔拍照'), T('ชมพระอาทิตย์ตกริมเจ้าพระยา', 'Sunset over the Chao Phraya', '湄南河日落')], price: T('ไม่มีค่าใช้จ่าย', 'Free', '免费'),
    coordStatus: 'osm-approx', source: SRC_OSM, sourceLinks: [L_SILPA, L_SILPA_ISLAND, L_WP_KOKRET, L_OSM] },

  { ...base, id: 'p-poramai', category: 'temple', lat: 13.91269, lng: 100.49007, popularity: 3, featured: true, visitMinutes: 40, photoKey: 'poramai', access: 'open',
    name: T('วัดปรมัยยิกาวาสวรวิหาร (วัดปากอ่าว)', 'Wat Paramaiyikawat (Wat Pak Ao)', '波罗迈耶卡瓦寺（巴奥寺）'),
    summary: T('พระอารามหลวงศิลปะมอญ วัดสำคัญที่สุดของเกาะเกร็ด อยู่ติดท่าเรือฝั่งเกาะ', 'A royal temple in Mon style, the most important temple on Koh Kret, right by the island pier', '孟族风格的皇家寺院，格叻岛最重要的寺庙，紧邻岛上码头'),
    description: T('ภายในวิหารมีพระพุทธไสยาสน์สมัยอยุธยาตอนปลาย และ "พระนนทมุนินทร์" พระพุทธรูปประจำจังหวัดนนทบุรี มีระเบียงคดและพิพิธภัณฑ์ศิลปวัตถุมอญ โปรดแต่งกายสุภาพ ถอดรองเท้าก่อนเข้าอาคาร',
      'The vihara houses a late-Ayutthaya reclining Buddha and "Phra Nonthamunin", the provincial Buddha image of Nonthaburi. There is a cloister and a museum of Mon artefacts. Please dress modestly and remove shoes before entering buildings.',
      '佛殿内有阿瑜陀耶晚期的卧佛与暖武里府府佛“帕暖塔穆宁”，另有回廊与孟族文物博物馆。请着装得体，进殿前脱鞋。'),
    history: T('เดิมชื่อ "วัดปากอ่าว" เป็นวัดมอญและเป็นศูนย์กลางของชุมชนมอญบนเกาะ (หมู่ 1, 6 และ 7) รัชกาลที่ 5 ทรงปฏิสังขรณ์และพระราชทานชื่อใหม่ว่า "ปรมัยยิกาวาส" เพื่ออุทิศพระราชกุศลแด่สมเด็จพระศรีสุริเยนทรามาตย์ กุฏิเจ้าอาวาสหลังเดิมได้ปรับเป็น "หอไทยนิทัศน์" จัดแสดงศิลปวัตถุมอญและเครื่องปั้นดินเผาของเกาะเกร็ด',
      'Originally "Wat Pak Ao", a Mon temple and the centre of the island’s Mon community (villages 1, 6 and 7). King Rama V restored it and gave it the new name "Paramaiyikawat", dedicating the merit to Queen Sri Suriyendra. The former abbot’s residence is now "Ho Thai Nithat", displaying Mon artefacts and Ko Kret pottery.',
      '旧称“巴奥寺”，是孟族寺庙，也是岛上孟族社区（第1、6、7村）的中心。拉玛五世修缮此寺并赐名“波罗迈耶卡瓦”，以功德献给诗素里央王后。旧住持寮房现为“泰尼塔展馆”，展出孟族文物与格叻岛陶器。'),
    activities: [T('ชมศิลปะมอญ', 'See Mon art', '欣赏孟族艺术'), T('ชมพิพิธภัณฑ์', 'Visit the museum', '参观博物馆'), T('ไหว้พระนอน', 'Pay respect to the reclining Buddha', '参拜卧佛')],
    source: SRC_OSM, sourceLinks: [L_WP_PORAMAI, L_SAC, L_THAIPOST, L_OSM] },

  { ...base, id: 'p-phailom', category: 'temple', lat: 13.91256, lng: 100.48573, popularity: 1, hiddenGem: true, visitMinutes: 20,
    name: T('วัดไผ่ล้อม', 'Wat Phai Lom', '派隆寺'),
    summary: T('วัดมอญริมน้ำฝั่งเหนือของเกาะ มีท่าเรือของวัด', 'A Mon temple on the north shore with its own pier', '岛北岸的孟族寺庙，设有寺庙码头'),
    description: T('อยู่ในย่านชุมชนมอญฝั่งเหนือ เดินต่อจากโรงปั้นป้าตุ่มได้ คนไม่พลุกพล่านเท่าวัดปรมัยฯ เหมาะแวะไหว้พระเงียบ ๆ',
      'In the Mon neighbourhood on the north side, a short walk on from the Pa Tum pottery. Quieter than Wat Paramai — good for a calm stop.',
      '位于北侧孟族社区，从巴吞陶坊步行即到。比波罗迈寺清静，适合安静参拜。'),
    history: T('เป็นหนึ่งในวัดของชาวมอญบนเกาะเกร็ด (ร่วมกับวัดปรมัยยิกาวาสและวัดเสาธงทอง) สังเกตได้จาก "เสาหงส์" ตามแบบวัดมอญ ยังไม่พบข้อมูลปีที่สร้างหรือผู้สร้างที่ยืนยันได้',
      'One of the Mon temples of Ko Kret (with Wat Paramai and Wat Sao Thong Thong), recognisable by its Mon-style hamsa pole. Its founding date and founder are not confirmed in public sources.',
      '格叻岛的孟族寺庙之一（与波罗迈寺、绍通通寺并列），可从孟族风格的“神鹅柱”辨认。建寺年代与建造者尚无可靠资料。'),
    source: SRC_OSM, sourceLinks: [L_TRUE_MON, L_MATICHON, L_OSM] },

  { ...base, id: 'p-saothong', category: 'temple', lat: 13.91386, lng: 100.48282, popularity: 1, hiddenGem: true, visitMinutes: 20, photoKey: 'saothong',
    name: T('วัดเสาธงทอง', 'Wat Sao Thong Thong', '绍通通寺'),
    summary: T('วัดมอญริมแม่น้ำฝั่งเหนือ ใกล้ท่าเรือข้ามฟากวัดเสาธงทอง', 'A Mon temple on the north shore, next to its ferry pier', '岛北侧的孟族寺庙，紧邻寺庙渡口'),
    description: T('อยู่ในหมู่ที่ 6 บ้านเสาธงทอง ข้างวัดมีศาลใต้ต้นยางใหญ่ที่ชาวบ้านนับถือ เข้าได้อีกทางจากท่าเรือข้ามฟากวัดเสาธงทอง',
      'In Village 6 (Ban Sao Thong Thong). Beside the temple is a shrine under a large yang tree revered by locals. Also reachable by its own ferry pier.',
      '位于第6村绍通通村。寺旁大龙脑香树下有村民供奉的神龛。也可从寺庙渡口直接到达。'),
    history: T('เป็นวัดของชาวมอญเกาะเกร็ด มีศาลกุมารสององค์อยู่ใต้ต้นยางใหญ่ ซึ่งชาวบ้านเล่าว่ามีอายุราว 200 ปี (ข้อมูลจากคำบอกเล่า) ยังไม่พบปีที่สร้างวัดที่ยืนยันได้',
      'A Mon temple of Ko Kret. A shrine to two kumara spirits stands under a big yang tree that locals say is about 200 years old (oral account). No confirmed founding date found.',
      '格叻岛孟族寺庙。大龙脑香树下有两尊童子神龛，村民相传此树约200岁（口述资料）。尚未找到可靠的建寺年代。'),
    source: SRC_OSM, sourceLinks: [L_TRUE_SAO, L_TRUE_MON, L_OSM] },

  { ...base, id: 'p-chan', category: 'temple', lat: 13.91299, lng: 100.47365, popularity: 1, hiddenGem: true, visitMinutes: 20,
    name: T('วัดจันทร์', 'Wat Chan', '占寺'),
    summary: T('วัดทางฝั่งตะวันตกของเกาะ ย่านบ้านท่าน้ำ นักท่องเที่ยวไปไม่มาก', 'A temple on the quiet west side, near Ban Tha Nam', '岛西侧、塔南村附近的寺庙，游客较少'),
    description: T('ฝั่งตะวันตกของเกาะเป็นสวนและบ้านเรือน บรรยากาศเงียบ เหมาะกับผู้ปั่นจักรยานรอบเกาะ', 'The west side is gardens and homes — calm and good for cyclists looping the island.', '岛西侧多为果园与民居，安静，适合环岛骑行。'),
    source: SRC_OSM_ONLY },

  { ...base, id: 'p-salakun', category: 'temple', lat: 13.90642, lng: 100.48316, popularity: 1, hiddenGem: true, visitMinutes: 20,
    name: T('วัดศาลากุล', 'Wat Sala Kun', '萨拉昆寺'),
    summary: T('วัดกลางเกาะ ใกล้โรงเรียนวัดศาลากุล', 'A temple in the middle of the island, near Wat Sala Kun School', '位于岛中部的寺庙，靠近萨拉昆寺学校'),
    description: T('อยู่ใจกลางเกาะ ระหว่างทางปั่นจักรยานฝั่งใต้ ใกล้ศาลาที่พักนักท่องเที่ยวและที่ทำการ อบต.เกาะเกร็ด',
      'In the middle of the island on the southern cycling path, near the visitor rest pavilion and the Ko Kret SAO office.',
      '位于岛中心、南部骑行道上，靠近游客休息亭与格叻岛区行政机构。'),
    history: T('ชื่อวัดสัมพันธ์กับชื่อเดิมของเกาะซึ่งเคยเรียกว่า "เกาะศาลากุน" และชื่อหมู่ที่ 2–3 (บ้านศาลากุลนอก/ใน) วัดนี้เป็นที่รู้จักในวงการพระเครื่องจากหลวงพ่อสุ่น จันทโชติ ข่าวระบุว่าเจดีย์เก่าสามองค์ของวัดไม่เหลือแล้ว',
      'The name echoes the island’s old name, "Ko Sala Kun", and Villages 2–3 (Ban Sala Kun Nok/Nai). The temple is known among amulet collectors for Luang Pho Sun Chanthachot; news reports say its three old chedis no longer survive.',
      '寺名与岛的旧称“萨拉昆岛”以及第2、3村（外/内萨拉昆村）相关。此寺因銮颇顺·詹塔措而在佛牌界知名；据报道寺内三座古塔已不复存在。'),
    source: SRC_OSM, sourceLinks: [L_WP_TH, L_KHAOSOD, L_OSM] },

  { ...base, id: 'p-chimphli', category: 'temple', lat: 13.90619, lng: 100.48981, popularity: 2, visitMinutes: 25, photoKey: 'chimphli',
    name: T('วัดฉิมพลีสุทธาวาส', 'Wat Chimphli Sutthawat', '钦披素塔瓦寺'),
    summary: T('วัดเก่าริมน้ำฝั่งตะวันออก โบสถ์สมัยอยุธยาฐานโค้งแบบเรือสำเภา', 'An old riverside temple on the east side with an Ayutthaya-style ordination hall', '岛东侧河畔古寺，拥有阿瑜陀耶风格的戒堂'),
    description: T('เป็นจุดแวะของเรือเที่ยวรอบเกาะ ชมโบสถ์เก่า ใบเสมาหินชนวนขนาดใหญ่ และตุ๊กตาจีนเฝ้าประตู', 'A stop on round-island boat trips. See the old ordination hall, large slate boundary stones and Chinese guardian statues.', '环岛游船停靠点，可参观古戒堂、大型板岩界石与中式守门石像。'),
    history: T('เดิมชื่อ "วัดป่าฝ้าย" สร้างในสมัยอยุธยา เคยร้างไปช่วงหนึ่ง เชื่อกันว่าได้รับการบูรณะในสมัยรัชกาลที่ 2 และตั้งชื่อ "ฉิมพลี" ตามพระนามเดิมของพระองค์ (ฉิม) อุโบสถเป็นศิลปะอยุธยา ฐานโค้งแบบท้องเรือสำเภา ได้รับการกล่าวถึงว่าเป็นโบสถ์เก่าที่งามที่สุดแห่งหนึ่งของนนทบุรี พระประธานองค์เดิมถูกโจรกรรมไป',
      'Originally "Wat Pa Fai", built in the Ayutthaya period and abandoned for a time. It is believed to have been restored under King Rama II and named "Chimphli" after his birth name (Chim). The ordination hall is Ayutthaya-style with a junk-shaped curved base and is described as one of the most beautiful old halls in Nonthaburi. Its original principal Buddha images were stolen.',
      '旧称“巴菲寺”，建于阿瑜陀耶时期，曾一度荒废。相传拉玛二世时期得以修复，并以其原名“钦”命名为“钦披”。戒堂为阿瑜陀耶风格，底座呈帆船形弧线，被誉为暖武里最美的古戒堂之一。原主佛像已遭盗窃。'),
    source: SRC_OSM, sourceLinks: [L_LOVE_CHIM, L_WV, L_OSM] },

  { ...base, id: 'p-sala-rest', category: 'viewpoint', lat: 13.90291, lng: 100.48135, popularity: 1, hiddenGem: true, visitMinutes: 10, access: 'open',
    name: T('ศาลาที่พักนักท่องเที่ยว วัดศาลากุล', 'Visitor Rest Pavilion (Wat Sala Kun)', '游客休息亭（萨拉昆寺）'),
    summary: T('ศาลาพักทางฝั่งใต้ของเกาะ เหมาะแวะพักระหว่างปั่นจักรยาน', 'A rest pavilion in the south of the island, handy on a bike loop', '岛南部的休息亭，适合骑行途中歇脚'),
    description: T('จุดพักร่มรื่นกลางทางปั่นจักรยานฝั่งใต้ ใกล้ที่ทำการ อบต.เกาะเกร็ด', 'A shady stop on the southern cycling path, near the Ko Kret SAO office.', '南部骑行道上的阴凉歇脚处，靠近格叻岛区行政机构。'),
    source: SRC_OSM_ONLY },

  // ════════ 7 หมู่บ้านของตำบลเกาะเกร็ด ════════
  village('v-latkret', 1, 13.90861, 100.49042, 'บ้านลัดเกร็ด', 'Ban Lat Kret', '叻格村',
    T('ชุมชนฝั่งตะวันออกของเกาะ ริมคลองลัดเกร็ด', 'The community on the east side of the island, along the Lat Kret canal', '岛东侧、叻格运河沿岸的社区'),
    T('หมู่บ้านฝั่งคลองลัดเกร็ด ตรงข้ามตัวอำเภอปากเกร็ด เป็นหนึ่งในหมู่บ้านมอญของเกาะ', 'The village along the Lat Kret canal facing Pak Kret town — one of the island’s Mon villages.', '位于叻格运河沿岸、正对北革县城，是岛上的孟族村落之一。'),
    T('ชื่อหมู่บ้านมาจาก "คลองลัดเกร็ด" ที่ขุดเมื่อ พ.ศ. 2265 สมัยพระเจ้าท้ายสระ ซึ่งทำให้เกิดเกาะเกร็ด วิกิพีเดียบันทึกว่าหมู่ 1 ยังเรียกกันว่า "บ้านบนบ้านล่าง" หรือ "บ้านมอญ" ชาวมอญบนเกาะอยู่ในหมู่ 1, 6 และ 7 โดยมีวัดปรมัยยิกาวาสเป็นศูนย์กลาง ' + MON_SETTLE.th,
      'Named after the Lat Kret canal, dug in 1722 under King Thai Sa, which created the island. Wikipedia records that Village 1 is also called "Ban Bon Ban Lang" or "Ban Mon". The island’s Mon live in Villages 1, 6 and 7, centred on Wat Paramai. ' + MON_SETTLE.en,
      '村名源自1722年泰沙王时期开凿、造就格叻岛的叻格运河。维基百科记载第1村又称“上村下村”或“孟村”。岛上孟族人住在第1、6、7村，以波罗迈寺为中心。' + MON_SETTLE.zh),
    [L_SILPA_ISLAND, L_SAC_LK, L_WP_TH]),
  village('v-salakun-nok', 2, 13.90317, 100.48886, 'บ้านศาลากุลนอก', 'Ban Sala Kun Nok', '外萨拉昆村',
    T('ชุมชนฝั่งตะวันออกเฉียงใต้ ใกล้วัดฉิมพลีฯ และท่าเรือป่าฝ้าย', 'South-east community near Wat Chimphli and Pa Fai pier', '东南部社区，靠近钦披寺与巴菲码头'),
    T('ชุมชนเงียบ ๆ ริมน้ำฝั่งตะวันออกเฉียงใต้ ผ่านได้ระหว่างปั่นจักรยานรอบเกาะ', 'A quiet riverside community in the south-east, passed on the bike loop.', '东南部安静的河畔社区，环岛骑行时会经过。'),
    T('ชื่อ "ศาลากุล" สัมพันธ์กับชื่อเดิมของเกาะคือ "เกาะศาลากุน" และวัดศาลากุล (บางแหล่งสะกด "ศาลากุน") บนเกาะมีคนไทย คนมอญ และคนไทยมุสลิมอยู่ร่วมกัน ยังไม่พบประวัติเฉพาะของหมู่บ้านที่ยืนยันได้',
      '"Sala Kun" links to the island’s former name "Ko Sala Kun" and to Wat Sala Kun (some sources spell it "Sala Kun/Kul"). Thai, Mon and Thai Muslim communities live together on the island. No specific village history confirmed yet.',
      '“萨拉昆”与岛的旧称“萨拉昆岛”及萨拉昆寺相关。岛上泰族、孟族与泰国穆斯林共同生活。尚无可核实的本村专属历史。'),
    [L_WP_TH, L_MATICHON, L_SAC], { hiddenGem: true }),
  village('v-salakun-nai', 3, 13.90377, 100.47602, 'บ้านศาลากุลใน', 'Ban Sala Kun Nai', '内萨拉昆村',
    T('ชุมชนฝั่งใต้ค่อนไปทางตะวันตกของเกาะ', 'Community in the south-west of the island', '岛西南部的社区'),
    T('พื้นที่สวนและบ้านเรือนทางใต้ของเกาะ บรรยากาศเงียบ นักท่องเที่ยวไปน้อย', 'Gardens and homes in the south of the island — calm and little-visited.', '岛南部的果园与民居，安静少游客。'),
    T('ชื่อหมู่บ้านคู่กับหมู่ 2 (ศาลากุลนอก) และเกี่ยวข้องกับชื่อเดิม "เกาะศาลากุน" ยังไม่พบประวัติเฉพาะของหมู่บ้านที่ยืนยันได้',
      'Paired in name with Village 2 (Sala Kun Nok) and linked to the old name "Ko Sala Kun". No specific village history confirmed yet.',
      '与第2村（外萨拉昆）同名相对，与旧称“萨拉昆岛”有关。尚无可核实的本村专属历史。'),
    [L_WP_TH, L_SAC], { hiddenGem: true }),
  village('v-khlongsa', 4, 13.90854, 100.47051, 'บ้านคลองสระน้ำอ้อย', 'Ban Khlong Sa Nam Oi', '甘蔗池运河村',
    T('ชุมชนฝั่งตะวันตกสุดของเกาะ ริมแม่น้ำเจ้าพระยา', 'The far-west community on the Chao Phraya', '岛最西端、湄南河畔的社区'),
    T('ฝั่งตะวันตกของเกาะเป็นสวนผลไม้และบ้านริมน้ำ เป็นช่วงที่เงียบที่สุดของเส้นทางปั่นรอบเกาะ', 'The west side is orchards and riverside homes — the quietest stretch of the island loop.', '岛西侧多果园与河畔民居，是环岛路线最安静的一段。'),
    NO_HIST, [L_SAC], { hiddenGem: true }),
  village('v-thanam', 5, 13.91469, 100.47631, 'บ้านท่าน้ำ', 'Ban Tha Nam', '塔南村',
    T('ชุมชนฝั่งตะวันตกเฉียงเหนือ ใกล้วัดจันทร์', 'North-west community near Wat Chan', '西北部社区，靠近占寺'),
    T('ชุมชนริมน้ำฝั่งตะวันตกเฉียงเหนือ ห่างจากย่านท่องเที่ยวหลัก เหมาะกับคนที่อยากเห็นวิถีชีวิตริมน้ำแบบเงียบ ๆ', 'A riverside community in the north-west, away from the main tourist strip — for a quiet look at river life.', '西北部河畔社区，远离主要旅游街，适合安静体验河畔生活。'),
    NO_HIST, [L_SAC], { hiddenGem: true }),
  village('v-saothong', 6, 13.91388, 100.48299, 'บ้านเสาธงทอง', 'Ban Sao Thong Thong', '绍通通村',
    T('หมู่บ้านมอญรอบวัดเสาธงทอง ฝั่งเหนือของเกาะ', 'The Mon village around Wat Sao Thong Thong on the north side', '北侧绍通通寺周围的孟族村落'),
    T('ทางเดินริมน้ำฝั่งเหนือผ่านหมู่บ้านนี้ มีร้านขนมและเครื่องปั้นดินเผาเรียงรายช่วงวันหยุด', 'The north-shore walkway runs through here, lined with sweets and pottery stalls on weekends.', '北岸步道穿过此村，周末有甜点与陶器摊位。'),
    T('เป็นหนึ่งในหมู่บ้านมอญของเกาะ (หมู่ 1, 6, 7) ชื่อหมู่บ้านตรงกับชื่อวัดเสาธงทองซึ่งเป็นวัดมอญ ' + MON_SETTLE.th,
      'One of the island’s Mon villages (1, 6, 7), sharing its name with the Mon temple Wat Sao Thong Thong. ' + MON_SETTLE.en,
      '岛上孟族村落之一（第1、6、7村），与孟族寺庙绍通通寺同名。' + MON_SETTLE.zh),
    [L_SAC, L_TRUE_SAO], { photoKey: 'saothongOld' }),
  village('p-ongang', 7, 13.91316, 100.48826, 'บ้านโอ่งอ่าง', 'Ban Ong Ang', '翁昂村',
    T('หมู่บ้านมอญริมน้ำฝั่งเหนือ ระหว่างวัดปรมัยฯ กับวัดไผ่ล้อม ย่านเครื่องปั้นดินเผา', 'The Mon riverside village between Wat Paramai and Wat Phai Lom — the pottery quarter', '波罗迈寺与派隆寺之间的孟族河畔村落，陶器街区'),
    T('ช่วงที่คึกคักที่สุดของทางเดินรอบเกาะ มีโรงปั้น ร้านเครื่องปั้นดินเผา ร้านขนมและของกิน เดินจากท่าเรือวัดปรมัยฯ ได้เลย', 'The liveliest stretch of the island walkway, with pottery workshops, shops, sweets and food — walk straight from the Wat Paramai pier.', '环岛步道最热闹的一段，有陶坊、陶器店、甜点与小吃，从波罗迈寺码头步行即到。'),
    T('เป็นหนึ่งในหมู่บ้านมอญของเกาะ (หมู่ 1, 6, 7) ชาวมอญที่อพยพมานำภูมิปัญญาการปั้นดินเผามาด้วย ดินบนเกาะเหมาะกับงานปั้น ผลงานเด่นคือ "โอ่งสลัก" และ "หม้อน้ำลายวิจิตร" ลวดลายดั้งเดิมเช่น ดอกไม้กลม หน้าสิงห์ บัวคว่ำบัวหงาย และเครือเถา ' + MON_SETTLE.th,
      'One of the island’s Mon villages (1, 6, 7). Mon migrants brought their pottery craft, and the island clay suited it. Signature pieces are carved jars ("ong salak") and finely patterned water pots ("mo nam lai wichit"), with traditional motifs such as round flowers, lion faces, lotus bands and vines. ' + MON_SETTLE.en,
      '岛上孟族村落之一（第1、6、7村）。孟族移民带来制陶技艺，岛上黏土适合制陶。代表作为“雕花缸”和“精美纹饰水罐”，传统纹样有圆花、狮面、仰覆莲与卷草。' + MON_SETTLE.zh),
    [L_SAC, L_THAIPOST, L_THAIJO], { featured: true, popularity: 3, photoKey: 'pottery', hiddenGem: false, activities: [T('เดินชมวิถีชีวิตชุมชน', 'Community walk', '社区漫步'), T('ชม/ซื้อเครื่องปั้นดินเผา', 'See & buy pottery', '参观选购陶器'), T('ชิมขนมไทยและอาหารมอญ', 'Taste Thai sweets & Mon food', '品尝泰式甜点与孟族美食')] }),

  // ════════ ร้านค้าและบริการ (ชื่อและตำแหน่งจาก OpenStreetMap) ════════
  shop('s-patoom', 'pottery', 13.91311, 100.48523, T('โรงงานเครื่องปั้นดินเผาป้าตุ่ม', 'Pa Tum Pottery Workshop', '巴吞阿姨陶器作坊'),
    T('โรงปั้นเครื่องปั้นดินเผาริมทางเดินฝั่งเหนือของเกาะ', 'A pottery workshop on the north-side walkway', '岛北侧步道旁的陶器作坊'),
    { featured: true, photoKey: 'potterySale',
      history: T('ร้านในชุมชน ยังไม่มีข้อมูลความเป็นมาของร้าน · งานปั้นของเกาะเกร็ดสืบทอดจากชาวมอญ ผลงานเด่นคือโอ่งสลักและหม้อน้ำลายวิจิตร (หม้อน้ำลายวิจิตรใบหนึ่งเคยใช้บรรจุน้ำมันเจิมถวายในหลวงรัชกาลที่ 9 เนื่องในวันเฉลิมพระชนมพรรษา 72 พรรษา)',
        'A local business; no shop history yet. Ko Kret pottery is a Mon heritage — best known for carved jars and finely patterned water pots (one such pot held the anointing oil presented to King Rama IX for his 72nd birthday).',
        '社区店铺，暂无店铺历史。格叻岛陶艺传承自孟族，以雕花缸与精美纹饰水罐闻名（曾有一只水罐用于盛装献给拉玛九世72岁寿辰的圣油）。'),
      sourceLinks: [L_THAIPOST, L_THAIJO, L_OSM] }),
  shop('s-homfung', 'cafe', 13.91338, 100.48710, T('หอมฟุ้งปังนม ณ เกาะเกร็ด', 'Hom Fung Pang Nom (Koh Kret)', '格叻岛香浓牛奶面包店'),
    T('ร้านขนมปังและเครื่องดื่ม ในบ้านโอ่งอ่าง', 'Bread & drinks shop in Ban Ong Ang', '翁昂村的面包饮品店')),
  shop('s-rimnam-cafe', 'cafe', 13.91135, 100.49097, T('บ้านริมน้ำ โฮมคาเฟ่ เกาะเกร็ด', 'Baan Rim Nam Home Café', '河畔之家咖啡馆'),
    T('คาเฟ่ริมน้ำฝั่งคลองลัดเกร็ด ใกล้ท่าเรือวัดปรมัยฯ', 'Riverside café on the Lat Kret canal side, near the Wat Paramai pier', '叻格运河边的河畔咖啡馆，靠近波罗迈寺码头')),
  shop('s-meerak', 'cafe', 13.91101, 100.49103, T('ร้านมีรักษ์', 'Mee Rak Café', '米拉咖啡'),
    T('ร้านเครื่องดื่มฝั่งคลองลัดเกร็ด', 'Drinks shop on the Lat Kret canal side', '叻格运河边的饮品店')),
  shop('s-rimnam', 'restaurant', 13.91114, 100.49102, T('ร้านอาหารบ้านริมน้ำ', 'Baan Rim Nam Restaurant', '河畔之家餐厅'),
    T('ร้านอาหารริมน้ำฝั่งคลองลัดเกร็ด', 'Riverside restaurant on the Lat Kret canal side', '叻格运河边的河畔餐厅')),
  shop('s-delicious', 'restaurant', 13.91049, 100.49096, T('Delicious Thai Food', 'Delicious Thai Food', 'Delicious Thai Food'),
    T('ร้านอาหารไทยฝั่งคลองลัดเกร็ด', 'Thai restaurant on the Lat Kret canal side', '叻格运河边的泰餐馆')),
  shop('s-chitbeer', 'restaurant', 13.90928, 100.49086, T('Chitbeer', 'Chitbeer', 'Chitbeer'),
    T('ร้านเครื่องดื่ม (บาร์) ฝั่งคลองลัดเกร็ด', 'Bar on the Lat Kret canal side', '叻格运河边的酒吧')),
  shop('s-riva', 'restaurant', 13.91162, 100.46739, T('RIVA EATERY & BAR', 'RIVA Eatery & Bar', 'RIVA 餐吧'),
    T('ร้านอาหารริมเจ้าพระยาฝั่งตะวันตกของเกาะ', 'Restaurant on the Chao Phraya, west side of the island', '岛西侧湄南河畔的餐厅'), { hiddenGem: true }),
  shop('s-baanya', 'stay', 13.90270, 100.48945, T('Baanya Homestay', 'Baanya Homestay', 'Baanya 民宿'),
    T('ที่พักแบบโฮมสเตย์ทางใต้ของเกาะ', 'Homestay in the south of the island', '岛南部的民宿'), { visitMinutes: 0 }),
  // เพิ่มจาก OpenStreetMap (ข้อมูลดาวน์โหลด 13 ธ.ค. 2569 · ตรวจแล้วว่าอยู่บนเกาะ) — ชื่อภาษาไทยแปลจากป้ายภาษาอังกฤษใน OSM
  { ...base, id: 'p-walkway', category: 'attraction', lat: 13.91225, lng: 100.47753, popularity: 1, hiddenGem: true, visitMinutes: 20, access: 'unknown',
    name: T('ทางเดินกลางเกาะเกร็ด', 'New Walkway Through the Middle of Ko Kret', '格叻岛中部新步道'),
    summary: T('ทางเดินสายใหม่ตัดผ่านกลางเกาะ ระหว่างฝั่งบ้านท่าน้ำกับวัดจันทร์', 'A newer walkway across the middle of the island, between Ban Tha Nam and Wat Chan', '横穿岛中部的新步道，连接塔南村与占寺一带'),
    description: T('ผู้ร่วมแก้ไข OpenStreetMap บันทึกจุดเริ่มต้น กลางทาง และปลายทางของทางเดินนี้ไว้ สภาพทางและการเปิดใช้ยังไม่ได้ตรวจสอบ', 'OpenStreetMap contributors mapped the start, middle and end of this walkway. Its condition and opening have not been checked.', 'OpenStreetMap 贡献者标注了步道的起点、中段与终点，路况与开放情况尚未核实。'),
    source: SRC_OSM_ONLY, sourceLinks: [{ label: 'OSM: Lovely New Walkway Through the Middle of Ko Kret', url: 'https://www.openstreetmap.org/node/10750262807' }] },
  shop('s-batik', 'shop', 13.90262, 100.47588, T('บ้านผ้าบาติก', 'Batik Fabric House', '蜡染布之家'),
    T('บ้านผ้าบาติกฝั่งใต้ของเกาะ (ชื่อตาม OpenStreetMap)', 'Batik fabric house in the south of the island (name as in OpenStreetMap)', '岛南部的蜡染布之家（名称取自 OpenStreetMap）'),
    { visitMinutes: 15, sourceLinks: [{ label: 'OSM: Batik Fabric House', url: 'https://www.openstreetmap.org/node/4662902791' }] }),
  { ...base, id: 'o-atm-poramai', category: 'atm', lat: 13.91297, lng: 100.49025, visitMinutes: 0, popularity: 1, access: 'unknown',
    name: T('ตู้เอทีเอ็ม ใกล้วัดปรมัยยิกาวาส', 'ATM near Wat Poramai', '巴拉迈寺附近的自动取款机'),
    summary: T('ตู้เอทีเอ็มที่บันทึกไว้ใน OpenStreetMap ใกล้ท่าเรือฝั่งเกาะ (ไม่ทราบธนาคาร)', 'An ATM recorded in OpenStreetMap near the island-side pier (bank unknown)', 'OpenStreetMap 记录的取款机，靠近岛侧码头（银行未知）'),
    description: T('ยังไม่ได้ตรวจสอบว่ายังใช้งานได้ ควรพกเงินสดติดตัวมาจากฝั่งปากเกร็ด', 'Not checked whether it still works — bring cash from the Pak Kret side.', '尚未核实是否可用，建议从北革一侧带好现金。'),
    source: SRC_OSM_ONLY, sourceLinks: [{ label: 'OSM: ATM', url: 'https://www.openstreetmap.org/node/5480804423' }] },
  { ...base, id: 'h-pakkret', category: 'health', lat: 13.91212, lng: 100.49827, visitMinutes: 0, popularity: 1, access: 'open', mainland: true,
    name: T('โรงพยาบาลปากเกร็ด', 'Pak Kret Hospital', '北革医院'),
    summary: T('โรงพยาบาลรัฐ มีห้องฉุกเฉิน อยู่ฝั่งปากเกร็ด ห่างท่าเรือวัดสนามเหนือราว 700 ม.', 'Public hospital with an emergency room, on the Pak Kret side about 700 m from Wat Sanam Nuea pier', '公立医院，设有急诊室，位于北革一侧，距沙南努阿寺码头约 700 米'),
    description: T('ถ้าเจ็บป่วยฉุกเฉินบนเกาะ โทร 1669 ก่อน ตำแหน่งและชื่อจาก OpenStreetMap ยังไม่ได้ตรวจสอบเวลาให้บริการ', 'In an emergency on the island, call 1669 first. Name and position from OpenStreetMap; service hours not checked.', '如在岛上遇到紧急情况，请先拨打 1669。名称与位置来自 OpenStreetMap，服务时间未核实。'),
    source: SRC_OSM_ONLY, sourceLinks: [{ label: 'OSM: โรงพยาบาลปากเกร็ด', url: 'https://www.openstreetmap.org/way/200109293' }] },
  { ...base, id: 'h-vibharam', category: 'health', lat: 13.90824, lng: 100.49850, visitMinutes: 0, popularity: 1, access: 'open', mainland: true,
    name: T('โรงพยาบาลวิภารามปากเกร็ด', 'Vibharam Pakkred Hospital', '维帕拉北革医院'),
    summary: T('โรงพยาบาลเอกชน มีห้องฉุกเฉิน อยู่ฝั่งปากเกร็ด', 'Private hospital with an emergency room, on the Pak Kret side', '私立医院，设有急诊室，位于北革一侧'),
    description: T('ชื่อ ตำแหน่ง และเว็บไซต์จาก OpenStreetMap ยังไม่ได้ตรวจสอบเวลาให้บริการ', 'Name, position and website from OpenStreetMap; service hours not checked.', '名称、位置与网站来自 OpenStreetMap，服务时间未核实。'),
    source: SRC_OSM_ONLY, sourceLinks: [{ label: 'OSM: รพ.วิภารามปากเกร็ด', url: 'https://www.openstreetmap.org/way/485326156' }, { label: 'vibharampakkred.com', url: 'https://www.vibharampakkred.com/' }] },
  { ...base, id: 'o-sao', category: 'office', lat: 13.90200, lng: 100.48115, visitMinutes: 0, popularity: 1,
    name: T('องค์การบริหารส่วนตำบลเกาะเกร็ด', 'Ko Kret Subdistrict Administrative Organization', '格叻岛区行政机构'),
    summary: T('หน่วยงานท้องถิ่นที่ดูแลตำบลเกาะเกร็ดทั้ง 7 หมู่บ้าน', 'The local authority for all 7 villages of Ko Kret', '负责格叻岛全部7个村的地方政府'),
    description: T('ติดต่อเรื่องร้องเรียน สาธารณูปโภค และการช่วยเหลือในพื้นที่ ข้อมูลติดต่อดูได้ที่เว็บไซต์ อบต.', 'For complaints, public services and local assistance. See the SAO website for contacts.', '可办理投诉、公共服务与地方援助，联系方式见官网。'),
    source: SRC_OSM_ONLY, sourceLinks: [L_SAO, L_OSM] },

  // ════════ ท่าเรือ: เรือข้ามฟาก 4 จุด + เรือด่วนเจ้าพระยา (ข้อมูลเส้นทางเรือ เวลา ค่าโดยสาร จาก OpenStreetMap) ════════
  // ข้ามฟาก 1: ท่าวัดสนามเหนือ ⇄ ท่าวัดปรมัยยิกาวาส (เส้นทางหลัก)
  pier('p-pier-sanam', 13.91283, 100.49168, 'ท่าเรือวัดสนามเหนือ (ฝั่งปากเกร็ด)', 'Wat Sanam Nuea Pier (Pak Kret side)', '沙南努阿寺码头（北革侧）',
    'จุดข้ามเรือหลักไปเกาะเกร็ด ข้ามไปท่าวัดปรมัยยิกาวาส', 'The main crossing to Koh Kret — over to Wat Paramai pier', '前往格叻岛的主要渡口，渡至波罗迈寺码头',
    { popularity: 3, featured: true, mainland: true, ferry: { to: 'p-pier-poramai', kind: 'ferry' }, hours: H_MAIN, price: ASK_PRICE,
      source: SRC_FERRY, sourceLinks: [L_FERRY_MAIN, L_WV],
      description: T('เริ่มต้นการเที่ยวที่นี่: เดินทางมาถึงปากเกร็ดแล้วเดินไปท่าวัดสนามเหนือ ลงเรือข้ามฟากไปท่าวัดปรมัยยิกาวาสบนเกาะ ใช้เวลาข้ามไม่กี่นาที ขึ้นฝั่งแล้วเจอเจดีย์เอียงและวัดปรมัยฯ ทันที',
        'Start here: get to Pak Kret, walk to Wat Sanam Nuea pier and take the cross-river ferry to Wat Paramai pier — a few minutes. The leaning pagoda and Wat Paramai are right where you land.',
        '从这里出发：到北革后步行到沙南努阿寺码头，乘渡船几分钟即到岛上的波罗迈寺码头，上岸就是斜塔与波罗迈寺。') }),
  pier('p-pier-poramai', 13.91269, 100.49069, 'ท่าเรือวัดปรมัยยิกาวาส (ฝั่งเกาะ)', 'Wat Paramai Pier (island side)', '波罗迈寺码头（岛侧）',
    'ท่าขึ้นเกาะหลัก ข้ามมาจากท่าวัดสนามเหนือ และจุดลงเรือเที่ยวรอบเกาะ (วันหยุด)', 'Main island landing from Wat Sanam Nuea; round-island boats on weekends', '主要登岛码头，对岸为沙南努阿寺；周末有环岛游船',
    { popularity: 3, featured: true, ferry: { to: 'p-pier-sanam', kind: 'ferry' }, hours: H_MAIN, price: ASK_PRICE, source: SRC_FERRY, sourceLinks: [L_FERRY_MAIN, L_WV],
      description: T('นักท่องเที่ยวส่วนใหญ่ขึ้นเกาะที่นี่ เดินไปเจดีย์เอียง วัดปรมัยฯ และย่านเครื่องปั้นบ้านโอ่งอ่างได้ทันที ขากลับลงเรือที่ท่าเดิม',
        'Most visitors land here — the leaning pagoda, Wat Paramai and the Ban Ong Ang pottery quarter are steps away. Return from the same pier.',
        '大多数游客在此登岛，斜塔、波罗迈寺与翁昂村陶器街近在咫尺。回程在同一码头乘船。') }),

  // ข้ามฟาก 2: ท่าวัดกลางเกร็ด ⇄ ท่าป่าฝ้าย (ฝั่งตะวันออกเฉียงใต้)
  pier('p-pier-klangkret', 13.90466, 100.49159, 'ท่าเรือข้ามฟากวัดกลางเกร็ด (ฝั่งปากเกร็ด)', 'Wat Klang Kret Ferry Pier (Pak Kret side)', '克朗格叻寺渡口（北革侧）',
    'ข้ามไปท่าป่าฝ้ายบนเกาะ ใกล้วัดฉิมพลีฯ เปิดเช้าสุด', 'Crosses to Pa Fai pier on the island, near Wat Chimphli — the earliest crossing', '渡至岛上巴菲码头，靠近钦披寺，最早开船',
    { mainland: true, ferry: { to: 'p-pier-pafai', kind: 'ferry' }, hours: H_KLANG, price: ASK_PRICE, source: SRC_FERRY, sourceLinks: [L_FERRY_KLANG],
      description: T('ทางเลือกที่สองในการข้ามไปเกาะ ขึ้นฝั่งที่ท่าป่าฝ้าย ฝั่งบ้านศาลากุลนอก/บ้านลัดเกร็ด เหมาะกับคนที่จะไปวัดฉิมพลีฯ หรือปั่นรอบเกาะฝั่งใต้', 'An alternative crossing, landing at Pa Fai on the south-east side (Ban Sala Kun Nok / Ban Lat Kret) — handy for Wat Chimphli or the southern bike loop.', '第二条过河路线，在东南侧巴菲码头上岸，适合前往钦披寺或骑行岛南部。') }),
  pier('p-pier-pafai', 13.90466, 100.49031, 'ท่าเรือป่าฝ้าย (ฝั่งเกาะ)', 'Pa Fai Pier (island side)', '巴菲码头（岛侧）',
    'ท่าขึ้นเกาะฝั่งตะวันออกเฉียงใต้ ข้ามมาจากท่าวัดกลางเกร็ด', 'South-east island landing from Wat Klang Kret', '岛东南侧码头，对岸为克朗格叻寺',
    { ferry: { to: 'p-pier-klangkret', kind: 'ferry' }, hours: H_KLANG, price: ASK_PRICE, source: SRC_FERRY, sourceLinks: [L_FERRY_KLANG, L_LOVE_CHIM],
      history: T('ชื่อท่ามาจาก "ป่าฝ้าย" ซึ่งเป็นชื่อเดิมของวัดฉิมพลีสุทธาวาสที่อยู่ใกล้ ๆ', 'Named after "Pa Fai", the old name of nearby Wat Chimphli Sutthawat.', '码头名源自附近钦披素塔瓦寺的旧称“巴菲”。'),
      description: T('ขึ้นฝั่งแล้วเดินไปวัดฉิมพลีสุทธาวาสได้ใกล้ ๆ', 'Wat Chimphli Sutthawat is a short walk away.', '上岸后步行即可到钦披素塔瓦寺。') }),

  // ข้ามฟาก 3: ท่าวัดบางจาก ⇄ ท่าวัดเสาธงทอง (ฝั่งเหนือ)
  pier('p-pier-bangchak', 13.91547, 100.48502, 'ท่าเรือข้ามฟากวัดบางจาก (ฝั่งเหนือ)', 'Wat Bang Chak Ferry Pier (north bank)', '邦扎寺渡口（北岸）',
    'ข้ามไปท่าวัดเสาธงทองบนเกาะ', 'Crosses to Wat Sao Thong Thong pier on the island', '渡至岛上绍通通寺码头',
    { mainland: true, ferry: { to: 'p-pier-saothong', kind: 'ferry' }, hours: H_BANGCHAK, price: ASK_PRICE, source: SRC_FERRY, sourceLinks: [L_FERRY_BANGCHAK],
      description: T('ท่าเรือฝั่งเหนือของแม่น้ำ ข้ามไปขึ้นที่วัดเสาธงทอง (หมู่ 6) ทางเลือกสำหรับคนที่มาจากฝั่งบางจาก', 'On the north bank; crosses to Wat Sao Thong Thong (Village 6) — an option if you come from the Bang Chak side.', '位于河北岸，渡至绍通通寺（第6村），适合从邦扎一侧前来的游客。') }),
  pier('p-pier-saothong', 13.91423, 100.48329, 'ท่าเรือข้ามฟากวัดเสาธงทอง (ฝั่งเกาะ)', 'Wat Sao Thong Thong Ferry Pier (island side)', '绍通通寺渡口（岛侧）',
    'ท่าขึ้นเกาะฝั่งเหนือ ข้ามมาจากท่าวัดบางจาก', 'North island landing from Wat Bang Chak', '岛北侧码头，对岸为邦扎寺',
    { ferry: { to: 'p-pier-bangchak', kind: 'ferry' }, hours: H_BANGCHAK, price: ASK_PRICE, source: SRC_FERRY, sourceLinks: [L_FERRY_BANGCHAK],
      description: T('ขึ้นฝั่งที่หมู่ 6 บ้านเสาธงทอง ติดวัดเสาธงทอง เดินต่อไปวัดไผ่ล้อมและบ้านโอ่งอ่างได้', 'Lands in Village 6 by Wat Sao Thong Thong; walk on to Wat Phai Lom and Ban Ong Ang.', '在第6村绍通通寺旁上岸，可步行至派隆寺与翁昂村。') }),

  // ข้ามฟาก 4: ท่าเรือลพชัย (ตลาดเก่าริมน้ำปากเกร็ด) ⇄ ท่าบ้านโอ่งอ่าง (เฉพาะวันหยุด)
  pier('p-pier-lopchai', 13.91564, 100.49540, 'ท่าเรือลพชัย ตลาดเก่าริมน้ำปากเกร็ด', 'Lopchai Pier, Pak Kret Old Riverside Market', '北革河畔老市场洛猜码头',
    'เรือไปท่าบ้านโอ่งอ่าง เฉพาะวันเสาร์–อาทิตย์และวันหยุด', 'Boat to Ban Ong Ang pier — weekends and holidays only', '开往翁昂村码头，仅周末及节假日',
    { mainland: true, ferry: { to: 'p-pier-ongang', kind: 'ferry' }, hours: H_LOPCHAI, price: P_LOPCHAI, source: SRC_FERRY, sourceLinks: [L_FERRY_LOPCHAI],
      description: T('ลงเรือที่ตลาดเก่าริมน้ำปากเกร็ด ไปขึ้นที่ท่าบ้านโอ่งอ่าง (หมู่ 7) ย่านเครื่องปั้นดินเผาโดยตรง วิ่งเฉพาะวันหยุด', 'Board at Pak Kret old riverside market and land straight in the Ban Ong Ang pottery quarter (Village 7). Holidays only.', '在北革河畔老市场上船，直达翁昂村陶器街（第7村），仅节假日运营。') }),
  pier('p-pier-ongang', 13.91357, 100.48852, 'ท่าเรือบ้านโอ่งอ่าง (ฝั่งเกาะ)', 'Ban Ong Ang Pier (island side)', '翁昂村码头（岛侧）',
    'ท่าเรือของชุมชนบ้านโอ่งอ่าง มีเรือจากตลาดเก่าปากเกร็ดช่วงวันหยุด', 'Ban Ong Ang community pier; boats from Pak Kret old market on holidays', '翁昂村社区码头，节假日有船往返北革老市场',
    { ferry: { to: 'p-pier-lopchai', kind: 'ferry' }, hours: H_LOPCHAI, price: P_LOPCHAI, source: SRC_FERRY, sourceLinks: [L_FERRY_LOPCHAI] }),

  // เรือด่วนเจ้าพระยา (ธงเขียว) — จอดฝั่งปากเกร็ด
  pier('p-pier-pakkret', 13.91533, 100.49465, 'ท่าเรือด่วนปากเกร็ด (N33)', 'Pak Kret Express Boat Pier (N33)', '北革快船码头（N33）',
    'ท่าเรือด่วนเจ้าพระยาธงเขียว ปลายทางสายเหนือ', 'Chao Phraya Express green-flag pier, the northern terminus', '湄南河快船绿旗线北端终点',
    { mainland: true, ferry: { kind: 'express' }, hours: H_EXPRESS, price: ASK_PRICE, source: SRC_FERRY, sourceLinks: [L_EXPRESS, L_EXPRESS_OP],
      description: T('เรือด่วนเจ้าพระยาธงเขียว (เส้นทางปากเกร็ด–สาทร) จอดที่นี่ ให้บริการเฉพาะวันจันทร์–ศุกร์ ช่วงเช้าและเย็นวันทำงาน ตารางเปลี่ยนได้ ตรวจสอบกับเรือด่วนเจ้าพระยาก่อนเดินทาง ขึ้นฝั่งแล้วเดินไปท่าวัดสนามเหนือเพื่อข้ามไปเกาะ',
        'The Chao Phraya Express green-flag boat (Pak Kret–Sathorn) stops here, on weekdays only at rush hours. Timetables change — check with the operator first. From here, walk to Wat Sanam Nuea pier to cross to the island.',
        '湄南河快船绿旗线（北革—沙吞）在此停靠，仅周一至周五早晚高峰运营，时刻可能变动，请先向运营方确认。上岸后步行至沙南努阿寺码头过河。') }),
  pier('p-pier-n32', 13.90517, 100.49138, 'ท่าเรือด่วนวัดกลางเกร็ด (N32)', 'Wat Klang Kret Express Boat Pier (N32)', '克朗格叻寺快船码头（N32）',
    'ท่าเรือด่วนเจ้าพระยาธงเขียว ใกล้ท่าข้ามฟากวัดกลางเกร็ด', 'Chao Phraya Express green-flag pier near the Wat Klang Kret ferry', '湄南河快船绿旗线码头，靠近克朗格叻寺渡口',
    { mainland: true, ferry: { kind: 'express' }, hours: H_EXPRESS, price: ASK_PRICE, source: SRC_FERRY, sourceLinks: [L_EXPRESS, L_EXPRESS_OP],
      description: T('จุดจอดเรือด่วนธงเขียว (วันจันทร์–ศุกร์ ช่วงเช้า-เย็น) ขึ้นฝั่งแล้วต่อเรือข้ามฟากวัดกลางเกร็ดไปท่าป่าฝ้ายบนเกาะได้', 'Green-flag express stop (weekday rush hours). Change here to the Wat Klang Kret ferry to Pa Fai on the island.', '绿旗快船停靠站（工作日早晚）。可在此换乘克朗格叻寺渡船到岛上巴菲码头。') }),

  // ท่าเรือของวัด (ไม่มีข้อมูลเรือข้ามฟากประจำ)
  pier('p-pier-phailom', 13.91369, 100.48580, 'ท่าเรือวัดไผ่ล้อม', 'Wat Phai Lom Pier', '派隆寺码头',
    'ท่าเรือหน้าวัดไผ่ล้อม (ยังไม่มีข้อมูลเรือข้ามฟากประจำ)', 'Pier in front of Wat Phai Lom (no regular ferry recorded)', '派隆寺前码头（无定期渡船记录）'),
];

// เส้นทางแนะนำ (ลำดับจุดแวะ) — ผู้ดูแลแก้ไขได้
export const SEED_ROUTES = [
  { id: 'r-first', theme: 'culture', duration: 120, mode: 'walk', published: true,
    name: T('มาครั้งแรก: ไฮไลต์ 2 ชั่วโมง', 'First visit: 2-hour highlights', '首次到访：2小时精华'),
    summary: T('ข้ามเรือ → เจดีย์เอียง → วัดปรมัยฯ → ย่านเครื่องปั้นบ้านโอ่งอ่าง → วัดไผ่ล้อม เดินง่าย ไม่หลง', 'Ferry → leaning pagoda → Wat Paramai → Ban Ong Ang pottery quarter → Wat Phai Lom. Easy, no getting lost.', '渡船 → 斜塔 → 波罗迈寺 → 翁昂村陶器街 → 派隆寺，轻松不迷路。'),
    stops: ['p-pier-sanam', 'p-pier-poramai', 'p-mutao', 'p-poramai', 'p-ongang', 's-patoom', 'p-phailom'] },
  { id: 'r-pottery', theme: 'pottery', duration: 120, mode: 'walk', published: true,
    name: T('เส้นทางเครื่องปั้นดินเผาฝั่งเหนือ', 'North-shore Pottery Walk', '北岸陶艺步行路线'),
    summary: T('จากท่าเรือ ผ่านบ้านโอ่งอ่าง ถึงโรงปั้นป้าตุ่มและวัดไผ่ล้อม', 'From the pier through Ban Ong Ang to Pa Tum pottery and Wat Phai Lom', '从码头经翁昂村到巴吞陶器作坊与派隆寺'),
    stops: ['p-pier-poramai', 'p-mutao', 'p-ongang', 's-homfung', 's-patoom', 'p-phailom'] },
  { id: 'r-culture', theme: 'culture', duration: 180, mode: 'walk', published: true,
    name: T('เส้นทางวัดมอญและหมู่บ้านมอญ', 'Mon Temples & Villages Walk', '孟族寺庙与村落路线'),
    summary: T('วัดมอญสามวัดและหมู่บ้านมอญ หมู่ 1, 6, 7 ริมน้ำฝั่งเหนือ', 'The three Mon temples and Mon Villages 1, 6 and 7 along the north shore', '北岸三座孟族寺庙与第1、6、7孟族村'),
    stops: ['p-pier-poramai', 'p-poramai', 'p-mutao', 'v-latkret', 'p-ongang', 'p-phailom', 'v-saothong', 'p-saothong'] },
  { id: 'r-bike', theme: 'bike', duration: 230, mode: 'bike', published: true,
    name: T('ปั่นรอบเกาะ ครบ 7 หมู่บ้าน (ครึ่งวัน)', 'Island Bike Loop — all 7 villages (half day)', '环岛骑行 — 走遍7个村（半天）'),
    summary: T('ปั่นตามทางรอบเกาะ ผ่านทุกหมู่บ้าน แวะวัดเก่าและจุดพักที่คนไปไม่มาก (ถ้าปั่นผ่านไม่แวะ ใช้เวลาราว 1 ชั่วโมง)', 'Ride the island loop through every village, stopping at old temples and quiet rest spots (about 1 hour if you just ride through)', '沿环岛道骑行经过每个村，途经古寺与安静的休息点（不停留约1小时）'),
    stops: ['p-pier-poramai', 'v-latkret', 'p-chimphli', 'v-salakun-nok', 'p-sala-rest', 'p-salakun', 'v-salakun-nai', 'v-khlongsa', 'v-thanam', 'p-chan', 'v-saothong', 'p-saothong', 'p-phailom', 'p-ongang', 'p-mutao'] },
  { id: 'r-quiet', theme: 'photo', duration: 120, mode: 'walk', published: true,
    name: T('เส้นทางสายเงียบ (กระจายนักท่องเที่ยว)', 'Quiet Side Walk (spreading visitors)', '安静小路（分散游客）'),
    summary: T('เลี่ยงจุดที่คนแน่น ไปวัดและชุมชนที่นักท่องเที่ยวไปน้อย', 'Avoid the crowds — visit temples and communities that see fewer visitors', '避开人潮，前往游客较少的寺庙与社区'),
    stops: ['p-pier-saothong', 'p-saothong', 'v-thanam', 'p-chan', 'v-khlongsa', 'v-salakun-nai', 'p-salakun', 'p-sala-rest'] },
];

// รายงานจากผู้ใช้ (เริ่มต้นว่าง)
export const SEED_FLOOD = [];

export const SEED_WASTE = [];

export const SEED_VOICE = [];

export const SEED_NEWS = [
  { id: 'n-ferry', pinned: true, level: 'info', published: true, createdAt: '2026-12-13T09:00:00+07:00',
    title: T('การเดินทางไปเกาะเกร็ด', 'Getting to Koh Kret', '如何前往格叻岛'),
    body: T('ข้ามเรือจากท่าวัดสนามเหนือ (ฝั่งปากเกร็ด) ไปท่าวัดปรมัยยิกาวาสบนเกาะ บนเกาะไม่มีรถยนต์ เที่ยวได้ด้วยการเดินหรือปั่นจักรยาน เดินรอบเกาะใช้เวลาประมาณ 2 ชั่วโมง',
      'Take the ferry from Wat Sanam Nuea pier (Pak Kret side) to Wat Paramai pier on the island. There are no cars on the island — explore on foot or by bike. Walking around the island takes about 2 hours.',
      '从沙南努阿寺码头（北革侧）乘渡船到岛上的波罗迈寺码头。岛上没有汽车，可步行或骑自行车游览。步行环岛约需 2 小时。') },
];

export const SEED_VERSION = 7;

export function buildSeed() {
  return {
    version: SEED_VERSION,
    places: structuredClone(SEED_PLACES),
    routes: structuredClone(SEED_ROUTES),
    floodReports: structuredClone(SEED_FLOOD),
    wasteReports: structuredClone(SEED_WASTE),
    voices: structuredClone(SEED_VOICE),
    feedback: [],
    news: structuredClone(SEED_NEWS),
    editRequests: [],
    placeRequests: [],
    stats: { placeViews: {} },
    audit: [],
  };
}

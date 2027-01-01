// เหตุการณ์ที่น้องโอ่งอ่างเจอระหว่างทาง สุ่มให้แต่ละจุดโดยไม่ซ้ำกันในหนึ่งเส้นทาง
// เป็นเรื่องแต่งของตัวการ์ตูนเท่านั้น ไม่ได้อ้างข้อเท็จจริงของสถานที่
// pick = เลือกของที่ช่วยน้องได้, tap = แตะซ้ำเพื่อช่วย, cats = ประเภทสถานที่ที่เข้ากับเหตุการณ์ (ไม่บังคับ)
const T = (th, en, zh) => ({ th, en, zh });
const pick = (face, ic, title, problem, item, fix, cats = []) => ({ kind: 'pick', face, ic, title, problem, item, fix, cats });
const tap = (face, ic, title, problem, act, fix, cats = []) => ({ kind: 'tap', face, ic, title, problem, act, fix, cats });

export const EVENTS = {
  crack: pick('crack', 'clay-lump', T('รอยร้าวบนตัวน้อง', 'A crack', '身上的裂缝'), T('น้องสะดุดก้อนหิน ตัวร้าวเป็นทางเลย', 'Ong-Ang tripped on a stone and now has a crack.', '小翁昂绊到石头，身上裂了一道缝。'), T('ดินเหนียว', 'Clay', '陶土'), T('ปะดินเหนียวแล้วลูบจนเรียบ น้องหายดีแล้ว', 'A dab of clay, a gentle rub, and Ong-Ang is good as new.', '抹上陶土，轻轻抚平，小翁昂好了。'), ['pottery', 'workshop']),
  hungry: pick('hungry', 'candy', T('ท้องร้อง', 'A rumbling tummy', '肚子咕咕叫'), T('ท้องน้องร้องเสียงดังจนคนหันมามอง', 'Ong-Ang\'s tummy is rumbling so loudly that people turn to look.', '小翁昂的肚子叫得大家都回头看。'), T('ขนม', 'A snack', '点心'), T('อร่อยมาก น้องอิ่มแล้ว มีแรงเดินต่อ', 'Delicious! Ong-Ang is full and ready to walk on.', '真好吃！小翁昂吃饱了，有力气继续走。'), ['restaurant', 'cafe']),
  lost: pick('lost', 'map', T('หลงทาง', 'Lost', '迷路了'), T('น้องเดินวนกลับมาที่เดิมสามรอบแล้ว', 'Ong-Ang has walked in a circle three times.', '小翁昂已经在原地绕了三圈。'), T('แผนที่', 'A map', '地图'), T('เจอทางแล้ว คราวนี้น้องเดินนำเอง', 'Found the way! Ong-Ang will lead from here.', '找到路了！这次小翁昂来带路。'), ['village']),
  rain: pick('scared', 'umbrella', T('ฝนตกใส่โอ่ง', 'Rain in the jar', '雨水进罐'), T('ฝนเทลงมา น้ำกำลังเข้าไปในตัวน้อง', 'It is pouring and the rain is filling Ong-Ang up.', '下大雨了，雨水正往小翁昂身体里灌。'), T('ร่ม', 'An umbrella', '雨伞'), T('กางร่มทันพอดี น้องไม่กลายเป็นโอ่งใส่น้ำแล้ว', 'Just in time! Ong-Ang stays dry inside.', '伞撑得正及时，小翁昂没有变成水缸。')),
  sun: pick('hot', 'sun-hat', T('แดดแรง', 'Blazing sun', '烈日'), T('แดดส่องหน้าน้องจนลืมตาไม่ขึ้น', 'The sun is so bright that Ong-Ang can hardly see.', '太阳晒得小翁昂睁不开眼。'), T('หมวก', 'A hat', '帽子'), T('มีหมวกบังแดดแล้ว น้องสบายหน้าเลย', 'A little shade at last. Much better.', '有帽子遮阳，小翁昂舒服多了。')),
  dark: pick('scared', 'flashlight', T('ทางมืด', 'A dark lane', '黑暗小路'), T('ทางข้างหน้าร่มไม้ทึบ น้องไม่กล้าเดินเข้าไป', 'The path ahead is dark with trees and Ong-Ang dares not go in.', '前面树荫很暗，小翁昂不敢走进去。'), T('ไฟฉาย', 'A torch', '手电筒'), T('สว่างแล้ว ที่แท้ก็แค่เงาต้นกล้วย', 'Light! It was only the shadow of a banana tree.', '亮了！原来只是香蕉树的影子。')),
  thirsty: pick('hot', 'cup-soda', T('คอแห้ง', 'So thirsty', '口渴'), T('น้องร้องเพลงมาตลอดทาง ตอนนี้คอแห้งมาก', 'Ong-Ang sang the whole way and is now very thirsty.', '小翁昂唱了一路，现在口渴极了。'), T('น้ำเย็น', 'A cold drink', '冷饮'), T('ชื่นใจมาก น้องพร้อมร้องเพลงต่อแล้ว', 'So refreshing! Ready for another song.', '真清爽！小翁昂又能唱歌了。'), ['cafe', 'restaurant']),
  cat: pick('lost', 'feather', T('แมวขวางทาง', 'A cat in the way', '猫咪挡路'), T('แมวตัวใหญ่นอนขวางทาง เรียกเท่าไรก็ไม่ลุก', 'A big cat is asleep across the path and will not move.', '一只大猫睡在路中间，怎么叫都不起来。'), T('ขนนก', 'A feather', '羽毛'), T('แมวลุกมาเล่นกับขนนก แล้วเดินตามน้องมาด้วย', 'The cat jumps up to play, then follows Ong-Ang along.', '猫咪起来玩羽毛，还跟着小翁昂走。')),
  nest: pick('scared', 'leaf', T('นกมาทำรัง', 'A bird moves in', '小鸟来筑巢'), T('นกมาเกาะปากโอ่งของน้อง แล้วเริ่มทำรัง', 'A bird has landed on Ong-Ang\'s rim and is building a nest.', '小鸟落在小翁昂的罐口，开始筑巢。'), T('กิ่งไม้ใบไม้', 'Twigs and leaves', '树枝树叶'), T('ช่วยทำรังใหม่บนต้นไม้ นกร้องขอบคุณใหญ่เลย', 'You build a new nest in a tree and the bird sings its thanks.', '在树上搭了新巢，小鸟唱歌道谢。')),
  mud: pick('lonely', 'brush', T('ตัวเปื้อนโคลน', 'Covered in mud', '满身泥巴'), T('น้องกระโดดลงแอ่งน้ำ โคลนเต็มตัวเลย', 'Ong-Ang jumped in a puddle and is covered in mud.', '小翁昂跳进水坑，弄得满身是泥。'), T('แปรง', 'A brush', '刷子'), T('ขัดจนเงาวับ น้องส่องตัวเองยิ้มใหญ่', 'Scrubbed and shiny! Ong-Ang cannot stop smiling.', '刷得亮晶晶，小翁昂笑开了花。')),
  photo: pick('lonely', 'camera', T('คิดถึงเพื่อน', 'Missing friends', '想念朋友'), T('น้องคิดถึงเพื่อนที่บ้าน อยากให้เพื่อนเห็นที่นี่ด้วย', 'Ong-Ang misses friends back home and wishes they could see this.', '小翁昂想念家里的朋友，想让他们也看看这里。'), T('กล้องถ่ายรูป', 'A camera', '相机'), T('ได้รูปสวยมาก น้องจะเอาไปอวดเพื่อนทุกคน', 'A lovely photo! Ong-Ang will show everyone.', '照片真美，小翁昂要给所有朋友看。'), ['checkin', 'viewpoint', 'attraction']),
  song: pick('lonely', 'music', T('เงียบเกินไป', 'Too quiet', '太安静了'), T('น้องอยากรำมอญ แต่ไม่มีเสียงดนตรี', 'Ong-Ang wants to do a Mon dance but there is no music.', '小翁昂想跳孟族舞，可是没有音乐。'), T('เสียงเพลง', 'Some music', '音乐'), T('เพลงมาแล้ว น้องรำจนคนปรบมือ', 'The music starts and Ong-Ang dances to applause.', '音乐响起，小翁昂跳得大家鼓掌。')),
  letter: pick('tired', 'mail', T('จดหมายปลิว', 'A lost letter', '信被吹走'), T('ลมพัดจดหมายที่น้องจะส่งให้คุณยายปลิวหายไป', 'The wind blew away Ong-Ang\'s letter to Grandma.', '风把小翁昂写给奶奶的信吹走了。'), T('กระดาษและซอง', 'Paper and envelope', '信纸和信封'), T('เขียนใหม่แล้ว ยาวกว่าเดิมสองหน้า', 'Written again, two pages longer than before.', '重新写好了，比原来还多两页。')),
  key: pick('lost', 'magnet', T('กุญแจตก', 'A dropped key', '钥匙掉了'), T('กุญแจบ้านน้องตกลงไปในร่องไม้ หยิบไม่ถึง', 'Ong-Ang\'s house key fell between the boards, out of reach.', '小翁昂的家门钥匙掉进木板缝里，够不到。'), T('แม่เหล็ก', 'A magnet', '磁铁'), T('ดูดขึ้นมาได้แล้ว คืนนี้น้องได้เข้าบ้าน', 'Got it! Ong-Ang can go home tonight.', '吸上来了！今晚小翁昂能回家了。'), ['pier']),
  gift: pick('lost', 'gift', T('ลืมวันเกิดเพื่อน', 'A forgotten birthday', '忘了朋友生日'), T('วันนี้วันเกิดเพื่อนโอ่งข้างบ้าน น้องเพิ่งนึกได้', 'It is the jar next door\'s birthday and Ong-Ang only just remembered.', '今天是邻居小罐子的生日，小翁昂才想起来。'), T('ของขวัญ', 'A present', '礼物'), T('ได้ของขวัญแล้ว เพื่อนต้องดีใจแน่เลย', 'The perfect present. What a happy friend!', '礼物有了，朋友一定很开心。'), ['shop']),
  lotus: pick('scared', 'flower-2', T('ฟ้าร้อง', 'Thunder', '打雷'), T('ฟ้าร้องเสียงดัง น้องใจสั่นไปหมด', 'A clap of thunder! Ong-Ang is trembling.', '一声响雷，小翁昂吓得发抖。'), T('ดอกบัว', 'A lotus', '莲花'), T('น้องถือดอกบัว หายใจช้า ๆ ใจสงบลงแล้ว', 'Holding the lotus, Ong-Ang breathes slowly and calms down.', '小翁昂捧着莲花慢慢呼吸，平静下来了。'), ['temple']),
  fan: tap('hot', 'fan', T('ร้อนจนหน้าแดง', 'Overheating', '热得脸红'), T('เดินมาไกล น้องตัวร้อนเหมือนเพิ่งออกจากเตาเผา', 'After that walk, Ong-Ang is as hot as if fresh from the kiln.', '走了这么远，小翁昂热得像刚出窑。'), T('พัดให้น้อง', 'Fan Ong-Ang', '给它扇风'), T('เย็นสบายแล้ว น้องหลับตารับลม', 'Cool at last. Ong-Ang closes its eyes in the breeze.', '凉快了，小翁昂闭上眼享受微风。')),
  stuck: tap('scared', 'hand', T('เท้าติดโคลน', 'Stuck in the mud', '脚陷泥里'), T('น้องเหยียบโคลนริมน้ำ ดึงเท้าไม่ขึ้นเลย', 'Ong-Ang stepped in the riverside mud and is stuck fast.', '小翁昂踩进河边的泥里，脚拔不出来。'), T('ดึงน้องขึ้นมา', 'Pull', '拉一把'), T('หลุดแล้ว น้องกลิ้งไปหนึ่งรอบ แต่ยังยิ้มได้', 'Free! Ong-Ang rolled over once but is still smiling.', '出来了！小翁昂滚了一圈，还在笑。'), ['pier', 'viewpoint']),
  dust: tap('tired', 'wind', T('ฝุ่นเข้าตา', 'Dust in the eye', '沙子进眼'), T('ลมพัดฝุ่นเข้าตาน้อง ลืมตาไม่ได้', 'The wind blew dust in Ong-Ang\'s eyes.', '风把沙子吹进了小翁昂的眼睛。'), T('เป่าเบา ๆ', 'Blow gently', '轻轻吹'), T('มองเห็นชัดแล้ว ขอบคุณมากนะ', 'All clear. Thank you!', '看清楚了，谢谢你！')),
  asleep: tap('tired', 'bell-ring', T('แอบหลับ', 'Fast asleep', '偷偷睡着'), T('หันมาอีกที น้องยืนหลับไปแล้ว', 'You look round and Ong-Ang is asleep standing up.', '一回头，小翁昂已经站着睡着了。'), T('สั่นกระดิ่งปลุก', 'Ring the bell', '摇铃叫醒'), T('ตื่นแล้ว น้องบอกว่าแค่พักสายตา', 'Awake! Ong-Ang says it was only resting its eyes.', '醒了！小翁昂说只是闭目养神。')),
  bail: tap('scared', 'droplets', T('น้ำเต็มโอ่ง', 'Full of water', '装满了水'), T('เรือแล่นผ่าน คลื่นซัดน้ำเข้าเต็มตัวน้อง', 'A boat went by and its wave filled Ong-Ang to the brim.', '船开过，浪花把小翁昂灌满了水。'), T('วิดน้ำออก', 'Scoop it out', '舀水'), T('แห้งแล้ว มีปลาตัวเล็กติดมาด้วยหนึ่งตัว ปล่อยกลับแม่น้ำแล้ว', 'Dry again! One small fish came out too and is back in the river.', '水舀干了，还有一条小鱼，已放回河里。'), ['pier']),
  hiccup: tap('hungry', 'hand-heart', T('สะอึก', 'Hiccups', '打嗝'), T('น้องกินขนมเร็วไปหน่อย สะอึกไม่หยุดเลย', 'Ong-Ang ate too fast and cannot stop hiccuping.', '小翁昂吃得太快，打嗝停不下来。'), T('ลูบหลังน้อง', 'Pat its back', '拍拍背'), T('หายสะอึกแล้ว คราวหน้าน้องจะเคี้ยวช้า ๆ', 'All gone. Ong-Ang will chew slowly next time.', '不打嗝了，下次小翁昂会细嚼慢咽。'), ['restaurant', 'cafe']),
  toyboat: tap('lonely', 'waves', T('เรือลอยหาย', 'The boat drifts off', '小船漂走'), T('เรือกระดาษของน้องลอยออกไปกลางน้ำ', 'Ong-Ang\'s paper boat is drifting out on the water.', '小翁昂的纸船漂到河中间去了。'), T('กวักน้ำเรียกเรือ', 'Paddle it back', '划水唤回'), T('เรือลอยกลับมาแล้ว น้องกอดไว้แน่นเลย', 'It floats back and Ong-Ang hugs it tight.', '小船漂回来了，小翁昂紧紧抱住。')),
  shy: tap('lonely', 'thumbs-up', T('ไม่มั่นใจ', 'Feeling shy', '没有自信'), T('มีคนขอถ่ายรูปด้วย แต่น้องเขินจนตัวแดง', 'Someone asks for a photo and Ong-Ang turns bright red.', '有人想合影，小翁昂害羞得脸通红。'), T('ให้กำลังใจ', 'Cheer', '加油'), T('น้องยืดตัวตรง ยิ้มสวยที่สุดในวันนี้', 'Ong-Ang stands tall with its best smile of the day.', '小翁昂站得笔直，露出今天最美的笑容。')),
};
const IDS = Object.keys(EVENTS);
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** สุ่มเหตุการณ์ให้แต่ละจุด: ไม่ซ้ำในเส้นทาง เลือกที่ยังไม่เคยเจอก่อน และให้เข้ากับประเภทสถานที่เมื่อทำได้ */
export function drawEvents(places, seen = []) {
  const out = [];
  let pool = [];
  for (const p of places) {
    if (!pool.length) pool = shuffle(IDS).sort((a, b) => seen.includes(a) - seen.includes(b)); // จุดมากกว่าจำนวนเหตุการณ์จึงจะวนซ้ำ
    const fresh = pool.filter((id) => !seen.includes(id)), from = fresh.length ? fresh : pool;
    const ok = from.filter((id) => !EVENTS[id].cats.length || EVENTS[id].cats.includes(p?.category));
    const match = ok.filter((id) => EVENTS[id].cats.length);
    const list = match.length && Math.random() < .6 ? match : ok.length ? ok : from;
    const id = list[Math.floor(Math.random() * list.length)];
    out.push(id); pool.splice(pool.indexOf(id), 1);
  }
  return out;
}

/** ตัวเลือกสามอย่าง (ของที่ถูกหนึ่ง ของอื่นสอง) ได้ชุดเดิมทุกครั้งสำหรับเหตุการณ์และจุดเดียวกัน */
export function choicesFor(id, i) {
  const picks = IDS.filter((k) => EVENTS[k].kind === 'pick' && k !== id), n = IDS.indexOf(id) + i * 5;
  const set = [id, picks[n % picks.length], picks[(n + 7) % picks.length]], r = (n + i) % 3;
  [set[0], set[r]] = [set[r], set[0]];
  return set;
}

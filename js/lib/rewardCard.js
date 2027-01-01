// การ์ดรางวัลเมื่อจบภารกิจ: วาดเป็นรูป PNG แล้วแชร์หรือบันทึกลงเครื่อง
import { t, tl } from '../i18n/index.js';
import { sceneFor, sceneName, sceneSvg } from '../components/scenes.js';
import { starsFor } from './story.js';

const loadImg = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });

export async function saveRewardCard({ route, helped, total }) {
  const W = 1080, H = 1350, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const font = (w, px) => `${w} ${px}px Prompt, 'Noto Sans SC', system-ui, sans-serif`;
  // พื้นหลัง
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#FFF3EC'); bg.addColorStop(1, '#FBE3D2');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(60, 60, W - 120, H - 120, 48); g.fill();
  g.strokeStyle = '#E7B48F'; g.lineWidth = 6; g.setLineDash([18, 14]); g.beginPath(); g.roundRect(90, 90, W - 180, H - 180, 36); g.stroke(); g.setLineDash([]);
  g.textAlign = 'center'; g.fillStyle = '#B5532A';
  g.font = font(600, 44); g.fillText(t('story.cardTitle'), W / 2, 200);
  g.fillStyle = '#3B3030'; g.font = font(500, 40); g.fillText(tl(route?.name) || '', W / 2, 262, W - 240);
  // น้องโอ่งอ่าง
  const svg = sceneSvg(sceneFor(route), { size: 500, play: false });
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try { const img = await loadImg(url); g.save(); g.beginPath(); g.roundRect((W - 500) / 2, 300, 500, 500, 40); g.clip(); g.drawImage(img, (W - 500) / 2, 300, 500, 500); g.restore(); } finally { URL.revokeObjectURL(url); }
  g.fillStyle = '#3B3030'; g.font = font(600, 46); g.fillText(t('story.winTitle'), W / 2, 870, W - 240);
  g.fillStyle = '#5A4A44'; g.font = font(400, 36); g.fillText(t('scene.got', { c: sceneName(sceneFor(route)) }), W / 2, 935, W - 240);
  const s = starsFor(helped, total);
  g.font = font(600, 84); g.fillStyle = '#E9A21A'; g.fillText('★'.repeat(s) + '☆'.repeat(3 - s), W / 2, 1050);
  g.fillStyle = '#7A6A62'; g.font = font(400, 30);
  g.fillText(t('story.helpedShort', { h: helped, t: total }), W / 2, 1110);
  g.fillText(new Date().toLocaleDateString(document.documentElement.lang || 'th'), W / 2, 1156);
  g.fillStyle = '#B5532A'; g.font = font(600, 32); g.fillText(`${t('app.name')} · tiewkohkret.github.io`, W / 2, 1225);

  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  const file = new File([blob], 'ong-ang-reward.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: t('story.cardTitle') }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// แจ้งแก้ไขข้อมูล / เสนอเพิ่มร้านค้าหรือสถานที่ — ต้องผ่านการอนุมัติจากผู้ดูแลก่อนเผยแพร่
import { t, tl } from '../i18n/index.js';
import { store, userPrefs } from '../data/store.js';
import { CATEGORIES, EDIT_FIELDS } from '../data/categories.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { toast } from '../lib/toast.js';
import { pageHead } from '../components/ui.js';
import { locationPicker } from '../components/map.js';
import { field, roleSelect, photoInput, successPanel, validate } from '../components/forms.js';

// ค่าปัจจุบันของแต่ละประเภทข้อมูล (ใช้เติมช่อง "ข้อมูลเดิม" อัตโนมัติ)
function currentValue(p, f) {
  if (!p) return '';
  const c = p.contact || {};
  return ({
    name: tl(p.name), hours: tl(p.hours), price: tl(p.price), description: tl(p.description), history: tl(p.history),
    products: (p.products || []).map(tl).join(', '), contact: [c.phone, c.line && 'LINE ' + c.line, c.facebook].filter(Boolean).join(' / '),
    location: `${p.lat}, ${p.lng}`,
  })[f] || '';
}

export function renderEdit(root, { params }) {
  const places = store.places().slice().sort((a, b) => tl(a.name).localeCompare(tl(b.name)));
  const pre = params[0] && store.place(params[0]);
  root.innerHTML = `<div class="page narrow">
    ${pageHead(t('edit.title'), t('edit.lead'), pre ? `#/place/${pre.id}` : '#/report')}
    <form id="edit-form" class="form" novalidate>
      ${field(t('edit.place'), `<select id="ep" name="placeId" required><option value="">—</option>${places.map((p) => `<option value="${esc(p.id)}" ${pre?.id === p.id ? 'selected' : ''}>${esc(tl(p.name))}</option>`).join('')}</select>`, { required: true, id: 'ep' })}
      ${field(t('edit.role'), roleSelect('role', 'owner'), { required: true })}
      ${field(t('edit.field'), `<select id="ef" name="field" required>${EDIT_FIELDS.map((f) => `<option value="${f}">${esc(t('edit.f.' + f))}</option>`).join('')}</select>`, { required: true, id: 'ef' })}
      ${field(t('edit.old'), `<textarea id="eo" name="oldValue" rows="2" maxlength="600"></textarea>`, { id: 'eo' })}
      ${field(t('edit.new'), `<textarea id="en" name="newValue" rows="3" maxlength="1000" required></textarea>`, { required: true, id: 'en' })}
      <div id="loc-wrap" hidden>${field(t('edit.f.location'), '<div id="picker"></div>')}</div>
      ${field(t('edit.why'), `<textarea id="ew" name="why" rows="2" maxlength="500" required></textarea>`, { required: true, id: 'ew' })}
      ${field(t('edit.evidence'), '<div id="photo"></div>')}
      ${field(t('c.name'), `<input id="enm" name="name" maxlength="80" required autocomplete="name">`, { required: true, id: 'enm' })}
      ${field(t('c.contact'), `<input id="ec" name="contact" maxlength="120" required>`, { required: true, id: 'ec', hint: t('c.contactHint') })}
      <p class="small muted">${icon('lock', 14)} ${esc(t('c.privacy'))}</p>
      <div class="form-actions"><button type="submit" class="btn btn--primary btn--lg">${icon('pencil', 18)}${esc(t('c.submit'))}</button></div>
    </form></div>`;

  const form = root.querySelector('#edit-form');
  const photo = photoInput(root.querySelector('#photo'));
  let picker = null;
  const sync = () => {
    const p = store.place(form.placeId.value);
    form.oldValue.value = currentValue(p, form.field.value);
    const isLoc = form.field.value === 'location';
    root.querySelector('#loc-wrap').hidden = !isLoc;
    if (isLoc && !picker) picker = locationPicker(root.querySelector('#picker'), { initial: p, context: store.places(), onChange: (v) => { form.newValue.value = `${v.lat}, ${v.lng}`; } });
  };
  form.placeId.addEventListener('change', sync);
  form.field.addEventListener('change', sync);
  sync();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(form)) return;
    const fd = new FormData(form);
    try {
      const rec = store.addEditRequest({
        placeId: fd.get('placeId'), field: fd.get('field'), oldValue: fd.get('oldValue').trim(), newValue: fd.get('newValue').trim(),
        why: fd.get('why').trim(), evidence: photo.get(), location: picker?.get() || null,
        reporter: { name: fd.get('name').trim(), role: fd.get('role'), contact: fd.get('contact').trim() },
      });
      userPrefs.addMine('edit', rec.id);
      root.querySelector('.page').innerHTML = successPanel({ title: t('c.sent'), message: t('edit.done'), ticket: rec.id,
        actions: `<a class="btn btn--primary" href="#/my">${esc(t('report.track'))}</a><a class="btn btn--outline" href="#/place/${esc(rec.placeId)}">${esc(t('c.back'))}</a>` });
    } catch { /* quota */ }
  });
}

// เพิ่มสถานที่ใหม่: เฉพาะเจ้าของร้าน/สถานที่ (ผ่านการยืนยันจากผู้ดูแล) หรือผู้ดูแล (เพิ่มตรงในหน้าผู้ดูแล)
function renderWho(root) {
  const opt = (href, ic, title, sub, primary) => `<a class="who-opt${primary ? ' is-main' : ''}" href="${href}">
    <span class="who-opt__ic">${icon(ic, 26)}</span><span><b>${esc(title)}</b><small>${esc(sub)}</small></span>${icon('chevron-right', 20)}</a>`;
  root.innerHTML = `<div class="page narrow">
    ${pageHead(t('add.whoTitle'), t('add.whoLead'), '#/report')}
    <div class="who-list">
      ${opt('#/add?as=owner', 'store', t('add.iOwner'), t('add.iOwnerSub'), true)}
      ${opt('#/admin/places', 'shield-check', t('add.iAdmin'), t('add.iAdminSub'))}
      ${opt('#/voice', 'message-circle', t('add.iTourist'), t('add.iTouristSub'))}
    </div></div>`;
}

export function renderAdd(root, { query = {} } = {}) {
  if (query.as !== 'owner') return renderWho(root);
  const cats = CATEGORIES.filter((c) => !['bin', 'toilet', 'pier'].includes(c.id));
  root.innerHTML = `<div class="page narrow">
    ${pageHead(t('add.title'), t('add.lead'), '#/add')}
    <form id="add-form" class="form" novalidate>
      ${field(t('add.placeName'), `<input id="an" name="placeName" maxlength="120" required>`, { required: true, id: 'an' })}
      ${field(t('add.category'), `<select id="acat" name="category" required>${cats.map((c) => `<option value="${c.id}">${esc(t('cat.' + c.id))}</option>`).join('')}</select>`, { required: true, id: 'acat' })}
      ${field(t('c.location'), '<div id="picker"></div>', { required: true })}
      ${field(t('add.desc'), `<textarea id="ad" name="desc" rows="3" maxlength="800" required></textarea>`, { required: true, id: 'ad' })}
      ${field(t('add.products'), `<textarea id="apr" name="products" rows="2" maxlength="500"></textarea>`, { id: 'apr' })}
      ${field(t('add.hours'), `<input id="ah" name="hours" maxlength="120">`, { id: 'ah' })}
      ${field(t('add.placeContact'), `<input id="apc" name="placeContact" maxlength="120">`, { id: 'apc' })}
      ${field(t('c.photo'), '<div id="photo"></div>')}
      ${field(t('add.ownerRole'), `<select id="arole" name="role" required><option value="owner">${esc(t('add.roleOwner'))}</option><option value="staff">${esc(t('add.roleStaff'))}</option></select>`, { required: true, id: 'arole' })}
      ${field(t('c.name'), `<input id="arn" name="name" maxlength="80" required autocomplete="name">`, { required: true, id: 'arn' })}
      ${field(t('c.contact'), `<input id="arc" name="contact" maxlength="120" required inputmode="tel" autocomplete="tel">`, { required: true, id: 'arc', hint: t('add.ownerContactHint') })}
      <label class="check"><input type="checkbox" name="consent" required><span>${esc(t('add.consent'))}</span></label>
      <p class="small muted">${icon('lock', 14)} ${esc(t('c.privacy'))}</p>
      <div class="form-actions"><button type="submit" class="btn btn--primary btn--lg">${icon('plus', 18)}${esc(t('c.submit'))}</button></div>
    </form></div>`;
  const form = root.querySelector('#add-form');
  const picker = locationPicker(root.querySelector('#picker'), { context: store.places() });
  const photo = photoInput(root.querySelector('#photo'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!picker.get()) { toast(t('c.noPin'), 'warn'); root.querySelector('#picker').scrollIntoView({ block: 'center' }); return; }
    if (!validate(form)) return;
    const fd = new FormData(form);
    try {
      const rec = store.addPlaceRequest({
        placeName: fd.get('placeName').trim(), category: fd.get('category'), lat: picker.get().lat, lng: picker.get().lng,
        desc: fd.get('desc').trim(), products: fd.get('products').trim(), hours: fd.get('hours').trim(), placeContact: fd.get('placeContact').trim(),
        photo: photo.get(), reporter: { name: fd.get('name').trim(), role: fd.get('role'), contact: fd.get('contact').trim() },
      });
      userPrefs.addMine('add', rec.id);
      root.querySelector('.page').innerHTML = successPanel({ title: t('c.sent'), message: t('add.done'), ticket: rec.id,
        actions: `<a class="btn btn--primary" href="#/my">${esc(t('report.track'))}</a>` });
    } catch { /* quota */ }
  });
  return () => picker.map?.remove();
}

import * as store from './store.js';
import { pagePicture } from './capture.js';
import { zip } from './zip.js';

const R = () => window.folio && window.folio.reader;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const btn = (text, onclick) => el('button', { textContent: text, onclick, type: 'button' });
const snips = async () => (await store.notesFor(R().meta.id)).filter((n) => n.snip)
  .sort((a, b) => a.page - b.page || a.snip.y0 - b.snip.y0);

document.head.append(el('style', { textContent: `
#sn-bar{position:fixed;left:12px;bottom:calc(90px + env(safe-area-inset-bottom));z-index:40;display:flex;gap:8px}
#sn-bar[hidden]{display:none}
#sn-bar button,#sn button{border:0;border-radius:20px;padding:10px 14px;background:#efe6d3;color:#1a1917;font-size:15px}
#sn{position:fixed;inset:0;z-index:50;overflow:auto;background:#f8f4ea;color:#1a1917;padding:calc(12px + env(safe-area-inset-top)) 12px 40px}
#sn img{max-width:100%;display:block;margin:auto}
#sn input,#sn textarea{width:100%;box-sizing:border-box;margin-top:8px;padding:10px;font-size:16px;border:1px solid #d9cbb0;border-radius:10px;background:#fff;color:#1a1917}
#sn-pick{position:relative;touch-action:none;margin-top:10px}
#sn-box{position:absolute;border:2px solid #9a6b3f;background:#9a6b3f22}` }));

const close = () => document.getElementById('sn')?.remove();
function sheet(...kids) { close(); document.body.append(el('div', { id: 'sn' }, btn('✕ إغلاق', close), ...kids)); }

async function crop(n) {
  if (n.img) return (await fetch(n.img)).blob();
  const { canvas } = await pagePicture(R(), n.page, { width: 2400 });
  const { x0, y0, x1, y1 } = n.snip;
  const c = el('canvas', { width: Math.round((x1 - x0) * canvas.width), height: Math.round((y1 - y0) * canvas.height) });
  c.getContext('2d').drawImage(canvas, x0 * canvas.width, y0 * canvas.height, c.width, c.height, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
}

async function cut() {
  const page = R().pageHere();
  const { blob } = await pagePicture(R(), page, { width: 1400 });
  const box = el('div', { id: 'sn-box' });
  const pick = el('div', { id: 'sn-pick' }, el('img', { src: URL.createObjectURL(blob), draggable: false }), box);
  let a, s;
  const at = (e) => { const r = pick.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top].map((v, i) => Math.min(1, Math.max(0, v / (i ? r.height : r.width)))); };
  pick.onpointerdown = (e) => { a = at(e); pick.setPointerCapture(e.pointerId); };
  pick.onpointermove = (e) => {
    if (!a) return;
    const b = at(e);
    s = { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) };
    Object.assign(box.style, { left: s.x0 * 100 + '%', top: s.y0 * 100 + '%', width: (s.x1 - s.x0) * 100 + '%', height: (s.y1 - s.y0) * 100 + '%' });
  };
  pick.onpointerup = () => { a = null; };
  const title = el('input', { placeholder: 'عنوان الفكرة' });
  const text = el('textarea', { rows: 4, placeholder: 'ملاحظتك… (#وسم و [[رابط]])' });
  const save = btn('حفظ الاقتباس', async () => {
    if (!s || s.x1 - s.x0 < 0.03 || s.y1 - s.y0 < 0.01) return alert('اسحبي مربع على الجزء الأول');
    const note = { id: crypto.randomUUID(), bookId: R().meta.id, page, snip: s, title: title.value.trim(), text: text.value.trim() || '✂️', u: 0.96, v: s.y0, madeAt: Date.now(), changedAt: Date.now(), book: name(), label: R().pageName(page) };
    const pic = await crop(note);
    note.img = await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(pic); });
    await store.putNote(note);
    window.folio.ui.forgetNotes?.();
    close();
  });
  sheet(pick, title, text, save);
}

async function list() {
  const all = await snips();
  const search = el('input', { placeholder: 'ابحثي في ملاحظاتك' });
  const cards = all.map((n) => {
    const img = el('img');
    const title = el('input', { value: n.title || '', placeholder: 'عنوان الفكرة' });
    const text = el('textarea', { rows: 3, value: n.text });
    title.onchange = text.onchange = () => store.putNote(Object.assign(n, { title: title.value, text: text.value, changedAt: Date.now() }));
    const card = el('section', {}, el('p', { textContent: 'صفحة ' + R().pageName(n.page) }), img, title, text,
      btn('مسح', async () => { if (confirm('تمسحي الاقتباس؟')) { await store.deleteNote(n.id); card.remove(); } }));
    return { n, img, card };
  });
  search.oninput = () => cards.forEach(({ n, card }) => { card.hidden = !`${n.title} ${n.text}`.includes(search.value); });
  sheet(btn('تصدير Day One', () => send(dayOne)), btn('تصدير Obsidian', () => send(obsidian)), btn('كل الكتب لـ Obsidian', () => send(obsidian, true)), search, ...cards.map((c) => c.card));
  for (const c of cards) c.img.src = URL.createObjectURL(await crop(c.n));
}

async function send(make, every) {
  sheet(el('p', { textContent: 'بجهّز الملف…' }));
  const all = every ? (await store.allNotes()).filter((n) => n.snip).sort((a, b) => a.page - b.page || a.snip.y0 - b.snip.y0) : await snips();
  if (!all.length) return sheet(el('p', { textContent: 'مفيش اقتباسات لسه' }));
  const file = new File([await zip(await make(all))], `${name()}-${make.name}.zip`, { type: 'application/zip' });
  sheet(btn('حفظ / مشاركة الملف', async () => {
    if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
    el('a', { href: URL.createObjectURL(file), download: file.name }).click();
  }));
}
const name = () => (R().meta.title || 'book').replace(/[\\/:*?"<>|#^[\]]/g, ' ').trim().slice(0, 60);

async function obsidian(all) {
  const files = [], books = new Map();
  for (const n of all) {
    const book = n.book || name();
    if (!books.has(book)) books.set(book, [`# ${book}`, '']);
    const pic = `snip-${n.id}.jpg`;
    const page = 'صفحة ' + (n.label || n.page);
    files.push({ name: `attachments/${pic}`, blob: await crop(n) });
    books.get(book).push(`## ${n.title || page}`, `![[${pic}]]`, '', n.text, '', page, '');
  }
  for (const [book, md] of books) files.push({ name: `${book}.md`, blob: new Blob([md.join('\n')]) });
  return files;
}

async function dayOne(all) {
  const id = () => crypto.randomUUID().replace(/-/g, '').toUpperCase();
  const files = [], photos = [];
  let text = `# ${name()}\n\n`;
  for (const [i, n] of all.entries()) {
    const blob = await crop(n);
    const hash = md5(new Uint8Array(await blob.arrayBuffer()));
    const identifier = id();
    files.push({ name: `photos/${hash}.jpeg`, blob });
    photos.push({ identifier, md5: hash, type: 'jpeg', orderInEntry: i });
    text += `![](dayone-moment://${identifier})\n\n${n.title ? `**${n.title}**\n\n` : ''}${n.text}\n\n`;
  }
  const entry = { uuid: id(), creationDate: new Date().toISOString().slice(0, 19) + 'Z', text, photos };
  files.push({ name: 'Quotes.json', blob: new Blob([JSON.stringify({ metadata: { version: '1.0' }, entries: [entry] })]) });
  return files;
}

function md5(data) {
  const len = data.length, words = new Uint32Array((((len + 8) >> 6) + 1) * 16);
  for (let i = 0; i < len; i++) words[i >> 2] |= data[i] << (8 * (i % 4));
  words[len >> 2] |= 0x80 << (8 * (len % 4));
  words[words.length - 2] = len * 8;
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
  for (let o = 0; o < words.length; o += 16) {
    let [a, b, c, d] = h;
    for (let i = 0; i < 64; i++) {
      const r = i >> 4;
      const f = r === 0 ? (b & c) | (~b & d) : r === 1 ? (d & b) | (~d & c) : r === 2 ? b ^ c ^ d : c ^ (b | ~d);
      const g = [i, 5 * i + 1, 3 * i + 5, 7 * i][r] % 16;
      const s = S[r * 4 + (i % 4)];
      const x = (a + f + Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) + words[o + g]) | 0;
      [a, d, c, b] = [d, c, b, (b + ((x << s) | (x >>> (32 - s)))) | 0];
    }
    [a, b, c, d].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
  }
  return h.map((v) => [0, 8, 16, 24].map((s) => ((v >>> s) & 255).toString(16).padStart(2, '0')).join('')).join('');
}

const count = el('button', { onclick: list, type: 'button' });
const bar = el('div', { id: 'sn-bar', hidden: true }, btn('✂️ قصّ', cut), count);
document.body.append(bar);
setInterval(async () => {
  const r = R();
  bar.hidden = !(r && r.isOpen);
  if (bar.hidden) return;
  const all = await snips().catch(() => []);
  const here = all.filter((n) => n.page === r.pageHere()).length;
  count.textContent = here ? `🔖 ${here} هنا · ${all.length}` : `ملاحظاتي ${all.length}`;
}, 800);

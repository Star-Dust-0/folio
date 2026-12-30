// The catalogue: free libraries searched from inside Folio (catalogue.js). A tap on a text brings it onto the shelf; one that is
// there already is opened.
import { ICON } from './icons.js';
import { clearing, $, esc, field, typing } from './ui-common.js';
import { pickOf, setPick } from './downloads.js';

let C = null; // (catalogue.js, fetched when it is first wanted)
const names = new Intl.DisplayNames(['en'], { type: 'language', fallback: 'code' });
const tongue = (l) => (l === 'grc' ? 'Ancient Greek' : l === 'el' ? 'Greek' : l ? names.of(l) : '');
const PAGE = 60;
const arabic = (s) => /[\u0600-\u06ff]/.test(s);

export class CatalogueUI {
  async openCatalogue() {
    this.pop('add-menu', false);
    C ||= await import('./catalogue.js');
    const c = (this.cat ||= { words: '', lib: null, lang: null, jobs: new Map() });
    const body = this.openPanel('catalogue', 'Catalogue', '<div class="strips"><div class="strip" data-k="lib" role="group" aria-label="Library"></div><div class="strip" data-k="lang" role="group" aria-label="Language" hidden></div></div><div class="dl" id="dl" hidden></div><div class="found"></div>', field('f-cat', 'Search free libraries', c.words));
    const input = $('f-cat');
    input.placeholder = 'ابحث: عنوان أو مؤلف';
    input.dir = 'auto'; // (what she types decides which way the field reads)
    c.lib = c.lang = null; // (all libraries again; the words stay, marked, so that new ones take their place)
    clearing(input);
    const box = body.querySelector('.found');
    const here = () => this.panelMode === 'catalogue' && body.contains(box);
    let wait = 0;
    const ask = (ms = 0) => {
      clearTimeout(wait);
      wait = setTimeout(() => here() && this.lookUp(box), ms);
    };
    input.addEventListener('input', () => {
      c.words = input.value;
      // (letters of Arabic: she means the Arabic books, so the language is Arabic until she says otherwise)
      if (arabic(c.words)) {
        if (!c.lang) (c.lang = 'ar'), (c.langAuto = true);
      } else if (c.langAuto) (c.lang = null), (c.langAuto = false);
      ask(260);
    });
    typing(input, () => {
      input.blur();
      ask();
    });
    body.querySelector('.strips').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const k = b.parentElement.dataset.k;
      c[k] = c[k] === b.dataset.v ? null : b.dataset.v || null;
      if (k === 'lib') c.lang = null;
      if (k === 'lang') c.langAuto = false;
      body.scrollTop = 0;
      ask();
    });
    box.addEventListener('click', (e) => {
      const more = e.target.closest('[data-lib]');
      if (more) {
        c.lib = more.dataset.lib;
        body.scrollTop = 0;
        return ask();
      }
      const chip = e.target.closest('[data-format]');
      if (chip) {
        e.preventDefault();
        this.takeRow(box.rows[+chip.dataset.row], chip, chip.dataset.format);
        for (const c of chip.parentElement.querySelectorAll('[data-format]')) c.setAttribute('aria-pressed', String(c === chip));
        return;
      }
      const b = e.target.closest('[data-row]');
      if (b) this.takeRow(box.rows[+b.dataset.row], b);
    });
    body.onscroll = () => here() && box.more && body.scrollTop + body.clientHeight > body.scrollHeight - 500 && box.more();
    // (what is coming, and what has come: the queue goes on with this panel shut)
    if (this.dlOff) this.dlOff();
    this.dlOff = this.app.downloads.subscribe(() => here() && this.syncDownloads());
    this.syncDownloads();
    this.lookUp(box);
    if (!matchMedia('(pointer: coarse)').matches || !c.words) input.focus({ preventScroll: true });
    if (c.words) input.select();
    clearInterval(this.fmtT);
    this.fmtT = setInterval(() => this.panelMode === 'catalogue' && this.offerFormats(), 900);
  }

  /** What there is, for what stands in the field. */
  async lookUp(box) {
    const c = this.cat;
    const turn = (box.turn = (box.turn || 0) + 1);
    if (this.catStop) this.catStop.abort();
    const { signal } = (this.catStop = new AbortController());
    const now = () => box.turn === turn && this.panelMode === 'catalogue';
    const words = c.words.trim();
    const { lib, lang } = c;
    const live = (key) => C.LIBRARIES.find((l) => l.key === key).live;
    this.catStrips(lib, []);
    box.more = null;
    if (!words && (!lib || live(lib))) {
      // (nothing asked yet: the libraries themselves, and a few books to begin with)
      box.rows = [];
      const list = `<ul class="rows">${C.LIBRARIES.map((l) => `<li><button type="button" data-lib="${l.key}"><span class="w">${esc(l.name)}</span>${ICON.right}</button></li>`).join('')}</ul>`;
      // (a library that is asked as you type has nothing to show until a word is in the field: say so, never leave it blank)
      const asked = lib ? `<p class="none">Type a title or an author to search ${esc((C.LIBRARIES.find((l) => l.key === lib) || {}).name || 'this library')}.</p>` : '';
      box.innerHTML = asked + list;
      if (!lib) {
        // (a few books from the lists that came with the app, so that there is something to open before a word is typed)
        (async () => {
          for (const key of ['hindawi', 'standard', 'gutenberg']) {
            let r;
            try {
              r = await C.search({ words: '', lib: key, many: 4 });
            } catch (e) {
              continue;
            }
            if (!now() || !r.rows || !r.rows.length) continue;
            const l = C.LIBRARIES.find((x) => x.key === key);
            const el = document.createElement('section');
            el.innerHTML = `<h3><button type="button" data-lib="${key}">${esc(l.name)}<span class="n">${r.total.toLocaleString('en')}</span>${ICON.right}</button></h3><ul class="rows books cat">${r.rows.map((x) => this.catRow(x, box)).join('')}</ul>`;
            box.append(el);
          }
        })();
      }
      return;
    }
    const online = { archive: C.searchArchive, wikisource: C.searchWiki };
    box.setAttribute('aria-busy', 'true');
    if (lib) {
      // one library, all of it
      let from = 0;
      let total = 1;
      let busy = false;
      box.rows = [];
      const list = document.createElement('ul');
      list.className = 'rows books cat';
      const next = async () => {
        if (busy || from >= total) return;
        busy = true;
        try {
          const many = lib === 'archive' ? 25 : PAGE;
          const r = online[lib] ? await online[lib]({ words, lang, from, many, signal }) : await C.search({ words, lib, lang, from, many });
          if (!now()) return;
          if (!from) box.replaceChildren(list);
          total = r.lost ? 0 : r.total;
          if (r.lost) throw new Error('lost');
          from += many;
          if (r.langs) this.catStrips(lib, r.langs);
          else this.catStrips(lib, lang ? [[lang, 0]] : [...new Set(r.rows.map((x) => x.lang).filter(Boolean))].map((x) => [x, 0]));
          this.catCount(total);
          list.insertAdjacentHTML('beforeend', r.rows.map((x) => this.catRow(x, box)).join(''));
          if (!total) box.innerHTML = this.catNone();
        } catch (e) {
          if (now() && e.name !== 'AbortError') box.innerHTML = this.catNone(true);
          total = 0;
        }
        busy = false;
        box.removeAttribute('aria-busy');
      };
      box.more = next;
      return next();
    }
    // all of them: the best of each, and how many more it has
    const part = new Map();
    const show = (key, r) => {
      if (!now()) return;
      if (!part.size) (box.innerHTML = ''), (box.rows = []);
      if (part.has(key) || !r.rows.length) return;
      const l = C.LIBRARIES.find((x) => x.key === key);
      const el = document.createElement('section');
      const more = r.total > r.rows.length;
      el.innerHTML = `<h3><button type="button" data-lib="${key}">${esc(l.name)}${more ? `<span class="n">${r.total.toLocaleString('en')}</span>${ICON.right}` : ''}</button></h3><ul class="rows books cat">${r.rows.map((x) => this.catRow(x, box)).join('')}</ul>`;
      part.set(key, el);
      box.append(el);
    };
    const own = await C.search({ words, lib: null, lang, many: 4 });
    if (!now()) return;
    for (const g of own.groups || []) show(g.lib, g);
    this.catStrips(null, own.langs || []);
    let failed = 0;
    await Promise.all(Object.entries(online).map(([key, fn]) => fn({ words, lang, from: 0, many: key === 'archive' ? 25 : 12, signal }).then((r) => show(key, { total: r.total, rows: r.rows.slice(0, 4) })).catch((e) => e.name !== 'AbortError' && failed++)));
    if (!now()) return;
    box.removeAttribute('aria-busy');
    if (!part.size) box.innerHTML = this.catNone(failed > 1);
  }

  catNone(lost = false) {
    return `<p class="none">${lost ? 'No connection' : 'Nothing found'}</p>`;
  }

  catCount(n) {
    const el = this.panel.querySelector('.find .n');
    if (el) el.textContent = n ? n.toLocaleString('en') : '';
  }

  /** The libraries, and the languages of what was found. */
  catStrips(lib, langs) {
    const c = this.cat;
    const [a, b] = this.panelBody.querySelectorAll('.strips .strip');
    if (!a) return;
    this.catCount(0);
    a.hidden = !c.words.trim() && !lib;
    const chip = (v, on, text) => `<button type="button" data-v="${v}" aria-pressed="${on}">${esc(text)}</button>`;
    const libs = C.LIBRARIES.map((l) => chip(l.key, l.key === lib, l.name)).join('');
    if (a.dataset.now !== `${lib}`) (a.innerHTML = libs), (a.dataset.now = `${lib}`), a.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    const some = [...langs].sort((a, b) => (b[0] === 'ar') - (a[0] === 'ar') || b[1] - a[1]).slice(0, 14);
    if (c.lang && !some.some(([l]) => l === c.lang)) some.unshift([c.lang, 0]);
    b.hidden = some.length < 2 && !c.lang;
    b.innerHTML = some.map(([l]) => chip(l, l === c.lang, tongue(l))).join('');
  }

  catRow(row, box) {
    const i = box.rows.push(row) - 1;
    const arabic = row.lib === 'hindawi' || row.lang === 'ar';
    // The name stands in its own span and the facts after it in another: a name longer than the row ends on an ellipsis
    // and the language is still there. One string cut by the row's edge left a bare "(" and lost the language.
    const rest = [arabic ? '' : tongue(row.lang), row.more && !/^(?:eulogikon|greeklibrary|idealism)$/.test(row.lib) ? `tr. ${row.more}` : row.more, row.volume, row.year].filter(Boolean).join(' · ');
    const pic =
      row.lib === 'archive'
        ? `<span class="pic"><img src="https://archive.org/services/img/${encodeURIComponent(row.key)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>`
        : row.lib === 'hindawi'
          ? `<span class="pic"><img src="https://downloads.hindawi.org/covers/svg/270x360/${encodeURIComponent(row.key)}.svg" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>`
          : '';
    return `<li><button type="button" data-row="${i}" data-src="${esc(C.sourceOf(row))}">${pic}<span class="w"${arabic ? ' dir="rtl"' : ''}><b>${esc(row.title)}</b><small>${row.author ? `<span class="au">${esc(row.author)}</span>` : ''}${rest ? `<span class="rest">${row.author ? '\u00a0·\u00a0' : ''}${esc(rest)}</span>` : ''}</small></span><span class="state">${this.catState(row)}</span></button><span class="fmts" data-for="${i}"></span></li>`;
  }

  catState(row) {
    const src = C.sourceOf(row);
    const job = this.app.downloads.get(src);
    if (job && job.state !== 'done') {
      if (job.state === 'failed') return `<span class="failed" role="img" aria-label="It did not come">!</span>`;
      const p = job.total ? Math.min(99, Math.round((100 * job.got) / job.total)) : 4;
      return `<i class="ring" style="--p:${p}" role="progressbar" aria-label="Coming down"></i>`;
    }
    return this.app.metas.some((m) => m.source === src) ? `<span role="img" aria-label="On the shelf">${ICON.book}</span>` : `<span role="img" aria-label="Fetch it">${ICON.fetch}</span>`;
  }

  /**
   * What a book can come as, in its own row: its pages as a PDF, or the text the Archive read off them as an EPUB.
   * A scan's PDF can be a hundred megabytes; the EPUB of the same book is often a tenth of that, and it is the one
   * Folio can set in any type. Both are shown with what they weigh, so the choice is made before the tap.
   */
  async offerFormats() {
    const box = this.panelBody.querySelector('.found');
    if (!box || !box.rows) return;
    const todo = [...this.panelBody.querySelectorAll('.fmts[data-for]')].filter((el) => !el.dataset.done).slice(0, 8);
    for (const el of todo) {
      const row = box.rows[+el.dataset.for];
      el.dataset.done = '1';
      if (!row || row.lib !== 'archive') continue;
      const offers = await C.formatsOf(row).catch(() => null);
      if (!offers || this.panelMode !== 'catalogue' || !el.isConnected) continue;
      const mb = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n > 1e8 ? 0 : 1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
      const src = C.sourceOf(row);
      // (what each one is, in a few words: the pages as they were scanned, or the text rebuilt from them. Arabic
      // scans are usually the better read: the Archive's Arabic OCR mangles the text layer and loses the vowel marks)
      const AR = row.lib === 'hindawi' || row.lang === 'ar';
      const said = {
        pdf: 'the scanned pages',
        epub: 'text rebuilt from the scan',
      };
      const both = ['pdf', 'epub'].filter((k) => offers[k]);
      const keep = pickOf(src);
      // (a remembered choice only says which one she reaches for first: it never answers the question for her)
      const order = keep && both.includes(keep) ? [keep, ...both.filter((k) => k !== keep)] : both.length > 1 && AR ? ['pdf', 'epub'] : both;
      el.innerHTML =
        order
          .map((k) =>
            offers[k]
              ? `<button type="button" data-format="${k}" data-row="${el.dataset.for}" title="${esc(said[k])}"><b>${k.toUpperCase()}</b><span>${esc(said[k])} · ${mb(offers[k].size)}</span></button>`
              : '',
          )
          .join('') + (el.dataset.ask ? '<em>Which one?</em>' : '');
    }
  }

  /** A tap: fetch it, stop fetching it, or go to it. format: 'epub' | 'pdf' when she chose one. */
  async takeRow(row, el, format = null) {
    const src = C.sourceOf(row);
    const has = this.app.metas.find((m) => m.source === src);
    if (has) {
      this.closePanel();
      return this.app.reader.isOpen ? this.app.openBookById(has.id) : this.app.selectBook(has.id);
    }
    const job = this.app.downloads.get(src);
    if (job && (job.state === 'fetching' || job.state === 'queued' || job.state === 'importing')) return this.app.downloads.stop(src);
    let pick = format;
    if (!pick && row.lib === 'archive') {
      const offers = await C.formatsOf(row).catch(() => null);
      const both = offers ? ['pdf', 'epub'].filter((k) => offers[k]) : [];
      // (two ways to read it: she says which, every time. One way: it comes as it is.)
      if (both.length > 1) return this.askFormat(el);
      if (both.length === 1) pick = both[0];
    }
    if (format) setPick(src, format);
    this.app.downloads.start({ ...row, format: pick }, { format: pick });
    this.syncDownloads();
  }

  /** Two ways to read the same book: open the two and let her choose before anything is fetched. */
  askFormat(el) {
    const holder = el.parentElement && el.parentElement.querySelector('.fmts');
    if (!holder) return;
    holder.dataset.ask = '1';
    const go = () => {
      const first = holder.querySelector('[data-format]');
      if (first) first.focus({ preventScroll: true });
      holder.scrollIntoView({ block: 'nearest' });
    };
    if (holder.querySelector('[data-format]')) go();
    else this.offerFormats().then(go, () => {});
  }

  /** What is coming, and what has come: a line for each, in the panel's own voice. */
  syncDownloads() {
    const list = this.panelBody.querySelector('#dl');
    if (!list) return;
    const jobs = this.app.downloads.list();
    list.hidden = !jobs.length;
    const mb = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n > 1e8 ? 0 : 1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
    const when = (s) => (s >= 60 ? `${Math.round(s / 60)} min` : `${Math.round(s)} s`);
    list.innerHTML = jobs
      .map((j) => {
        const share = j.total ? Math.min(1, j.got / j.total) : 0;
        const left = j.speed && j.total && j.got ? Math.max(0, (j.total - j.got) / j.speed) : 0;
        const said =
          j.state === 'done'
            ? 'on the shelf'
            : j.state === 'failed'
              ? j.error || 'it did not come'
              : j.state === 'importing'
                ? 'setting it'
                : j.state === 'queued'
                  ? 'next'
                  : `${mb(j.got)}${j.total ? ` of ${mb(j.total)}` : ''}${left ? ` · ${when(left)} left` : ''}`;
        return `<div class="dl-row" data-state="${j.state}"><span class="dl-t" dir="auto">${esc(j.title)}</span><span class="dl-s">${esc(said)}</span><i class="dl-b" style="--p:${(share * 100).toFixed(1)}%"></i><button type="button" class="dl-x" data-stop="${esc(j.key)}" aria-label="${j.state === 'done' ? 'Clear' : 'Stop'} ${esc(j.title)}">${ICON.close}</button></div>`;
      })
      .join('');
    if (!list.dataset.on) {
      list.dataset.on = '1';
      list.addEventListener('click', (e) => {
        const b = e.target.closest('[data-stop]');
        if (b) this.app.downloads.stop(b.dataset.stop);
      });
    }
    // the mark in each row follows the queue
    for (const b of this.panel.querySelectorAll('[data-src]')) {
      const row = this.rowOf(b.dataset.src);
      const state = b.querySelector('.state');
      if (!row || !state) continue;
      const said = this.catState(row);
      if (state.innerHTML !== said) state.innerHTML = said;
    }
  }

  /** The row a book in the list stands for (the list keeps them, so a state can be drawn again). */
  rowOf(src) {
    const box = this.panelBody.querySelector('.found');
    const rows = (box && box.rows) || [];
    return rows.find((r) => C.sourceOf(r) === src) || null;
  }
}

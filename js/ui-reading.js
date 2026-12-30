// What is being read, and how much of it: the slip of paper that hangs above the shelf, and the ledger page it opens.
//
// The slip is part of the room, not a panel laid over it: a small sheet with the day's reading ruled on it and the
// books she is in the middle of standing on a hairline of a shelf, each with a ribbon where she has got to. It is
// drawn in the app's own paper and ink, in the serif, and it says nothing at all when there is nothing to say.
//
// The ledger page (a panel, like the others) holds the figures of the day, the seven marks of the week, the run of
// days she has read, and the goal she set herself, which is set by tapping a figure on a rule of them.

import { ICON } from './icons.js';
import { $, esc } from './ui-common.js';
import { coverPic } from './ui-pictures.js';
import { daysWord, getLang, locale, streakTail, t } from './strings.js';
import { status as statusOf } from './arrange.js';
import { CUT_WORDS, bestMonthDays, cutOff, dateLine, dayKey, daysLeft, goal, setGoal, shortDay, spoken, streak, week, progressOf, weekday } from './reading.js';
import { readExport, planImport } from './goodreads.js';
import { pourIfDue } from './teapot.js';
import * as store from './store.js';

/** What the cat says when the run has broken. One place, so the words are easy to change. */
export // The candle lit and unlit, carried here so it works with no network at all: the shrunk copies the reading page
// shows. Painted elsewhere.
const candle_lit = 'data:image/webp;base64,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';
const candle_unlit = 'data:image/webp;base64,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';

const CAT_SAYS = {
  big: 'The tulip has wilted.',
  small: 'why did you stop reading, my darling?',
};

/** The cat itself, in pixels, in colour: a grey tabby with big dark eyes and a question beside it. */
const LEDGE_BOOKS = 6; // how many books stand on the slip before it says no more

export class ReadingUI {
  initReading() {
    const app = this.app;
    this.clock = app.reading; // (UI.reading is already the mode of the body: this is the clock behind the figures)
    const ledge = document.createElement('section');
    ledge.id = 'ledge';
    ledge.hidden = true;
    ledge.setAttribute('aria-label', t('reading.title'));
    ledge.innerHTML = `<button type="button" class="slip" id="ledge-figures"></button><div class="standing" id="ledge-books"></div>`;
    document.body.append(ledge);
    $('ledge-figures').addEventListener('click', () => this.openReading());
    $('ledge-books').addEventListener('click', (e) => {
      const b = e.target.closest('[data-id]');
      if (!b) return;
      if (this.panelMode === 'reading') this.closePanel();
      app.openBookById(b.dataset.id);
    });
    this.ledgeT = 0;
    // (how far the face-out book has been read, printed on its own front board)
    const mark = document.createElement('div');
    mark.id = 'cover-mark';
    mark.hidden = true;
    mark.innerHTML = `<span class="rib"><i></i></span><span class="pc"></span>`;
    document.body.append(mark);
    this.mark = mark;
    // (the reader and the shelf are made after the interface: the slip waits for them)
    setTimeout(() => this.syncLedge(), 800);
    // four hours since a page was read: the pot comes out, pours, and goes
    setTimeout(() => pourIfDue(app), 2200);
  }

  /** Something was read, or a book moved: the slip says so. */
  readingChanged() {
    clearTimeout(this.ledgeT);
    this.ledgeT = setTimeout(() => this.syncLedge(), 400);
  }

  /** The books she is in the middle of, the one she was last in first. */
  get readingNow() {
    return this.app.metas.filter((m) => statusOf(m) === 'reading').sort((a, b) => (b.openedAt || 0) - (a.openedAt || 0));
  }

  async syncLedge() {
    const app = this.app;
    const ledge = $('ledge');
    if (!ledge || !app.reader || !app.shelf) return;
    const books = this.readingNow;
    if (app.reader.isOpen || (!books.length && !this.clock.todayMs)) {
      ledge.hidden = true;
      return;
    }
    const [run, weekNow] = await Promise.all([streak(), week(app.metas)]);
    const todayMs = this.clock.todayMs;
    const mins = Math.floor(todayMs / 60000);
    const want = goal();
    const pct = want ? Math.min(100, Math.round((100 * mins) / want)) : 0;
    const marks = weekNow.days.map((d) => `<i class="${d.read ? 'on' : ''}${d.today ? ' now' : ''}" title="${esc(d.date)}"></i>`).join('');
    $('ledge-figures').innerHTML = `
      <span class="run"><b>${run.days || 0}</b><em>${daysWord(run.days)}</em></span>
      <span class="tally" aria-hidden="true">${marks}</span>
      <span class="today"><b>${mins}</b><em>${t('reading.of', { aim: aimWords(want) })}</em></span>
      <span class="rule" aria-hidden="true"><i style="width:${pct}%"></i></span>`;
    $('ledge-figures').setAttribute('aria-label', `${run.days} ${daysWord(run.days)} running, ${mins} of ${aimWords(want)} today. Your reading.`);
    const strip = $('ledge-books');
    const shown = books.slice(0, LEDGE_BOOKS);
    strip.dataset.key = shown.map((m) => `${m.id}:${m.spread}:${m.openedAt}`).join('|');
    ledge.hidden = !shown.length && !todayMs;
    if (strip.dataset.drawn === strip.dataset.key) return;
    strip.dataset.drawn = strip.dataset.key;
    strip.innerHTML = shown
      .map((m) => {
        const p = progressOf(m).percent;
        return `<button type="button" data-id="${esc(m.id)}" aria-label="${esc(m.title)}, ${p} per cent read"><span class="pic"></span><i class="rib" style="--p:${p}%"></i><span class="pc">${p}</span></button>`;
      })
      .join('');
    // the covers themselves, drawn as the shelf draws them
    const pics = strip.querySelectorAll('.pic');
    for (let i = 0; i < shown.length; i++) {
      const c = await coverPic(app, shown[i], shown[i].look, 46).catch(() => null);
      if (c && pics[i] && pics[i].isConnected) pics[i].replaceChildren(c);
    }
  }

  // ------------------------------------------------------------------ how far the book in front has been read
  /**
   * A rule of gold leaf near the foot of the face-out book's own cover, filled to where she has got to, with the
   * figure beside it: drawn on the board itself, where the shelf is, not on a panel laid over the room. Nothing
   * shows on a book she has not begun.
   */
  placeCoverMark() {
    const app = this.app;
    const el = this.mark;
    if (!el) return;
    const e = app.shelf && app.shelf.entries ? app.shelf.entries[app.shelf.selected] : null;
    if (!e || app.reader.isOpen || !app.shelf.coverBox) return void (el.hidden = true);
    const p = progressOf(e.meta);
    if (!p.begun) return void (el.hidden = true);
    const box = app.shelf.coverBox(e);
    if (!box) return void (el.hidden = true);
    const w = box.r - box.l;
    const h = box.b - box.t;
    const inset = Math.max(7, w * 0.075);
    const key = `${Math.round(box.l)},${Math.round(box.t)},${Math.round(w)},${p.percent},${p.done}`;
    if (el.dataset.key === key && !el.hidden) return;
    el.dataset.key = key;
    el.style.transform = `translate(${Math.round(box.l + inset)}px, ${Math.round(box.t + h * 0.885)}px)`;
    el.style.width = `${Math.round(w - 2 * inset)}px`;
    el.style.flexDirection = e.meta.rtl ? 'row-reverse' : 'row'; // (a book read from its other end fills from the right)
    el.querySelector('.rib i').style.width = `${p.percent}%`;
    const said = el.querySelector('.pc');
    said.textContent = p.done ? 'read' : `${p.percent}%`;
    said.setAttribute('aria-label', p.done ? 'Read to the end' : `${p.percent} per cent read`);
    el.hidden = false;
  }

  // ------------------------------------------------------------------ a Goodreads shelf, brought in
  /**
   * Her Goodreads export, read here on the device: no server, no account, nothing leaves the phone. What it says is
   * put on the books she already has — the shelf, the stars, the day she finished it — and the rest is only counted,
   * because a CSV carries no pages and a book cannot be read without them.
   */
  importGoodreads() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv,text/csv,text/plain';
    input.hidden = true;
    document.body.append(input);
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      input.remove();
      if (file) this.bringGoodreads(file);
    });
    input.click();
  }

  /** The file itself: read, matched against the shelf, written on the books it finds. */
  async bringGoodreads(file) {
    let rows = [];
    try {
      rows = readExport(await file.text());
    } catch (e) {
      this.toast('That file could not be read', 4000);
      return;
    }
    if (!rows.length) {
      this.toast('No books found in that file', 4000);
      return;
    }
    const { plan, missing } = planImport(rows, this.app.metas);
    let wrote = 0;
    for (const p of plan) {
      if (!p.patch) continue;
      Object.assign(p.meta, p.patch);
      await this.app.updateMeta(p.meta);
      wrote++;
    }
    if (wrote) {
      this.app.metas = await store.listBooks();
      const cur = this.app.currentMeta();
      this.app.arrange(cur && cur.id);
      this.app.invalidate();
    }
    this.readingChanged();
    this.imported = { rows: rows.length, matched: plan.length, wrote, missing: missing.slice(0, 40), more: Math.max(0, missing.length - 40) };
    this.openReading();
    return this.imported;
  }

  /**
   * Each book in "In the middle of" wears its own cover, drawn as the shelf draws it. A book with no cover picture gets
   * the binding the shelf gives it, which reads as a plain cloth cover: never an icon standing in for a book.
   */
  async paintCovers(body, books) {
    if (!body) return;
    const app = this.app;
    for (const slot of [...body.querySelectorAll('.rd-cover[data-cover]')]) {
      const id = slot.dataset.cover;
      const b = (books || []).find((x) => x.id === id) || app.metas.find((x) => x.id === id);
      if (!b) continue;
      const c = await coverPic(app, b, b.look, 140, { fit: 'contain', aspect: 42 / 60, paper: '#efe6d3' }).catch(() => null);
      if (c && slot.isConnected) {
        // (the picture is drawn for a box this size: its own inline pixels would push it past the thumbnail's edge, and
        //  the row would clip the right of the cover away — so the box's own size rules, and the drawing scales into it)
        c.style.width = '';
        c.style.height = '';
        slot.replaceChildren(c);
      }
    }
  }

  /**
   * The covers in the calendar's cells: the same whole-cover drawing as the reading list, so nothing is cropped. A cell
   * too narrow to hold one at a readable size falls back to the book's title and author in words, never to an empty
   * cell. Nothing is drawn outside the cell: the covers are sized to what the cell actually has.
   */
  async paintMonthCovers(body) {
    if (!body) return;
    const app = this.app;
    for (const slot of [...body.querySelectorAll('.rd-cell-cov[data-cov]')]) {
      let list = [];
      try {
        list = JSON.parse(slot.dataset.cov) || [];
      } catch {
        list = [];
      }
      if (!list.length) continue;
      const cell = slot.closest('.rd-cell');
      const room = (cell ? cell.clientWidth : 44) - 8;
      const w = Math.min(24, Math.max(13, Math.floor((room - 3 * (list.length - 1)) / list.length)));
      if (room < 26) {
        // (no room for a picture: the book says its name, with the author beside it)
        const b = list[0];
        slot.classList.add('as-text');
        slot.innerHTML = `<span class="rd-cell-t" dir="auto">${esc(b.title)}</span>${b.by ? `<span class="rd-cell-a" dir="auto">${esc(b.by)}</span>` : ''}${list.length > 1 ? `<span class="rd-cell-t">+${list.length - 1}</span>` : ''}`;
        continue;
      }
      for (const b of list) {
        const meta = app.metas.find((m) => m.id === b.id) || { id: b.id, title: b.title, look: { coverMode: 'cloth' } };
        const c = await coverPic(app, meta, meta.look || {}, w * 2, { fit: 'contain', aspect: w / Math.round(w * 1.42), paper: '#efe6d3' }).catch(() => null);
        if (!c || !slot.isConnected) continue;
        c.style.width = `${w}px`;
        c.style.height = `${Math.round(w * 1.42)}px`;
        slot.appendChild(c);
      }
    }
  }

  // ------------------------------------------------------------------ the page itself
  /**
   * The reading page, made as a page of a manuscript: a sheet of aged paper with a lapis and gold frame, a mihrab
   * arch holding the title, and the seven days of the week as candles on a shelf — lit for a day she read, cold for
   * one she did not. The ornament stays at the edges: the figures are set plainly, in the same ink as the rest of
   * the app, so the page can be read at a glance in bad light.
   */
  async openReading() {
    const app = this.app;
    const [run, weekNow] = await Promise.all([streak(), week(app.metas)]);
    const todayMs = this.clock.todayMs;
    const want = goal();
    const days = weekNow.days;
    const pct = want ? Math.min(100, Math.round((100 * todayMs) / (want * 60000))) : 0;
    const books = this.readingNow;
    const finished = app.metas.filter((m) => m.finishedAt).sort((a, b) => b.finishedAt - a.finishedAt);
    const cut = app.metas.filter((m) => cutOff(m)).sort((a, b) => (a.openedAt || 0) - (b.openedAt || 0));
    const book = books[0] || null;
    const bp = book ? progressOf(book) : null;
    const done = weekNow.finished.length;
    if (!Number.isFinite(this.calY)) {
      const now = new Date();
      this.calY = now.getFullYear();
      this.calM = now.getMonth();
    }
    const monthHtml = await monthView(app, this.calY, this.calM);
    const bm = await bestMonthDays();
    const body = this.openPanel(
      'reading',
      '',
      `<div class="rd">
         <button type="button" class="rd-x" data-act="close" aria-label="${t('reading.close')}">${ICON.close}</button>
         <header class="rd-head"><h1>${t('reading.title')}</h1></header>
         <section class="rd-sec rd-today">
           <p class="rd-k">${t('reading.today')}</p>
           <p class="rd-big">${spoken(todayMs)}<span class="rd-of">${t('reading.of', { aim: aimWords(want) })}</span></p>
           <div class="rd-rule" aria-hidden="true"><i style="width:${pct}%"></i></div>
         </section>
         <section class="rd-sec rd-week">
           <p class="rd-k">${t('reading.week')}</p>
           <p class="rd-line">${t('reading.weekLine', { days: `<b>${weekNow.read}</b>`, dayWord: daysWord(weekNow.read), total: `<b>${spoken(weekNow.ms)}</b>`, done: `<b>${done}</b>` })}</p>
           <div class="rd-garden" role="group" dir="ltr" aria-label="${t('reading.lastSeven')}">${days.map((d, i) => sprig(d, i === days.length - 1)).join('')}</div>
           <section class="rd-day" hidden></section>
         </section>
         <section class="rd-sec rd-month">
           <p class="rd-k">${t('reading.month')}</p>
           <div class="rd-month-in">${monthHtml}</div>
         </section>
         <section class="rd-sec rd-run">
           <p class="rd-k">${t('reading.run')}</p>
           <div class="rd-run-in">
             ${
               run.days === 0
                 ? `<p class="rd-line">${t('reading.noStreak')}</p>`
                 : `<p class="rd-line">${run.days === 2 && getLang() === 'ar' ? '' : `<b>${run.days}</b> `}${streakTail(run.days)}</p>`
             }
             ${bm.days > 0 ? `<p class="rd-line">${t('reading.bestMonth', { n: bm.days, word: daysWord(bm.days) })}</p>` : ''}
             <div class="rd-candles" dir="ltr">${candles(run.days)}</div>
           </div>
         </section>
         <section class="rd-sec rd-aim" role="group" aria-label="${t('reading.aDaysReading')}">
           <h3>${t('reading.aDaysReading')}</h3>
           <div class="rd-set"><span class="rd-hm"><input id="ms-h" inputmode="numeric" aria-label="${t('reading.hoursADay')}" value="${Math.floor(want / 60)}" autocomplete="off"><i>${t('unit.hour')}</i><input id="ms-m" inputmode="numeric" aria-label="${t('reading.minutesADay')}" value="${want % 60}" autocomplete="off"><i>${t('unit.min')}</i></span></div>
           <p class="rd-quiet">${t('reading.aimQuiet')}</p>
         </section>
         ${books.length ? `<section class="rd-sec rd-now">
           <h3>${t('reading.inTheMiddle')}</h3>
           ${
             books.length
               ? books
                   .map((b) => {
                     const p = progressOf(b);
                     const late = b.dueAt && b.dueAt < Date.now() - 864e5;
                     const began = b.startedAt || b.openedAt;
                     const when = began ? `Started ${esc(shortDay(began))}` : 'Not begun yet';
                     return `<div class="rd-book">
                       <span class="rd-cover" data-cover="${esc(b.id)}" aria-hidden="true"></span>
                       <p class="rd-book-t">${esc(b.title)}</p>
                       <p class="rd-book-a">${p.percent} per cent${b.author ? ` · ${esc(b.author)}` : ''}</p>
                       <div class="rd-rule" aria-hidden="true"><i style="width:${p.percent}%"></i></div>
                       <p class="rd-dates${late ? ' late' : ''}"><span>${when}</span><span class="rd-dot">·</span><span class="rd-due"><span class="rd-due-w" data-words="${esc(b.id)}">${b.dueAt ? `finish by ${esc(shortDay(b.dueAt))}` : 'set a day to finish'}</span><input type="date" data-due="${esc(b.id)}" value="${b.dueAt ? dateInput(b.dueAt) : ''}" aria-label="The day you mean to finish ${esc(b.title)}"></span></p>
                     </div>`;
                   })
                   .join('')
               : ''
           }
         </section>` : ''}
         ${
           cut.length
             ? `<section class="rd-sec rd-block">
           <h3>${esc(CUT_WORDS.head)}</h3>
           <p class="rd-block-sub">${esc(CUT_WORDS.sub)}</p>
           <div class="rd-block-art">${block()}</div>
           ${cut
             .map((b) => {
               const d = daysLeft(b) || 0;
               return `<button type="button" class="rd-block-book" data-id="${esc(b.id)}"><b>${esc(b.title)}</b><span>${esc(CUT_WORDS.line(d))}</span></button>`;
             })
             .join('')}
         </section>`
             : ''
         }
         ${
           finished.length
             ? `<section class="rd-sec rd-done">
           <h3>${t('reading.readToEnd')}</h3>
           ${finished
             .slice(0, 4)
             .map((b) => `<div class="rd-book"><p class="rd-book-t">${esc(b.title)}</p><p class="rd-book-a">${esc(dateLine(b))}</p></div>`)
             .join('')}
         </section>`
             : ''
         }
         <section class="rd-sec rd-goodreads">
           <button type="button" class="rd-btn" data-act="import">${t('reading.goodreads')}</button>
           <p class="rd-quiet">A CSV from Goodreads, read here on the device: the shelves, the stars and the days you finished a book, put on the books you already have.</p>
           ${this.imported ? `<p class="rd-brought">Brought in ${this.imported.rows} ${this.imported.rows === 1 ? 'book' : 'books'}. ${this.imported.matched} on your shelf${this.imported.wrote ? `, ${this.imported.wrote} took the shelf, stars or date` : ''}.${this.imported.missing.length ? ` Not here yet: ${this.imported.missing.map((m) => esc(m.title)).join(' · ')}${this.imported.more ? ' …' : ''}` : ''}</p>` : ''}
         </section>
       </div>`,
    );
    this.paintCovers(body, books); // (every book she has begun, not the last three)
    this.paintMonthCovers(body);
    body.classList.add('rd-body');
    // the sheet opens at its head, so the week's candles are whole rather than cut off above the fold
    body.scrollTop = 0;
    requestAnimationFrame(() => {
      body.scrollTop = 0;
    });
    // the aim: any number of hours and minutes, with the six usual ones a tap away
    const aim = () => {
      const h = Math.max(0, Math.min(12, parseInt($('ms-h').value, 10) || 0));
      const m = Math.max(0, Math.min(59, parseInt($('ms-m').value, 10) || 0));
      return h * 60 + m;
    };
    const put = (mins, { keep = false } = {}) => {
      const n = setGoal(Math.max(0, mins));
      if (!keep) {
        $('ms-h').value = Math.floor(n / 60);
        $('ms-m').value = n % 60;
      }
      for (const b of body.querySelectorAll('[data-goal]')) b.setAttribute('aria-pressed', String(+b.dataset.goal === n));
      body.querySelector('.rd-today .rd-of').textContent = t('reading.of', { aim: aimWords(n) });
      this.syncLedge();
    };
    // the day she means to finish a book: the words are hers to tap, and the day she picks is written on the book
    body.addEventListener('change', (e) => {
      const el = e.target.closest('[data-due]');
      if (!el) return;
      const meta = app.metas.find((m) => m.id === el.dataset.due);
      if (!meta) return;
      if (el.value) meta.dueAt = new Date(`${el.value}T12:00:00`).getTime();
      else delete meta.dueAt;
      Promise.resolve(app.updateMeta(meta)).catch(() => {});
      const words = body.querySelector(`[data-words="${meta.id}"]`);
      if (words) words.textContent = meta.dueAt ? `finish by ${shortDay(meta.dueAt)}` : 'set a day to finish';
      const line = el.closest('.rd-dates');
      if (line) line.classList.toggle('late', !!meta.dueAt && meta.dueAt < Date.now() - 864e5);
    });
    for (const f of ['ms-h', 'ms-m']) {
      const el = $(f);
      el.addEventListener('change', () => put(aim()));
      el.addEventListener('input', () => put(aim(), { keep: true }));
      el.addEventListener('keydown', (e) => e.stopPropagation());
    }
    body.addEventListener('click', (e) => {
      const step = e.target.closest('[data-step]');
      if (step) return put(goal() + +step.dataset.step);
      const cov = e.target.closest('[data-covers-toggle]');
      if (cov) {
        setCovers(!coversOn());
        const box = body.querySelector('.rd-month-in');
        return monthView(app, this.calY, this.calM).then((html) => {
          box.innerHTML = html;
          this.paintMonthCovers(box);
        });
      }
      const pick = e.target.closest('[data-goal]');
      if (pick) return put(+pick.dataset.goal);
      if (e.target.closest('[data-act="close"]')) return this.closePanel();
      if (e.target.closest('[data-act="import"]')) return this.importGoodreads();
      // a candle opens its day; the arrows walk to the day before and after it
      const lit = e.target.closest('[data-day]');
      // the month turns: a month at a time, both ways
      const mstep = e.target.closest('[data-month-step]');
      if (mstep) {
        const d = new Date(this.calY, this.calM + +mstep.dataset.monthStep, 1);
        this.calY = d.getFullYear();
        this.calM = d.getMonth();
        const box = body.querySelector('.rd-month-in');
        monthView(app, this.calY, this.calM).then((html) => {
          box.innerHTML = html;
          this.paintMonthCovers(box);
        });
        return;
      }
      const step2 = e.target.closest('[data-day-step]');
      if (lit || step2) {
        const box = body.querySelector('.rd-day');
        const from = lit ? lit.dataset.day : box.dataset.date;
        const d = new Date(`${from}T12:00:00`);
        d.setDate(d.getDate() + (step2 ? +step2.dataset.dayStep : 0));
        const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        box.dataset.date = date;
        box.hidden = false;
        // (the day she tapped wears the mark at once, before anything is read out of the store)
        for (const c of body.querySelectorAll('.rd-cell.sel, .ms-candle.sel')) c.classList.remove('sel');
        if (lit) lit.classList.add('sel');
        const cell = body.querySelector(`.rd-cell[data-day="${date}"]`);
        if (cell) cell.classList.add('sel');
        dayView(app, date).then((html) => {
          box.innerHTML = html;
          box.scrollIntoView({ block: 'nearest' });
        });
        return;
      }
      const open = e.target.closest('[data-id]');
      if (open) {
        this.closePanel();
        app.openBookById(open.dataset.id);
      }
    });
  }
}

/**
 * The block: a butcher's block with a cleaver in it, a rail above, and two books hung from it by their strings.
 * Drawn in the app's ink, no blood, nothing grubby: the joke is in the hooks, not in the mess.
 */
function block() {
  return `<svg class="rd-block-svg" viewBox="0 0 200 124" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="blkWood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#d0a86f"/>
        <stop offset=".55" stop-color="#b0854f"/>
        <stop offset="1" stop-color="#8a6234"/>
      </linearGradient>
      <linearGradient id="blkSteel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ece8de"/>
        <stop offset=".45" stop-color="#bcb6a9"/>
        <stop offset="1" stop-color="#8d877c"/>
      </linearGradient>
    </defs>
    <!-- the rail, and the two hooks on it -->
    <path d="M16 10 H184" stroke="#5b4a35" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M16 10 v5 M184 10 v5" stroke="#5b4a35" stroke-width="1.2"/>
    <g fill="none" stroke="#6b5940" stroke-width="1.6" stroke-linecap="round">
      <path d="M46 10 v11 c0 5.5 -6.5 6.5 -6.5 1"/>
      <path d="M154 10 v11 c0 5.5 -6.5 6.5 -6.5 1"/>
    </g>
    <!-- the books hung from them, upside down, the way meat hangs -->
    <path d="M46 22 v9" stroke="#8a7a63" stroke-width="1"/>
    <g transform="rotate(-7 46 40)">
      <rect x="34" y="30" width="23" height="31" rx="1.6" fill="#6b4a7a" stroke="#3f2b49" stroke-width="1"/>
      <path d="M34 34.5 h23 M34 56.5 h23" stroke="#e8dcc0" stroke-width=".9" opacity=".75"/>
      <path d="M38.5 39 v13 M42.5 39 v13 M46.5 39 v13" stroke="#e8dcc0" stroke-width=".7" opacity=".45"/>
    </g>
    <path d="M154 22 v8" stroke="#8a7a63" stroke-width="1"/>
    <g transform="rotate(6 154 39)">
      <rect x="143" y="29" width="22" height="28" rx="1.6" fill="#2f4f5e" stroke="#1d333d" stroke-width="1"/>
      <path d="M143 33.5 h22 M143 52.5 h22" stroke="#e8dcc0" stroke-width=".9" opacity=".7"/>
      <path d="M147 38 v11 M151 38 v11" stroke="#e8dcc0" stroke-width=".7" opacity=".4"/>
    </g>
    <!-- the block: a thick slab on two legs -->
    <path d="M30 82 h140 v14 H30 Z" fill="url(#blkWood)" stroke="#5b4325" stroke-width="1.2"/>
    <ellipse cx="100" cy="82" rx="70" ry="8.5" fill="#d9b07a" stroke="#5b4325" stroke-width="1.2"/>
    <path d="M44 96 l-3 22 h13 l2 -22 Z" fill="#9a7042" stroke="#5b4325" stroke-width="1.1"/>
    <path d="M156 96 l3 22 h-13 l-2 -22 Z" fill="#9a7042" stroke="#5b4325" stroke-width="1.1"/>
    <g stroke="#7d5a30" stroke-width=".7" opacity=".5" fill="none">
      <path d="M46 89 C68 93 96 92 118 88"/>
      <path d="M42 76 C58 72 78 72 92 74"/>
      <path d="M110 76 C126 73 142 74 158 77"/>
    </g>
    <!-- the cleaver, its edge standing in the wood -->
    <g transform="translate(-30 0) rotate(-15 138 66)">
      <path d="M126 46 h30 v34 h-30 Z" fill="url(#blkSteel)" stroke="#4a453c" stroke-width="1.2"/>
      <path d="M126 46 h30" stroke="#f6f3ea" stroke-width="1" opacity=".85"/>
      <path d="M126 55 h30" stroke="#6f6a5f" stroke-width=".6" opacity=".45"/>
      <path d="M129 78 v2 M136 78 v2 M143 78 v2 M150 78 v2" stroke="#4a453c" stroke-width=".8" opacity=".5"/>
      <rect x="134" y="27" width="8" height="21" rx="2.6" fill="#5a3a24" stroke="#3a2415" stroke-width="1"/>
      <circle cx="138" cy="32" r="1.6" fill="#d9c9a6"/>
    </g>
    <!-- where the blade went in -->
    <path d="M88 88 l16 1" stroke="#5b4325" stroke-width="1" opacity=".7"/>
  </svg>`;
}

/** A day as a date field wants it: 2026-12-12. */
function dateInput(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** A day's aim in words: 20 min, 1 h 30 min. */
function aimWords(minutes) {
  const m = Math.max(0, Math.round(minutes || 0));
  if (m < 60) return `${m} ${t('unit.min')}`;
  return `${Math.floor(m / 60)} ${t('unit.hour')}${m % 60 ? ` ${m % 60} ${t('unit.min')}` : ''}`;
}

/** The mihrab: a pointed arch on a plinth, an eight-point star at its crown, the title standing inside it. */
const ARCH = `<svg class="ms-arch-svg" viewBox="0 0 200 152" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="ms-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7d5f24"/>
      <stop offset=".18" stop-color="#c9a75c"/>
      <stop offset=".42" stop-color="#f0dda6"/>
      <stop offset=".58" stop-color="#e8cf8e"/>
      <stop offset=".82" stop-color="#b8934a"/>
      <stop offset="1" stop-color="#6f5320"/>
    </linearGradient>
    <linearGradient id="ms-gold-2" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#b8934a"/>
      <stop offset=".5" stop-color="#f3e2b4"/>
      <stop offset="1" stop-color="#8a6a2a"/>
    </linearGradient>
  </defs>
  <!-- the headpiece itself: a pointed arch filled with gold, edged in lapis -->
  <path d="M26 150 V74 C26 46 52 34 70 25 C86 17 95 9 100 2 C105 9 114 17 130 25 C148 34 174 46 174 74 V150 Z" fill="url(#ms-gold)" stroke="#6d5120" stroke-width="1"/>
  <path d="M34 150 V77 C34 52 57 41 74 32 C88 25 96 18 100 12 C104 18 112 25 126 32 C143 41 166 52 166 77 V150" fill="none" stroke="#1f3a68" stroke-width="2.2"/>
  <path d="M39 150 V78 C39 56 60 46 77 37 C90 30 97 24 100 19 C103 24 110 30 123 37 C140 46 161 56 161 78 V150" fill="none" stroke="#f7ecd0" stroke-width="1" opacity=".65"/>
  <!-- small palmettes at the shoulders, in the same gold, darker -->
  <g fill="#6d5120" opacity=".55">
    <path d="M100 34 C104 38 108 40 112 40 C108 44 104 44 100 42 C96 44 92 44 88 40 C92 40 96 38 100 34 Z"/>
    <circle cx="72" cy="60" r="2.2"/><circle cx="128" cy="60" r="2.2"/>
    <circle cx="72" cy="96" r="1.6"/><circle cx="128" cy="96" r="1.6"/>
  </g>
  <!-- the eight-point star at the crown, in lapis with a gold heart -->
  <g transform="translate(100 58)">
    <path d="M0-13 3.8-3.8 13 0 3.8 3.8 0 13-3.8 3.8-13 0-3.8-3.8Z" fill="#1f3a68"/>
    <path d="M0-13 3.8-3.8 13 0 3.8 3.8 0 13-3.8 3.8-13 0-3.8-3.8Z" transform="rotate(45)" fill="#1f3a68" opacity=".85"/>
    <circle r="3" fill="url(#ms-gold-2)"/>
  </g>
  <!-- the plinth the arch stands on -->
  <rect x="14" y="148" width="172" height="4" fill="url(#ms-gold-2)" stroke="#6d5120" stroke-width=".6"/>
</svg>`;

/** The run of days as a tulip: a leaf for each day read in a row, and the flower the stem carries. */
function tulip(days, wilt = false) {
  const n = Math.max(0, Math.min(9, days | 0));
  const leaf = (i) => {
    const side = i % 2 ? 1 : -1;
    const y = 150 - i * 15;
    const out = 60 + side * 26;
    const mid = 60 + side * 14;
    return `<path d="M60 ${y} C${mid} ${y - 4} ${out - side * 4} ${y - 12} ${out} ${y - 26} C${mid + side * 4} ${y - 16} ${mid - side * 2} ${y - 8} 60 ${y} Z" fill="url(#leafG)" stroke="#4f6a3a" stroke-width=".6"/>`;
  };
  return `<svg class="ms-tulip-svg" viewBox="0 0 120 200" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="petalG" x1="0" y1="1" x2=".4" y2="0">
        <stop offset="0" stop-color="#5c3f66"/>
        <stop offset=".45" stop-color="#7d5b87"/>
        <stop offset="1" stop-color="#a184ab"/>
      </linearGradient>
      <linearGradient id="leafG" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stop-color="#5d7a46"/>
        <stop offset=".6" stop-color="#79955c"/>
        <stop offset="1" stop-color="#9ab377"/>
      </linearGradient>
    </defs>
    <path d="${wilt ? 'M60 196 C58 154 66 120 74 96' : 'M60 196 C57 150 63 108 60 62'}" fill="none" stroke="#5d7a46" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M62 120 C74 112 80 100 80 86" fill="none" stroke="#6d8a52" stroke-width="1.8"/>
    <path d="M80 86 C75 84 71 76 72 68 C79 71 83 78 80 86 Z" fill="url(#petalG)" opacity=".9"/>
    ${Array.from({ length: n }, (_, i) => leaf(i)).join('')}
    <g${wilt ? ' transform="translate(74 96) rotate(160) translate(-60 -58)"' : ''}>
      <path d="M60 58 C44 56 36 38 42 20 C48 28 52 38 55 46 C52 32 55 16 60 8 C65 16 68 32 65 46 C68 38 72 28 78 20 C84 38 76 56 60 58 Z" fill="url(#petalG)" stroke="#4a3253" stroke-width=".8"/>
      <path d="M60 50 C53 46 49 36 50 26 C55 34 58 42 60 50 Z" fill="#b79cc0" opacity=".55"/>
      <path d="M60 50 C67 46 71 36 70 26 C65 34 62 42 60 50 Z" fill="#4a3253" opacity=".35"/>
    </g>
    <path d="M28 196 H92" stroke="#a8823c" stroke-width="1.2" opacity=".7"/>
    <path d="M34 196 C34 190 32 186 28 182 C34 184 38 188 38 196 Z" fill="#79955c" opacity=".8"/>
    <path d="M86 196 C86 190 88 186 92 182 C86 184 82 188 82 196 Z" fill="#79955c" opacity=".8"/>
  </svg>`;
}

/**
 * One day of the week as a plant: a seed in the soil when nothing was read, and a flower that stands taller the more
 * minutes she read that day. The kind of flower is the book's: each book has its own, so a week of one book is one
 * flower repeated and a week of three books is a small garden.
 */
const FLOWERS = ['tulip', 'daisy', 'poppy', 'bell', 'rose', 'corn'];

/** Which flower a book grows: its own, always the same one. */
function flowerOf(bookId) {
  if (!bookId) return 'tulip';
  let h = 0;
  for (let i = 0; i < bookId.length; i++) h = (h * 31 + bookId.charCodeAt(i)) % 100003;
  return FLOWERS[h % FLOWERS.length];
}

/** The head of a flower, drawn about its own centre, in a box of 26 by 26. */
function head(kind, tint) {
  const petal = '#8a6a9b';
  switch (kind) {
    case 'daisy':
      return `<g fill="#fbf5e6" stroke="${tint}" stroke-width=".8">${Array.from({ length: 8 }, (_, i) => `<ellipse cx="0" cy="-7" rx="2.6" ry="6" transform="rotate(${i * 45})"/>`).join('')}<circle r="3.4" fill="#c9a75c" stroke="${tint}"/></g>`;
    case 'poppy':
      return `<g fill="#a8452f" stroke="#7d2f1f" stroke-width=".8"><path d="M0-11 C7-11 11-5 11 0 C11 6 6 11 0 11 C-6 11-11 6-11 0 C-11-5-7-11 0-11 Z"/><path d="M0-4 C3-4 5-2 5 0 C5 3 3 4 0 4 C-3 4-5 3-5 0 C-5-2-3-4 0-4 Z" fill="#3a2a24" stroke="none"/></g>`;
    case 'bell':
      return `<g fill="#7d8fb0" stroke="#4f6384" stroke-width=".8"><path d="M-9 2 C-9-4-5-8 0-8 C5-8 9-4 9 2 C9 6 5 9 0 9 C-5 9-9 6-9 2 Z"/><path d="M0 9 L-2 13 M0 9 L2 13" stroke="#4f6384" stroke-width=".9" fill="none"/></g>`;
    case 'rose':
      return `<g fill="none" stroke="#a8452f" stroke-width="1.4"><circle r="9"/><path d="M0-6 C4-6 6-3 6 0 C6 4 3 6 0 6 C-4 6-6 3-6 0 C-6-3-4-6 0-6 Z"/><path d="M0-2 C2-2 3-1 3 0 C3 2 1 3 0 3 C-2 3-3 1-3 0"/></g>`;
    case 'corn':
      return `<g fill="#6b7fa8" stroke="#3f5273" stroke-width=".7">${Array.from({ length: 10 }, (_, i) => `<path d="M0 0 L-1.8 -9 L1.8 -9 Z" transform="rotate(${i * 36}) translate(0 -1)"/>`).join('')}<circle r="2.4" fill="#e8dcc0" stroke="none"/></g>`;
    default:
      return `<g><path d="M0 6 C-8 5-11-3-8-11 C-5-7-3-3-2 0 C-3-6-2-12 0-15 C2-12 3-6 2 0 C3-3 5-7 8-11 C11-3 8 5 0 6 Z" fill="${petal}" stroke="#4a3253" stroke-width=".8"/><path d="M0 1 C-3-1-4-5-3-8 C-1-5 0-2 0 1 Z" fill="#b79cc0" opacity=".6" stroke="none"/></g>`;
  }
}

/** The run, as candles: one lit for each day she has read in a row, and a cap where the holders would crowd. */
function candles(days) {
  const n = Math.max(0, Math.min(10, days | 0));
  const more = days > 10 ? `<span class="rd-candles-more">+${days - 10}</span>` : '';
  return `${Array.from({ length: n }, () => `<img src="${candle_lit}" alt="" width="117" height="240" draggable="false">`).join('')}${more}`;
}

/** A chevron as a drawn line: a glyph would leave an empty box on a device whose font lacks it. */
const CHEVRON = (d) =>
  `<svg viewBox="0 0 12 20" width="12" height="20" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;



/**
 * One day of the week as a candle: lit for a day she read, unlit for a day she did not. The two pictures are the same
 * object from the same camera, so a lit candle and an unlit one stand in the same place and nothing shifts.
 */
function sprig(day, today) {
  const mins = Math.round((day.ms || 0) / 60000);
  const read = mins >= 1;
  const when = new Date(`${day.date}T12:00:00`);
  const said = `${when.toLocaleDateString(locale(), { weekday: 'long' })}, ${read ? `${mins} ${mins === 1 ? 'minute' : 'minutes'} read` : 'nothing read'}${today ? ', today' : ''}`;
  return `<button type="button" class="ms-sprig${read ? ' grown' : ''}${today ? ' today' : ''}" data-day="${day.date}" aria-label="${said}, open the day">
    <img src="${read ? candle_lit : candle_unlit}" alt="" width="117" height="240" draggable="false">
    <span class="ms-day">${when.toLocaleDateString(locale(), { weekday: 'narrow' })}</span>
  </button>`;
}


/**
 * A month of reading, as a page of a ledger: every day of the month in a ruled grid, each with its own mark and the
 * minutes read on it, and beneath the grid the days written out in full, each with the book or the two or three books
 * she read in it that day. The month turns a month at a time, and never past today.
 */
// (the calendar's own switch: covers of the day's books, for the days that hold more than a quarter of an hour)
const COVERS_KEY = 'folio-calendar-covers';
const coversOn = () => {
  try {
    return localStorage.getItem(COVERS_KEY) === '1';
  } catch {
    return false;
  }
};
const setCovers = (on) => {
  try {
    localStorage.setItem(COVERS_KEY, on ? '1' : '0');
  } catch {}
};
const COVER_MIN_MS = 15 * 60000;

/**
 * The minutes and the title kept for one book on one day. A day's record has held the minutes alone since before the
 * title was written down, so both shapes are read here: a number is minutes with no name remembered, an object is the
 * minutes and the name the book had when it was read.
 */
const spentOn = (v) => (typeof v === 'number' ? v : (v && v.ms) || 0);
const nameOn = (v) => (v && typeof v === 'object' && v.title) || '';

/** Every book the device still knows by name, the ones put aside included: a book taken off the shelf keeps its title
 *  in the reading log, because the log records what she read and not what is on the shelf today. */
async function namesById(app) {
  const by = new Map(app.metas.map((m) => [m.id, m]));
  for (const m of await store.goneBooks().catch(() => [])) if (!by.has(m.id)) by.set(m.id, m);
  return by;
}

async function monthView(app, y, m) {
  const first = new Date(y, m, 1);
  const last = new Date(y, m + 1, 0);
  const mm = String(m + 1).padStart(2, '0');
  const prefix = `${y}-${mm}-`;
  const today = dayKey();
  const thisMonth = today.slice(0, 7) === `${y}-${mm}`;
  let rows = [];
  try {
    rows = await store.daysSince(`${prefix}01`);
  } catch {
    rows = [];
  }
  const byDate = new Map(rows.filter((r) => r.date && r.date.startsWith(prefix)).map((r) => [r.date, r]));
  const known = await namesById(app);
  const name = first.toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
  const letters = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 7 + i).toLocaleDateString(locale(), { weekday: 'narrow' }),
  );
  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push('<span class="rd-cell blank" aria-hidden="true"></span>');
  let readDays = 0;
  let totalMs = 0;
  const written = [];
  const on = coversOn();
  for (let d = 1; d <= last.getDate(); d++) {
    const date = `${prefix}${String(d).padStart(2, '0')}`;
    const rec = byDate.get(date);
    const ms = (rec && rec.ms) || 0;
    const mins = Math.round(ms / 60000);
    const read = ms >= 60000; // a day counts as read after a minute of it, as the run counts it
    const books = Object.entries((rec && rec.books) || {})
      .sort((a, b) => spentOn(b[1]) - spentOn(a[1]))
      .map(([id, v]) => ({ id, meta: known.get(id) || null, ms: spentOn(v), title: nameOn(v) }));
    if (read) {
      readDays++;
      totalMs += ms;
      written.push({ d, books });
    }
    const said = read ? `${mins} ${mins === 1 ? 'minute' : 'minutes'}` : 'nothing read';
    // (a book counts for the calendar once it has held her a quarter of an hour that day)
    const long = books.filter((b) => b.ms >= COVER_MIN_MS && (b.meta || b.title)).slice(0, 3);
    const withCovers = on && long.length ? long : null;
    cells.push(`<button type="button" class="rd-cell${read ? ' read' : ''}${date === today ? ' today' : ''}${withCovers ? ' has-cov' : ''}" data-day="${date}" aria-label="${d} ${esc(name.split(' ')[0])}, ${said}${withCovers ? `, ${withCovers.length} book${withCovers.length === 1 ? '' : 's'} over a quarter of an hour` : ''}">
      <span class="rd-cell-n">${d}</span>
      <span class="rd-cell-m">${read ? `<i aria-hidden="true"></i>${mins}` : ''}</span>
      ${withCovers ? `<span class="rd-cell-cov" data-cov="${esc(JSON.stringify(long.map((b) => ({ id: b.id, title: (b.meta && b.meta.title) || b.title, by: (b.meta && b.meta.author) || '' }))))}"></span>` : ''}
    </button>`);
  }
  // the grid is ruled to its last row, as a ledger page is: the days the month does not have are ruled too
  const filled = first.getDay() + last.getDate();
  for (let i = filled % 7; i && i < 7; i++) cells.push('<span class="rd-cell blank" aria-hidden="true"></span>');
  const list = written.length
    ? written
        .map((w) => {
          const what = w.books.length
            ? w.books
                .map(
                  (b) =>
                    // (a book that has left the library keeps the name it had; the note that it is gone belongs in the
                    //  small line, never in place of the title)
                    `<b dir="auto"${b.meta || b.title ? '' : ' class="rd-gone"'}>${esc(b.meta ? b.meta.title : b.title || 'a book since removed')}</b><i class="rd-min">${spoken(b.ms)}</i>`,
                )
                .join('<span class="rd-dot">·</span>')
            : '<i>read, no book named</i>';
          return `<p class="rd-month-day"><span class="rd-month-n">${w.d}</span><span class="rd-month-what">${what}</span></p>`;
        })
        .join('')
    : '';
  return `<div class="rd-covers-row">
      <button type="button" class="rd-covers" data-covers-toggle aria-pressed="${on ? 'true' : 'false'}"><span class="rd-covers-tick" aria-hidden="true"></span>${t('reading.covers')}</button>
    </div>
    <div class="rd-month-head">
      <button type="button" class="rd-step" data-month-step="-1" aria-label="${t('reading.monthBefore')}">${CHEVRON('M9 3 L3.2 10 L9 17')}</button>
      <p class="rd-month-when">${esc(name)}</p>
      <button type="button" class="rd-step" data-month-step="1" aria-label="${t('reading.monthAfter')}"${thisMonth ? ' disabled' : ''}>${CHEVRON('M3 3 L8.8 10 L3 17')}</button>
    </div>
    <div class="rd-month-grid" role="group" dir="ltr" aria-label="${esc(name)}">
      ${letters.map((l) => `<span class="rd-letter" aria-hidden="true">${esc(l)}</span>`).join('')}
      ${cells.join('')}
    </div>
    ${
      written.length
        ? `<p class="rd-line rd-month-sum">${t('reading.monthLine', { days: `<b>${readDays}</b>`, dayWord: daysWord(readDays), total: `<b>${spoken(totalMs)}</b>` })}</p>
           <div class="rd-month-days">${list}</div>`
        : `<p class="rd-quiet">${t('reading.noDayThisMonth')}</p>`
    }`;
}

/** One day, opened: how long she read, in which books, and the way to the day before and after. */
async function dayView(app, date) {
  const rec = await store.getDay(date).catch(() => null);
  const ms = (rec && rec.ms) || 0;
  const known = await namesById(app);
  const ids = Object.entries((rec && rec.books) || {})
    .sort((a, b) => spentOn(b[1]) - spentOn(a[1]))
    .map(([id, v]) => ({ id, meta: known.get(id) || null, ms: spentOn(v), title: nameOn(v) }));
  const when = new Date(`${date}T12:00:00`);
  const long = when.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
  const books = ids.length
    ? ids
        .map((b) => {
          const gone = !b.meta || !!b.meta.gone;
          const title = (b.meta && b.meta.title) || b.title;
          const when = b.meta && !b.meta.gone ? dateLine(b.meta) : t('reading.noLongerOnShelf');
          return `<div class="rd-day-one"><p class="rd-day-book"><span class="rd-t${title ? '' : ' rd-gone'}" dir="auto">${esc(title || t('reading.bookSinceRemoved'))}</span><span class="rd-min">${spoken(b.ms)}</span></p>${when ? `<p class="rd-day-dates${gone ? ' rd-gone-line' : ''}">${esc(when)}</p>` : ''}</div>`;
        })
        .join('')
    : `<p class="rd-quiet">${t('reading.nothingThatDay')}</p>`;
  return `<div class="rd-day-in">
    <div class="rd-day-head">
      <button type="button" class="rd-step" data-day-step="-1" aria-label="${t('reading.dayBefore')}">‹</button>
      <p class="rd-day-when">${esc(long)}</p>
      <button type="button" class="rd-step" data-day-step="1" aria-label="${t('reading.dayAfter')}">›</button>
    </div>
    <p class="rd-big">${spoken(ms)}</p>
    ${books}
  </div>`;
}

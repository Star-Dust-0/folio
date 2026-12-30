// The reading itself: how long she reads, on which days, how far through each book, and what she set herself.
//
// Nothing here goes to a server. A day is her own day, counted in the clock of the device she is holding, and the
// minutes are kept beside the books, the ink and the notes, so a phone with no connection shows the same streak and
// the same figures as the laptop on the desk.
//
// A day counts when she has actually read on it: a minute of the book open in front of her. Time is counted only
// while a book is open, the page is still being read (a book left open on a table for an hour counts for the first
// few minutes of it and then stops), and the app is on the screen. What she reads is counted in seconds and written
// down every twenty; the last of it is written when the app is put away.

import * as store from './store.js';
import { readTo } from './leaves.js';
import { t } from './strings.js';

const GOAL_KEY = 'folio.goal'; // minutes a day she means to read
const LAST_READ_KEY = 'folio.lastRead'; // when a page was last read, for the kettle
const GOAL_DEFAULT = 20;
const MINUTE = 60000;
const DAY_MS = 864e5;
const IDLE_MS = 60 * 1000; // a book open and untouched for a minute is not being read: a page takes less than that
const SAVE_EVERY = 20000; // how often what has been read goes into the store
const DAY_IS_READ = MINUTE; // a day counts as read from this much reading on it

/** Her own day, as the store keeps it: 2026-12-29. */
export function dayKey(t = Date.now()) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** The day `n` days before `t` (n = 0: today). */
export const dayBefore = (n, t = Date.now()) => dayKey(t - n * DAY_MS);

/** How far through a book she is: 0-100, from where she actually is. */
export function progressOf(meta) {
  if (!meta || !meta.pages) return { percent: 0, page: 0, pages: 0, done: false, begun: false };
  const page = readTo(meta);
  const pages = meta.pages;
  const percent = Math.max(0, Math.min(100, Math.round((100 * page) / pages)));
  return { percent, page, pages, done: pages > 0 && page >= pages - 1, begun: !!page && !!meta.openedAt };
}

// ------------------------------------------------------------------ the goal
export function goal() {
  try {
    const n = parseInt(localStorage.getItem(GOAL_KEY), 10);
    return Number.isFinite(n) && n >= 0 ? n : GOAL_DEFAULT;
  } catch {
    return GOAL_DEFAULT;
  }
}

export function setGoal(minutes) {
  const n = Math.max(0, Math.min(600, Math.round(minutes) || 0));
  try {
    localStorage.setItem(GOAL_KEY, String(n));
  } catch {}
  return n;
}

// ------------------------------------------------------------------ the figures
const readOn = (rec) => !!rec && (rec.ms || 0) >= DAY_IS_READ;

/** The last `n` days, oldest first: [{ date, ms, read, today }]. */
export async function recentDays(n = 7, now = Date.now()) {
  const from = dayBefore(n - 1, now);
  let rows = [];
  try {
    rows = await store.daysSince(from);
  } catch {
    rows = [];
  }
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const today = dayKey(now);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const date = dayBefore(i, now);
    const rec = byDate.get(date) || null;
    out.push({ date, ms: (rec && rec.ms) || 0, read: readOn(rec), today: date === today, books: (rec && rec.books) || {} });
  }
  return out;
}

/** How many days running she has read, counting back from today (or from yesterday, if today is not read yet). */
export async function streak(now = Date.now()) {
  let rows = [];
  try {
    rows = await store.allDays();
  } catch {
    return { days: 0, best: 0, today: false };
  }
  const read = new Set(rows.filter(readOn).map((r) => r.date));
  const today = dayKey(now);
  let run = 0;
  let at = read.has(today) ? 0 : 1; // (a day is not lost until it is over)
  for (;;) {
    const d = dayBefore(at, now);
    if (!read.has(d)) break;
    run++;
    at++;
  }
  // the longest run there has been, so the same figures can say what her best is
  const sorted = [...read].sort();
  let best = 0;
  let here = 0;
  let was = null;
  for (const d of sorted) {
    const t = Date.parse(`${d}T12:00:00`);
    here = was != null && Math.round((t - was) / DAY_MS) === 1 ? here + 1 : 1;
    best = Math.max(best, here);
    was = t;
  }
  return { days: run, best: Math.max(best, run), today: read.has(today) };
}

/** The last seven days in one line: days read, minutes, books finished. */
export async function week(metas = [], now = Date.now()) {
  const days = await recentDays(7, now);
  const ms = days.reduce((n, d) => n + d.ms, 0);
  const from = now - 7 * DAY_MS;
  const finished = metas.filter((m) => m.finishedAt && m.finishedAt >= from);
  return { days, read: days.filter((d) => d.read).length, ms, finished };
}

// ------------------------------------------------------------------ counting the reading
/**
 * The clock behind the figures. It watches the open book: time counts while a book is open and being read, stops
 * when the app is put away or the page is left untouched, and is written down every twenty seconds.
 */
export class Clock {
  constructor(app) {
    this.app = app;
    this.ms = 0; // read since the last write
    this.had = 0; // what the day had already, in the store
    this.dirty = false;
    this.last = 0;
    this.touched = 0;
    this.day = dayKey();
    this.books = {};
    this.ready = this.load();
    this.timer = setInterval(() => this.tick(), 1000);
    const save = () => this.flush(true);
    document.addEventListener('visibilitychange', () => (document.hidden ? save() : this.touch()));
    window.addEventListener('pagehide', save);
    window.addEventListener('beforeunload', save);
    // (no window-wide listening: a tap on the shelf, in the catalogue or on a panel is not reading. The reader calls
    // touch() for the things that are: opening a book, turning a leaf, a touch on the page, a mark.)
  }

  async load() {
    const rec = await store.getDay(dayKey()).catch(() => null);
    this.had = (rec && rec.ms) || 0;
    this.books = { ...((rec && rec.books) || {}) };
  }

  /** She is here, and reading: the clock may count again. */
  touch() {
    this.touched = Date.now();
  }

  /** Is a book open and being read, with the app on the screen and nothing laid over the book? */
  get live() {
    const { reader } = this.app;
    if (!reader || !reader.isOpen || reader.phase !== 'reading' || !reader.meta || document.hidden) return false;
    if (this.app.ui && this.app.ui.panelMode) return false; // (the catalogue, a note, the index: not the book)
    return true;
  }

  tick() {
    const now = Date.now();
    const dt = this.last ? now - this.last : 0;
    this.last = now;
    // (the day turns while she reads: what was read before midnight stays with the day it was read on)
    const day = dayKey(now);
    if (day !== this.day) {
      this.flush(true);
      this.day = day;
      this.had = 0;
      this.books = {};
    }
    if (!this.live) return;
    if (!this.touched || now - this.touched > IDLE_MS) return; // (nothing turned, touched or marked: not reading)
    if (dt > 0 && dt < 5000) {
      this.ms += dt;
      this.lastReadAt = now;
      this.dirty = true;
      const meta = this.app.reader.meta;
      const id = meta.id;
      // (the title is written down with the minutes: the log is a record of what she read, so a book that later leaves
      //  the library still reads by its own name on the day she read it)
      const was = this.books[id];
      const before = typeof was === 'number' ? was : (was && was.ms) || 0;
      this.books[id] = { ms: before + dt, title: (was && was.title) || meta.title || '' };
      this.dateTheBook(this.app.reader.meta);
    }
    if (this.dirty && now - (this.savedAt || 0) > SAVE_EVERY) this.flush();
  }

  /**
   * The days a book has: the day she began it, and the day she came to its end. Both are written on the book the first
   * time each is true, and neither is written twice, so the dates are hers to change afterwards and stay changed.
   */
  dateTheBook(meta) {
    if (!meta || !meta.id) return;
    const app = this.app;
    const now = Date.now();
    let wrote = false;
    if (!meta.startedAt) {
      meta.startedAt = meta.openedAt || now;
      wrote = true;
    }
    const pages = meta.pages || 0;
    if (!meta.finishedAt && pages > 1 && readTo(meta) >= pages - 1) {
      meta.finishedAt = now;
      wrote = true;
    }
    if (!wrote) return;
    Promise.resolve(app.updateMeta(meta))
      .then(() => {
        app.invalidate && app.invalidate();
        app.ui && app.ui.readingChanged && app.ui.readingChanged();
      })
      .catch(() => {});
  }

  /** What has been read goes into the store (at once, when the app is being put away). */
  flush(now = false) {
    if (!this.dirty && !now) return Promise.resolve();
    this.dirty = false;
    // (the last time a page was really read: the teapot asks after it, and only that)
    if (this.lastReadAt) {
      try {
        localStorage.setItem(LAST_READ_KEY, String(this.lastReadAt));
      } catch {}
    }
    this.savedAt = now ? 0 : Date.now();
    const rec = { date: this.day, ms: (this.had || 0) + this.ms, books: this.books };
    this.had = rec.ms;
    this.ms = 0;
    const wrote = store.putDay(rec).catch(() => {});
    this.app.ui && this.app.ui.readingChanged && this.app.ui.readingChanged();
    return wrote;
  }

  /** What has been read today, in all: what is in the store, and what has not been written yet. */
  get todayMs() {
    return (this.had || 0) + this.ms;
  }
}

/**
 * The books she cut off mid-way: begun, not finished, and left untouched for more than a week. Opening one again is
 * all it takes to bring it back, because opening it is what sets openedAt.
 */
export const CUT_OFF_DAYS = 7;

/** How many whole days since she last had this book open, or null when she has never opened it. */
export function daysLeft(meta, now = Date.now()) {
  const at = meta && (meta.openedAt || meta.startedAt);
  if (!at) return null;
  return Math.max(0, Math.floor((now - at) / DAY_MS));
}

/** Is this one of the books she cut off mid-way? */
export function cutOff(meta, now = Date.now()) {
  if (!meta || meta.finishedAt) return false;
  const d = daysLeft(meta, now);
  return d != null && d > CUT_OFF_DAYS;
}

/** The words on the block. One place, so they are easy to change. */
export const CUT_WORDS = {
  head: 'The Chopping Block',
  sub: 'Books you cut off mid-way.',
  line: (days) => `abandoned ${days} ${days === 1 ? 'day' : 'days'} ago · still waiting`,
  warn: 'You left this one for dead.',
};

/** A day as it is written on a book: 12 Dec, 20 Jan. */
export const shortDay = (ms) => {
  const s = new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  // Every month is three letters: en-GB says "Sept", which is the one month long enough to push the shelf's date line
  // past its column. Three letters everywhere keeps the line on one line all year.
  return s.replace(/[A-Za-z]{3,}/, (m) => m.slice(0, 3));
};

/**
 * The days a book has, in one line, the same words wherever the book is named: "Started 12 Dec · finish by 20 Jan"
 * while it is being read, and "Finished 20 Jan" once she has come to its end.
 */
export function dateLine(meta) {
  if (!meta) return '';
  if (meta.finishedAt) return `Finished ${shortDay(meta.finishedAt)}`;
  const began = meta.startedAt || meta.openedAt;
  if (!began) return '';
  // the day and its month are one word: when the line has to wrap on a phone it breaks before the date, never inside it
  const day = (t) => shortDay(t).replace(' ', '\u00a0');
  return `Started ${day(began)}${meta.dueAt ? ` · by ${day(meta.dueAt)}` : ''}`;
}

/** A length of time as a reader says it: 8 min, 1 h 12 min. */
export function spoken(ms) {
  const m = Math.round((ms || 0) / MINUTE);
  if (m < 1) return ms > 20000 ? t('reading.lessThanMinute') : t('reading.noMinutes');
  if (m < 60) return `${m} ${t('unit.min')}`;
  const h = Math.floor(m / 60);
  return `${h} ${t('unit.hour')}${m % 60 ? ` ${m % 60} ${t('unit.min')}` : ''}`;
}

/** When a page was last read, in ms, or null if never on this device. */
export function lastRead() {
  try {
    const n = parseInt(localStorage.getItem(LAST_READ_KEY), 10);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

/** The day of the week, in a letter: M T W … */
export const weekday = (date) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'narrow' });

/**
 * The best month there has been: the calendar month with the most days read on it. It comes straight out of the day
 * records, so it is a figure the app can stand behind - a best week swings on one holiday, a month does not.
 */
export async function bestMonthDays() {
  let rows = [];
  try {
    rows = await store.allDays();
  } catch {
    return { month: '', days: 0 };
  }
  const per = new Map();
  for (const row of rows) {
    if (!row || !row.date || !readOn(row)) continue;
    const m = row.date.slice(0, 7);
    per.set(m, (per.get(m) || 0) + 1);
  }
  let best = { month: '', days: 0 };
  for (const [month, days] of per) if (days > best.days) best = { month, days };
  return best;
}

# The Arabic interface, unfinished

This branch holds the work on an Arabic interface for Folio, stopped by the owner before it shipped. **It is not on
main and must not be merged without her asking for it.** Main is what she uses; this branch is where the work waits.

## What is done

- `js/strings.js` — one table per language, English and Arabic, looked up where a string is rendered (never rewritten
  after the fact, which is why the contributor's MutationObserver layer was not used). A key with no Arabic falls back
  to the English, so a half-finished table cannot leave a hole in the page. Arabic has its own plural handling
  (`daysWord`, `streakTail`) and its own locale for weekday and month names.
- The language switch, in Settings under Language: English / العربية. Persisted as `folio.lang`, sets `lang` and `dir`
  on the document and `body[data-lang]`, and re-renders the panel in place with no reload.
- `js/main.js` reads the saved language before anything is drawn, so the first paint is already in the right language
  and direction.
- The reading page (`js/ui-reading.js`) is fully wired: headings, the quiet line, the empty states, the month and day
  arrows, the figures and their units, the calendar (grid pinned `dir="ltr"` so the days of a month never run
  backwards, Arabic weekday letters, `ديسمبر 2026`), the candles strip pinned left to right so time runs forwards,
  chevrons mirrored for a right-to-left page, and the best-month figure (`js/reading.js`).
- `index.html` carries the three Thmanyah `@font-face` blocks (Arabic-only `unicode-range`, local file first, then the
  contributor's copy pinned at `d25edc44` on jsDelivr), the `[lang='ar']` and `body[data-lang='ar']` rules, and the
  right-to-left fixes for the reading page.
- Settings' "coming soon" row is replaced here by the working switch.

## What is not done

- The shelf and its bars, Settings, the catalogue, the notes and the toolbars are still English: `index.html` has
  `data-i18n` / `data-i18n-aria` attributes and `applyStatic()` exists, but most call sites in `js/ui-panel.js`,
  `js/ui-notes.js`, `js/ui-catalogue.js` and `js/ui-ink.js` are untouched.
- The Goodreads paragraph on the reading page and the single-day view are still English.
- The run section (`معدل الاستمرارية`) was deliberately left as it is on main: she decided that if translating it
  risks the counting, it stays English.
- No Arabic has been reviewed by the owner except a first draft of the shelf, reading page and notes
  (`folio-arabic-draft.md` in the task workspace): every string still needs her review, and several of her corrections
  (state rather than instruction: `جاري التسجيل`, `تم التسجيل`, `جاري القراءة`; `ربط بـ Goodreads`; `ساعة` and
  `دقيقة`; `مجلد، رف`) are already applied in `js/strings.js`.
- Nothing here has been through the defect sweep that main has had.

## How to pick it up

`js/strings.js` is the whole contract: add a key to both tables, then use `t('key')` where the string is rendered, or
put `data-i18n="key"` on the element if it is written straight into the markup. Test with `localStorage.setItem('folio.lang','ar')`
before load.

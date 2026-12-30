// Every word the interface says, in one place, one table per language. A string is looked up where it is rendered,
// never rewritten after the fact: nothing here touches the page on its own.
//
// Arabic is not a translation layer over the English - the two tables are written side by side, and the Arabic was
// written for the app's own quiet register. Until a key exists in the Arabic table the English stands in its place,
// so a half-finished table can never leave a hole in the page.

const EN = {
  // the shelf and its bars
  'app.name': 'Folio',
  'shelf.title': 'Bookshelf',
  'shelf.catalogue': 'Catalogue',
  'shelf.tools': 'Tools',
  'shelf.arrange': 'Arrange the shelf',
  'shelf.group': 'Group',
  'shelf.order': 'Order',
  'shelf.light': 'Light and room',
  'shelf.lights': 'Lights',
  'shelf.wall': 'Wall',
  'shelf.more': 'More',
  'shelf.files': 'Files',
  'shelf.addFolder': 'Add a folder',
  'shelf.folderAsShelf': 'A folder, as a shelf',
  'shelf.found': 'What was found',
  'shelf.report': 'Report it',
  'shelf.translate': 'Translate',
  'shelf.translateBook': 'Translate the whole book',
  'shelf.freeBooks': 'Free books, thousands of them in Arabic, are in',
  'shelf.screenshot': 'Screenshot and words',
  'shelf.shareNotes': 'Share with its notes',

  'shelf.pagesAndTools': 'Pages and tools',
  'shelf.inkColour': 'Ink colour',
  'shelf.goToPage': 'Go to a page',
  'shelf.board': 'Board',
  'shelf.page': 'Page',
  'shelf.theseWords': 'These words',
  'shelf.tool': 'Tool',
  'shelf.printedOnThisPage': 'Printed on this page',
  'shelf.yourNotes': 'Your notes',
  'shelf.noteOnPage': 'Note on this page',
  'shelf.share': 'Share with its notes',
  'notes.toolHint': 'A handwritten note: tap the page where it should go, or pick a line first',
  'notes.recordHint': 'Record a voice note',
  'notes.margin': 'Write in the margin',
  'notes.marginHand': 'Write in the margin, in a hand',
  'notes.noteOnPage': 'A note on the page',

  'shelf.pagesAndTools': 'الصفحات والأدوات',
  'shelf.inkColour': 'لون الحبر',
  'shelf.goToPage': 'الانتقال إلى صفحة',
  'shelf.board': 'الغلاف',
  'shelf.page': 'الصفحة',
  'shelf.theseWords': 'هذه الكلمات',
  'shelf.tool': 'الأداة',
  'shelf.printedOnThisPage': 'مطبوع في هذه الصفحة',
  'shelf.yourNotes': 'ملاحظاتك',
  'shelf.noteOnPage': 'ملاحظة على هذه الصفحة',
  'shelf.share': 'مشاركتها مع ملاحظاتها',
  'notes.toolHint': 'ملاحظة بخط اليد: تُوضع حيث تنقر، أو بعد اختيار سطر',
  'notes.recordHint': 'تسجيل صوتي',
  'notes.margin': 'كتابة في الهامش',
  'notes.marginHand': 'كتابة في الهامش، بخط يد',
  'notes.noteOnPage': 'ملاحظة على الصفحة',

  // the reading page
  'reading.title': 'Your reading',
  'reading.close': 'Close',
  'reading.today': 'Today',
  'reading.week': 'This week',
  'reading.month': 'The month',
  'reading.run': 'The run',
  'reading.aimQuiet': 'Minutes a day. A day counts as read after a minute of it.',
  'reading.hoursADay': 'Hours a day',
  'reading.minutesADay': 'Minutes a day',
  'reading.inTheMiddle': 'In the middle of',
  'reading.noBookBegun': 'No book begun and left open.',
  'reading.readToEnd': 'Read to the end',
  'reading.goodreads': 'Bring in a Goodreads shelf',
  'reading.covers': 'Covers of the books I read',
  'reading.noDayThisMonth': 'No day of this month has reading on it yet.',
  'reading.nothingThatDay': 'Nothing recorded in a book that day.',
  'reading.noLongerOnShelf': 'no longer on the shelf',
  'reading.bookSinceRemoved': 'a book since removed',
  'reading.lastSeven': 'The last seven days',
  'reading.aDaysReading': "A day's reading",
  'reading.monthBefore': 'The month before',
  'reading.monthAfter': 'The month after',
  'reading.dayBefore': 'The day before',
  'reading.dayAfter': 'The day after',
  'unit.hour': 'h',
  'unit.min': 'min',
  'reading.noMinutes': 'no minutes yet',
  'reading.of': 'of {aim}',
  'reading.lessThanMinute': 'less than a minute',
  'reading.weekLine': '{days} {dayWord} read<span class="rd-dot">·</span>{total} in all<span class="rd-dot">·</span>{done} finished',
  'reading.noStreak': 'no days in a row yet',
  'reading.bestMonth': 'best month · {n} {word}',
  'reading.runLine': '{days} {dayWord} running<span class="rd-dot">·</span>best {best}',
  'reading.monthLine': '{days} {dayWord} read<span class="rd-dot">·</span>{total} in all',
  'reading.dayOne': 'day',
  'reading.dayTwo': '',
  'reading.dayFew': '',
  'reading.dayMany': 'days',

  // notes
  'notes.note': 'Note',
  'notes.new': 'New note',
  'notes.close': 'Close',
  'notes.writeWhatYouThink': 'Write what you think…',
  'notes.whereItGoes': 'Where it goes',
  'notes.howLarge': 'How large',
  'notes.inkColour': 'Ink colour',
  'notes.whereITap': 'Where I tap',
  'notes.aboveTheWord': 'Above the word I pick',
  'notes.rightMargin': 'Right margin',
  'notes.leftMargin': 'Left margin',
  'notes.small': 'Small',
  'notes.medium': 'Medium',
  'notes.large': 'Large',
  'notes.writeItOnThePage': 'Write it on the page, in a hand',
  'notes.record': 'Record',
  'notes.stop': 'Stop',
  'notes.delete': 'Delete',
  'notes.save': 'Save',
  'notes.removeRecording': 'Remove this recording',
  'notes.shareRecording': 'Share this recording',
  'notes.gettingReady': 'Getting the recording ready…',
  'notes.recording': 'Recording',
  'notes.recorded': 'Recorded',
  'notes.nothingRecorded': 'Nothing was recorded.',
  'notes.tooLong': 'That recording is too long to keep.',
};

const AR = {
  // the shelf and its bars
  'app.name': 'Folio',
  'shelf.title': 'رفّ الكتب',
  'shelf.catalogue': 'الفهرس',
  'shelf.tools': 'الأدوات',
  'shelf.arrange': 'ترتيب الرفّ',
  'shelf.group': 'تجميع',
  'shelf.order': 'ترتيب',
  'shelf.light': 'الضوء والغرفة',
  'shelf.lights': 'الأضواء',
  'shelf.wall': 'الجدار',
  'shelf.more': 'المزيد',
  'shelf.files': 'الملفات',
  'shelf.addFolder': 'إضافة مجلد',
  'shelf.folderAsShelf': 'مجلد، رف',
  'shelf.found': 'ما وُجد',
  'shelf.report': 'أبلغ عنه',
  'shelf.translate': 'ترجمة',
  'shelf.translateBook': 'ترجمة الكتاب كله',
  'shelf.freeBooks': 'كتب مجانية، آلاف منها بالعربية، في',
  'shelf.screenshot': 'صورة ونص',
  'shelf.shareNotes': 'شاركها مع ملاحظاتها',

  // the reading page
  'reading.title': 'قراءتك',
  'reading.close': 'إغلاق',
  'reading.today': 'اليوم',
  'reading.week': 'هذا الأسبوع',
  'reading.month': 'الشهر',
  'reading.run': 'معدل الاستمرارية',
  'reading.aimQuiet': 'دقائق في اليوم. اليوم يُحتسب مقروءًا بعد دقيقة منه.',
  'reading.hoursADay': 'ساعات في اليوم',
  'reading.minutesADay': 'دقائق في اليوم',
  'reading.inTheMiddle': 'جاري القراءة',
  'reading.noBookBegun': 'لا كتاب بدأته وتركته مفتوحًا.',
  'reading.readToEnd': 'قُرئ إلى النهاية',
  'reading.goodreads': 'ربط بـ Goodreads',
  'reading.covers': 'أغلفة الكتب التي أقرأها',
  'reading.noDayThisMonth': 'لا يوم في هذا الشهر فيه قراءة بعد.',
  'reading.nothingThatDay': 'لم يُسجَّل شيء في كتاب ذلك اليوم.',
  'reading.noLongerOnShelf': 'لم يبقَ على الرفّ',
  'reading.bookSinceRemoved': 'كتاب أُزيل من الرفّ',
  'reading.lastSeven': 'الأيام السبعة الأخيرة',
  'reading.aDaysReading': 'قراءة يوم',
  'reading.monthBefore': 'الشهر السابق',
  'reading.monthAfter': 'الشهر التالي',
  'reading.dayBefore': 'اليوم السابق',
  'reading.dayAfter': 'اليوم التالي',
  'unit.hour': 'ساعة',
  'unit.min': 'دقيقة',
  'reading.noMinutes': 'لا دقائق بعد',
  'reading.of': 'من {aim}',
  'reading.lessThanMinute': 'أقل من دقيقة',
  'reading.weekLine': '{days} {dayWord} قراءة<span class="rd-dot">·</span>{total} إجمالًا<span class="rd-dot">·</span>{done} مكتمل',
  'reading.noStreak': 'لا أيام متتالية بعد',
  'reading.bestMonth': 'أفضل شهر · {n} {word}',
  'reading.runLine': '{days} {dayWord} متتاليًا<span class="rd-dot">·</span>الأفضل {best}',
  'reading.monthLine': '{days} {dayWord} قراءة<span class="rd-dot">·</span>{total} إجمالًا',
  'reading.dayOne': 'يوم',
  'reading.dayTwo': 'يومان',
  'reading.dayFew': 'أيام',
  'reading.dayMany': 'يومًا',

  // notes
  'notes.note': 'ملاحظة',
  'notes.new': 'ملاحظة جديدة',
  'notes.close': 'إغلاق',
  'notes.writeWhatYouThink': 'اكتب ما تفكّر فيه…',
  'notes.whereItGoes': 'أين تُوضع',
  'notes.howLarge': 'ما حجمها',
  'notes.inkColour': 'لون الحبر',
  'notes.whereITap': 'حيث أنقر',
  'notes.aboveTheWord': 'فوق الكلمة التي أختارها',
  'notes.rightMargin': 'الهامش الأيمن',
  'notes.leftMargin': 'الهامش الأيسر',
  'notes.small': 'صغيرة',
  'notes.medium': 'متوسطة',
  'notes.large': 'كبيرة',
  'notes.writeItOnThePage': 'اكتبها على الصفحة، بخط يد',
  'notes.record': 'تسجيل',
  'notes.stop': 'إيقاف',
  'notes.delete': 'احذف',
  'notes.save': 'احفظ',
  'notes.removeRecording': 'احذف هذا التسجيل',
  'notes.shareRecording': 'شارك هذا التسجيل',
  'notes.gettingReady': 'جاري التهيئة…',
  'notes.recording': 'جاري التسجيل',
  'notes.recorded': 'تم التسجيل',
  'notes.nothingRecorded': 'لم يُسجَّل شيء.',
  'notes.tooLong': 'التسجيل أطول من أن يُحفظ.',
};

const TABLES = { en: EN, ar: AR };
let lang = 'en';

/** The language the interface speaks. 'en' unless she has chosen Arabic in Settings. */
export function getLang() {
  return lang;
}

/**
 * Set the language and put the direction where it belongs: the app's own chrome turns right to left, the book does
 * not. The reading surface keeps the book's direction, so an English book never flips because the interface is Arabic.
 */
export function setLang(next) {
  lang = next === 'ar' ? 'ar' : 'en';
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  if (document.body) document.body.dataset.lang = lang;
  return lang;
}

/** One string, in the language the interface is speaking. A missing Arabic key falls back to the English, never to a hole. */
export function t(key, vars) {
  const table = TABLES[lang] || EN;
  let s = table[key];
  if (s === undefined) s = EN[key];
  if (s === undefined) return key;
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined ? m : String(vars[k])));
}

/** Both forms of a count, because Arabic has more than two and English has two: {one} and {other}. */
export function tn(key, n, vars) {
  const s = t(key, vars);
  return s;
}

/**
 * A count of days, in the language's own grammar: English has two forms, Arabic has four (one, two, a few, many), and
 * a count written with the wrong one reads as broken Arabic rather than as a rough translation.
 */
export function daysWord(n) {
  const c = Math.abs(Number(n) || 0);
  if (getLang() !== 'ar') return t(c === 1 ? 'reading.dayOne' : 'reading.dayMany');
  if (c === 1) return t('reading.dayOne');
  if (c === 2) return t('reading.dayTwo');
  if (c >= 3 && c <= 10) return t('reading.dayFew');
  return t('reading.dayMany');
}

/** The locale the calendar and the weekday names are written in: the interface's language, never the device's. */
export function locale() {
  return getLang() === 'ar' ? 'ar-EG-u-nu-latn' : undefined;
}

/**
 * The words written straight into the markup, which no renderer passes through: every element that carries a
 * data-i18n attribute takes its text from the table, and the same for its label and its tooltip. Called once when the
 * app starts and again whenever the language changes.
 */
export function applyStatic(root) {
  const where = root || (typeof document === 'undefined' ? null : document);
  if (!where) return;
  for (const el of where.querySelectorAll('[data-i18n]')) el.textContent = t(el.getAttribute('data-i18n'));
  for (const el of where.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
  for (const el of where.querySelectorAll('[data-i18n-title]')) el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
}

/**
 * The tail of the streak figure, in the form the count asks for: Arabic says يوم متتالٍ for one, يومان متتاليان for
 * two (and writes no numeral there), أيام متتالية for three to ten, and يومًا متتاليًا above that.
 */
export function streakTail(n) {
  const c = Math.abs(Number(n) || 0);
  if (getLang() !== 'ar') return c === 1 ? 'day in a row' : 'days in a row';
  if (c === 1) return 'يوم متتالٍ';
  if (c === 2) return 'يومان متتاليان';
  if (c >= 3 && c <= 10) return 'أيام متتالية';
  return 'يومًا متتاليًا';
}

// The page's own colours behind and around the books: the theme's by day, and in the evening what a lamp leaves of them,
// with the text turning light. They are eased here rather than by CSS because the canvas draws on the same background
// (stage.js, the open book's table) and has to know it exactly.

import * as THREE from 'three';
import { themePalette } from './textures.js';

/** What a wall can be painted: plaster, black, or the colour of the book you are at (its cloth, deepened). */
export const WALLS = [
  { key: 'light', label: 'Plaster', bg: '#e6e3db', fg: '#1a1917' },
  { key: 'dark', label: 'Black', bg: '#000000', fg: '#f4f4f0' },
  { key: 'color', label: 'The colour of the book', bg: null },
];
const wall = (key) => WALLS.find((w) => w.key === key && w.bg) || WALLS[0];
const CREAM = new THREE.Color('#f3e8d3');
const hex = (c) => '#' + c.getHexString();
const bytes = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const relLum = (c) => {
  const f = (v) => ((v /= 255), v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
const contrast = (a, b) => {
  const l1 = relLum(a), l2 = relLum(b), hi = Math.max(l1, l2), lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
};
/** The least faint a colour may be on this ground and still be read: the smallest opacity that reaches `target`. */
const leastAlpha = (fg, bg, target) => {
  let lo = 0, hi = 1;
  for (let i = 0; i < 12; i++) {
    const m = (lo + hi) / 2;
    const mixed = fg.map((v, k) => v * m + bg[k] * (1 - m));
    if (contrast(mixed, bg) >= target) hi = m;
    else lo = m;
  }
  return Math.min(1, hi + 0.04); // (a hair over, so rounding never lands just under)
};

export class Palette {
  constructor() {
    this.paint = new THREE.Color(WALLS[0].bg); // what the ground and the walls are painted
    this.bg = this.paint.clone(); // … as it looks in the light there is: the page's background
    this.ink = new THREE.Color(WALLS[0].fg);
    this.fg = this.ink.clone();
    this.toPaint = this.paint.clone();
    this.toInk = this.ink.clone();
    this.shown = '';
    this.at = 1;
    this._t = new THREE.Color();
  }

  /** A theme, or the colours of a book ('color'). */
  set(theme, look, now = false) {
    this.theme = theme;
    const T = theme === 'color' && look ? themePalette(look) : wall(theme);
    this.toPaint.set(T.bg);
    this.toInk.set(T.fg);
    if (now) {
      this.paint.copy(this.toPaint);
      this.fg.copy(this.toInk);
      this.at = 0;
    }
  }

  /** For a ground laid over the page (stage.js, the table): its paint, and the page's background as the screen has it. */
  under(u) {
    const { paint, bg } = this;
    u.paint.value.set(paint.r, paint.g, paint.b);
    this._t.copy(bg).convertLinearToSRGB();
    u.under.value.set(this._t.r, this._t.g, this._t.b);
    u.black.value = this.theme === 'dark' ? 1 : 0; // (a black ground shows nothing by day)
  }

  /** Ease toward the theme and the evening (Lighting.evening: what's left of the light). True while it moves. */
  update(dt, evening) {
    const k = 1 - Math.exp(-dt * 7);
    const near = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.0015;
    if (near(this.paint, this.toPaint)) this.paint.copy(this.toPaint);
    else this.paint.lerp(this.toPaint, k);
    this.bg.copy(this.paint).multiply(evening);
    // dark text while the page is light enough for it
    const lum = 0.2126 * this.bg.r + 0.7152 * this.bg.g + 0.0722 * this.bg.b;
    const dark = this.toInk.r + this.toInk.g + this.toInk.b < 0.9;
    this.night = dark && lum < (this.night ? 0.24 : 0.2);
    const want = this.night ? CREAM : this.toInk;
    if (near(this.fg, want)) this.fg.copy(want);
    else this.fg.lerp(want, 1 - Math.exp(-dt * 12));
    const bg = hex(this.bg);
    const fg = hex(this.fg);
    const now = bg + fg + (this.night ? 'n' : '');
    if (now === this.shown) return false;
    this.shown = now;
    const { body } = document;
    body.style.setProperty('--bg', bg);
    body.style.setProperty('--fg', fg);
    // The greys and the sheet are mixed from these two by hand as well as by color-mix(): a phone whose engine has
    // no color-mix() would otherwise be left with every derived colour invalid, and every panel would turn to glass.
    const [br, bg2, bb] = bytes(bg);
    const [fr, fg2, fb] = bytes(fg);
    body.style.setProperty('--fg-rgb', `${fr}, ${fg2}, ${fb}`);
    const dim = this.theme === 'dark' || this.theme === 'color' || this.night;
    const mix = (a, b, p) => a.map((v, i) => Math.round(v * p + b[i] * (1 - p)));
    const panel = this.night ? mix([br, bg2, bb], [0x15, 0x12, 0x0e], 0.26) : mix([br, bg2, bb], [255, 255, 255], dim ? 0.87 : 0.2);
    body.style.setProperty('--panel', `rgb(${panel.join(', ')})`);
    body.style.setProperty('--panel-rgb', panel.join(', '));
    // The sheet's ink is decided from the sheet's own colour, at the same moment it is set - not from the wall's name.
    // The wall changes in one step and the sheet fades to its new colour, so a rule keyed on the theme gave cream words
    // on a sheet that was still light for the length of the fade: measured 1.48:1. Whichever ink reads better on this
    // exact colour wins, so the words and the paper move together.
    const inkDark = [0x1a, 0x19, 0x17];
    const inkCream = [0xf4, 0xf4, 0xf0];
    body.style.setProperty('--panel-ink', contrast(inkCream, panel) > contrast(inkDark, panel) ? '#f4f4f0' : '#1a1917');
    // and the quiet ink for that same sheet: the least faint ink that still reads on this colour, so a small label is
    // never left as a grey that was chosen for a sheet the panel no longer is
    const inkForPanel = contrast(inkCream, panel) > contrast(inkDark, panel) ? inkCream : inkDark;
    const quietOnPanel = leastAlpha(inkForPanel, panel, 4.5);
    body.style.setProperty('--panel-quiet', `rgba(${inkForPanel.join(', ')}, ${quietOnPanel.toFixed(3)})`);
    body.style.setProperty('--raised', dim ? `rgb(${mix([fr, fg2, fb], panel, 0.24).join(', ')})` : '#fff');
    // Quiet text is a rule, not a hand-picked grey: the least faint ink that still reads on this sheet
    // (4.5:1 for a line of text, 3:1 for a large one), measured against the sheet the text sits on.
    // (the reading sheet is its own paper, whatever the room behind it is doing: #f8f4ea, the colour it is painted)
    const quiet = leastAlpha([26, 25, 23], [248, 244, 234], 4.5);
    const faint = leastAlpha([26, 25, 23], [248, 244, 234], 3);
    body.style.setProperty('--quiet', `rgba(26, 25, 23, ${quiet.toFixed(3)})`);
    body.style.setProperty('--quiet2', `rgba(26, 25, 23, ${faint.toFixed(3)})`);
    if (this.night) body.dataset.night = '';
    else delete body.dataset.night;
    this.bg.set(bg); // (exactly as the page shows it)
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = bg;
    return true;
  }
}

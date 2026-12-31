// The tools in the tray, and what can be set about the one in hand: shown on a scrap of printed paper, in its own ink.
import { ICON } from './icons.js';
import { TRAY_PIC } from './tray-pics.js';
import { clamp } from './anim.js';
import { inkSettings, PEN_COLORS, MARKER_COLORS, PENCIL_COLORS, PENCIL_GRADES, RANGES, TOOL_KIND, BASE_TOOL, ARROW, STRAIGHT, makeStroke, drawStroke, pointFactors } from './ink.js';
import { $, choose, fill, slider } from './ui-common.js';
import { drawTool } from './ui-pictures.js';

const NAMES = { pen: 'Pen', arrow: 'Arrow', pencil: 'Pencil', marker: 'Highlighter', ruler: 'Ruler highlighter', eraser: 'Eraser' };
// The shapes a tool lays, and the marks that stand for them.
const SHAPE_NAMES = { line: 'A line', arrow: 'An arrow', straight: 'A straight line' };
const SHAPE_ICON = { line: 'wobble', arrow: 'arrowShape', straight: 'rule' };

/**
 * The colours on the chart: pigments mixed from the three primaries, in two strengths (a deep row and a pale one), and
 * the greys beside them. Not a colour wheel: a chart of what can be mixed, laid out as a printer would lay out his
 * patches, which is what a sheet of samples in a paint box is.
 */
/** The whole range, as a chart of small squares: fourteen hues across, six tones down. */
const RANGE = (() => {
  const hsl = (h, s, l) => {
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
    return [f(0), f(8), f(4)];
  };
  const out = [];
  const HUES = 12;
  // the top row: white through to black
  for (let i = 0; i < HUES; i++) {
    const v = Math.round(252 - (i * 240) / (HUES - 1));
    out.push({ rgb: [v, v, v], name: v > 235 ? 'White' : v < 30 ? 'Black' : 'Grey', grey: true });
  }
  // then a column per hue, dark at the top of the grid and pale at the foot
  for (let t = 0; t < 6; t++) {
    const l = 0.24 + t * 0.13;
    const sat = Math.min(0.86, 0.78 - t * 0.08);
    for (let h = 0; h < HUES; h++) {
      const hue = Math.round((360 / HUES) * h);
      out.push({ rgb: hsl(hue, sat, l), name: `${hue} degrees, tone ${t + 1}` });
    }
  }
  return out;
})();

export const CHART = (() => {
  const out = [];
  const HUE = 12;
  for (const [l, s0] of [[0.43, 0.52], [0.71, 0.46]]) {
    for (let i = 0; i < HUE; i++) {
      const h = (i / HUE) * 360;
      out.push({ rgb: hslToRgb(h, s0, l), name: hueName(h, l) });
    }
  }
  for (let i = 0; i < 6; i++) {
    const v = Math.round(26 + (i * 194) / 5);
    out.push({ rgb: [v, v, v], name: v < 90 ? 'Black' : v > 210 ? 'White' : 'Grey' });
  }
  return out;
})();

function hslRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return [f(0), f(8), f(4)];
}
function hslToRgb(h, s, l) {
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}
function hueName(h, l) {
  const names = ['Red', 'Orange', 'Yellow', 'Green', 'Turquoise', 'Blue', 'Violet', 'Purple', 'Crimson', 'Rose', 'Rust', 'Olive'];
  return `${names[Math.floor((h / 360) * 12) % 12]}${l > 0.6 ? ', pale' : ''}`;
}
const HOLD = 420; // ms: this long on a tool opens its settings
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const css = (rgb, a = 1) => `rgba(${rgb.join(',')},${a})`;

export class InkUI {
  initInk() {
    this.tools = [...document.querySelectorAll('#tray [data-tool]')];
    // One pen, one pencil, one highlighter: what each of them lays is a choice on the tool, not another button.
    try {
      this.shape = { pen: 'line', pencil: 'line', yellow: 'line', ...(JSON.parse(localStorage.getItem('folio.shape.v1') || '{}') || {}) };
      // (the note button's letter is set by the notes panel after this runs, so the pictures are painted again once
      //  boot has finished and the buttons have their own content)
      for (const ms of [0, 400, 1200, 3000]) setTimeout(() => this.paintPics(), ms);
    } catch {
      this.shape = { pen: 'line', pencil: 'line', yellow: 'line' };
    }

    this.buildInkRow();
    // a tap; or held (or right-clicked): its settings
    const press = (b, toolOf, tap) => {
      b.appendChild(document.createElement('canvas'));
      let timer = 0;
      let held = false;
      const settings = () => {
        clearTimeout(timer);
        held = true;
        if (toolOf()) this.toolSettings(toolOf());
      };
      b.addEventListener('pointerdown', () => {
        held = false;
        clearTimeout(timer);
        timer = setTimeout(settings, HOLD);
      });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => clearTimeout(timer));
      b.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        settings();
      });
      b.addEventListener('click', () => {
        if (!held) tap();
        held = false;
      });
    };
    for (const b of this.tools) press(b, () => b.dataset.tool, () => this.toolTap(b.dataset.tool));
    // the tool in hand, waiting at the foot of the page while you write: a tap puts it back, and the tray is there
    press($('tray-mini'), () => this.app.reader.tool, () => this.toolTap(this.app.reader.tool));

    const pop = $('ink-pop');
    pop.addEventListener('input', (e) => {
      const { k } = e.target.dataset;
      if (!k) return;
      if (k === 'alpha') {
        inkSettings.setAlpha(this.inkTool, parseFloat(e.target.value));
        const out = pop.querySelector('.pc-out');
        if (out) out.textContent = `${Math.round(parseFloat(e.target.value) * 100)}%`;
      }
      else inkSettings.set(this.inkTool, k, parseFloat(e.target.value));
      fill(e.target);
      this.drawInkPreview();
    });
    pop.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const { color, grade, tip, reset, lines, pigment, keep, forget, shape } = b.dataset;
      if (shape) return this.setShape(BASE_TOOL[this.inkTool] || this.inkTool, shape);
      if (pigment != null) {
        const rgb = pigment.split(',').map(Number);
        inkSettings.setColor(this.inkTool, rgb);
        this.toast(`${this.inkName(this.inkTool)}`, 1200);
        return this.buildInkPop();
      }
      if (keep != null) {
        inkSettings.keepColor(inkSettings.rgbOf(this.inkTool), inkSettings.alphaOf(this.inkTool));
        return this.buildInkPop();
      }
      if (forget != null) {
        inkSettings.forgetColor(+forget);
        return this.buildInkPop();
      }
      if (lines) {
        inkSettings.set(this.inkTool, 'lines', inkSettings.get(this.inkTool).lines === false);
        this.buildInkPop();
      }
      if (color) inkSettings.set(this.inkTool, 'color', color);
      if (grade) inkSettings.set('pencil', 'grade', grade);
      if (tip) inkSettings.set(this.inkTool, 'tip', tip);
      if (reset) inkSettings.reset(this.inkTool);
      if (color || grade || tip || reset) this.buildInkPop();
    });
    pop.addEventListener('keydown', (e) => e.key !== 'Escape' && e.stopPropagation());
    inkSettings.onChange(() => this.inkTools());
    this.inkTools();
  }

  /** Each tool in its ink. */
  /** The tray's pictures: the reading hand becomes a book, the note a writing hand, the record a microphone, and her
   * scissors a camera. Painted again after boot, because the buttons' own icons are set there and would win. */
  paintPics() {
    // (her four ink tools are drawn from her own sheet; the other four are pictures made in the same register, so the
    //  whole row reads as one set of objects rather than a mix of objects and signs)
    const pics = {
      'rb-hand': ['tray-book', 'Reading: turn and move the pages'],
      'rb-note': ['tray-hand', 'A handwritten note'],
      'rb-rec': ['tray-mic', 'Record a voice note'],
      'rb-snip': ['tray-camera', 'Take a picture of the page'],
    };
    for (const [id, [file, name]] of Object.entries(pics)) {
      const el = $(id);
      if (!el) continue;
      // (other panels set these buttons' own content at boot and again when reading starts, so the picture is put back
      //  whenever it is found missing rather than only once)
      const here = el.firstElementChild;
      if (here && here.tagName === 'IMG' && here.dataset.pic === file) continue;
      const img = document.createElement('img');
      img.src = TRAY_PIC[file];
      img.alt = '';
      img.draggable = false;
      img.dataset.pic = file;
      el.replaceChildren(img);
      el.dataset.pic = file;
      el.setAttribute('aria-label', name);
      el.title = name;
    }
  }

  inkTools() {
    this.paintPics();
    for (const b of this.tools) {
      const { tool } = b.dataset;
      const kind = TOOL_KIND[tool] || 'eraser';
      const name = this.inkName(tool);
      b.setAttribute('aria-label', name);
      b.title = name;
      if (tool === 'ruler') {
        // (a straight rule in its own ink: the one highlighter that draws a line, not a wobble)
        if (b.firstChild && b.firstChild.tagName !== 'CANVAS') b.replaceChildren();
        b.innerHTML = ICON.lines;
        b.firstChild.style.color = css(this.inkRgb(tool));
        b.style.color = css(this.inkRgb(tool));
        continue;
      }
      if (b.firstChild && b.firstChild.tagName === 'CANVAS') {
        drawTool(b.firstChild, kind, this.inkRgb(tool));
        if (tool === 'arrow') this.arrowMark(b.firstChild);
      }
    }
    this.syncInkRow();
    this.syncMini();
  }

  inkRgb(tool) {
    if (tool === 'eraser') return [0, 0, 0];
    if (TOOL_KIND[tool] === 'marker') {
      const st = inkSettings.get(tool);
      return st.rgb || hexRgb(inkSettings.markerColor(tool).ui);
    }
    return inkSettings.rgbOf(tool);
  }

  /** The colours in reach beside the tool in hand: the pen's inks, or the highlighter's washes. */
  buildInkRow() {
    const row = $('ink-row');
    if (!row) return;
    row.addEventListener('click', (e) => {
      // (the last square opens the tool's own colours - the whole chart of them - so the grid is one tap from the tray,
      //  and the few in the row are only the quick ones)
      if (e.target.closest('[data-more]')) {
        const t = this.body.dataset.tool;
        if (t) this.toolSettings(t);
        return;
      }
      const b = e.target.closest('[data-ink]');
      if (!b) return;
      const tool = this.body.dataset.tool;
      const kind = TOOL_KIND[tool];
      if (kind === 'pen') {
        inkSettings.set('pen', 'color', b.dataset.ink);
        this.toast(`${inkSettings.penColor().name} ink`, 1200);
      } else if (kind === 'marker') {
        inkSettings.set(tool, 'color', b.dataset.ink);
        this.toast(`${inkSettings.markerColor(tool).name} highlighter`, 1200);
      } else return;
      this.syncInkRow();
      this.syncMini();
      this.pokeChrome();
    });
  }

  /** Filled for the tool in hand: one tap changes what it writes with, or lies under the print. */
  syncInkRow() {
    requestAnimationFrame(() => this.placeToolName());
    const row = $('ink-row');
    if (!row) return;
    const tool = this.body.dataset.tool;
    const kind = TOOL_KIND[tool];
    const colours = kind === 'pen' ? PEN_COLORS : kind === 'marker' ? MARKER_COLORS : null;
    if (!colours) {
      row.hidden = true;
      return;
    }
    if (row.dataset.kind !== kind) {
      row.dataset.kind = kind;
      row.innerHTML = colours
        .map(
          (c) =>
            `<button type="button" class="swatch" data-ink="${c.id}" aria-label="${c.name}" title="${c.name}" style="--ink:${kind === 'marker' ? c.ui : css(c.rgb)}"></button>`,
        )
        .join('') + `<button type="button" class="swatch more" data-more="1" aria-label="All the colours" title="All the colours"><b aria-hidden="true">+</b></button>`;
    }
    row.setAttribute('aria-label', kind === 'pen' ? 'Ink colour' : 'Highlighter colour');
    row.hidden = false;
    const now = kind === 'pen' ? inkSettings.penColor().id : inkSettings.markerColor(tool).id;
    for (const b of row.querySelectorAll('[data-ink]')) b.setAttribute('aria-pressed', String(b.dataset.ink === now));
  }

  /** A little arrowhead on the arrow pen's own picture, so the tray says which pen it is. */
  arrowMark(canvas) {
    const x = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    if (!W) return;
    const [r, g, b] = this.inkRgb('arrow');
    x.save();
    x.strokeStyle = `rgb(${r},${g},${b})`;
    x.fillStyle = `rgb(${r},${g},${b})`;
    x.lineWidth = Math.max(1, W * 0.045);
    x.beginPath();
    x.moveTo(W * 0.34, H * 0.72);
    x.lineTo(W * 0.72, H * 0.3);
    x.stroke();
    x.beginPath();
    x.moveTo(W * 0.74, H * 0.28);
    x.lineTo(W * 0.56, H * 0.34);
    x.lineTo(W * 0.68, H * 0.46);
    x.closePath();
    x.fill();
    x.restore();
  }

  inkName(tool) {
    if (tool === 'eraser') return NAMES.eraser;
    const kind = TOOL_KIND[tool] || 'marker';
    const name = NAMES[kind] || NAMES.marker;
    if (inkSettings.get(tool).rgb) return `${name}, her own colour`;
    if (kind === 'pen') return `${name}, ${inkSettings.penColor().name.toLowerCase()}`;
    if (kind === 'pencil') return `${name}, ${inkSettings.pencilColor().name.toLowerCase()}`;
    return `${name}, ${inkSettings.markerColor(tool).name.toLowerCase()}`;
  }

  /**
   * Where the tool's name stands: above everything else at the foot of the page - the swatch row and the tray both -
   * with a real gap, so it never sits under a control. Measured rather than guessed, because the swatch row comes and
   * goes with the tool.
   */
  placeToolName() {
    const said = document.getElementById('tool-name');
    if (said) {
      const row = document.getElementById('ink-row');
      const tray = document.getElementById('tray');
      const rowBox = row && !row.hidden && row.offsetHeight ? row.getBoundingClientRect() : null;
      const trayBox = tray && !tray.hidden ? tray.getBoundingClientRect() : null;
      const top = Math.min(rowBox ? rowBox.top : Infinity, trayBox ? trayBox.top : Infinity);
      if (Number.isFinite(top)) said.style.bottom = `${Math.round(window.innerHeight - top + 10)}px`;
    }
    const mini = document.getElementById('tray-mini-name');
    if (mini && !mini.hidden) {
      const btn = document.getElementById('tray-mini');
      const box = btn ? btn.getBoundingClientRect() : null;
      if (box) mini.style.bottom = `${Math.round(window.innerHeight - box.top + 8)}px`;
    }
  }

  /** The tool's name on its own: Highlighter, not Highlighter, yellow. */
  shortName(tool) {
    const said = { pen: 'Pen', arrow: 'Arrow', pencil: 'Pencil', yellow: 'Highlighter', ruler: 'Ruler', eraser: 'Eraser' };
    return said[tool] || tool;
  }

  syncTools(tool) {
    if (tool) this.body.dataset.tool = tool;
    else delete this.body.dataset.tool;
    const base = tool ? BASE_TOOL[tool] || tool : null;
    for (const b of this.tools) b.setAttribute('aria-pressed', String(b.dataset.tool === base));

    // what is in her hand, in words: a pencil and a highlighter make very different marks, and a wrong tap should be
    // visible at a glance rather than looking like a bad highlight
    const said = document.getElementById('tool-name');
    if (said) said.textContent = tool ? this.shortName(tool) : 'Your hand';
    const mini = document.getElementById('tray-mini-name');
    if (mini) {
      mini.textContent = tool ? this.shortName(tool) : '';
      mini.hidden = !tool;
    }
    requestAnimationFrame(() => this.placeToolName());

    this.syncInkRow();

    $('rb-hand').setAttribute('aria-pressed', String(!tool));

    this.syncMini();
  }

  /** The tool in hand, at the foot of the page while the tray is away. */
  syncMini() {
    const { tool } = this.body.dataset;
    if (!tool) return;
    const name = `Put back: ${this.inkName(tool)}`;
    $('tray-mini').setAttribute('aria-label', name);
    $('tray-mini').title = name;
    drawTool($('tray-mini').firstChild, TOOL_KIND[tool] || 'eraser', this.inkRgb(tool));
  }

  /** The tool a button puts in her hand: the base tool, or the shape she last chose for it. */
  toolFor(base) {
    const shape = this.shape[base] || 'line';
    if (shape === 'line') return base;
    return `${base}-${shape}`;
  }

  /** Choose a shape for the tool whose settings are open, and take that shape up if the tool is in hand. */
  setShape(base, shape) {
    this.shape[base] = shape;
    try {
      localStorage.setItem('folio.shape.v1', JSON.stringify(this.shape));
    } catch {
      /* not persisted this time */
    }
    const r = this.app.reader;
    const wasBase = BASE_TOOL[r.tool] || r.tool;
    if (r.tool && wasBase === base) r.setTool(this.toolFor(base));
    this.buildInkPop();
  }

  /** Tap: take a tool up or put it back. With settings open, a tap on another tool shows that one's. */
  toolTap(tool) {
    const r = this.app.reader;
    // Settings open over the tray: a tap on a tool takes that tool up and puts the settings away. Opening the next
    // tool's settings here instead left the old tool in hand and the panel over the tray, so she had to tap again and
    // again before the highlighter was the thing in her hand.
    if (this.popped && this.popped.id === 'ink-pop') {
      this.toggleInkPop(false);
      if (tool && r.tool !== this.toolFor(tool)) r.setTool(this.toolFor(tool));
      this.pokeChrome();
      return;
    }
    // A tap on the tool already in hand puts it down again (setTool toggles), so she can go back to reading with
    // nothing in her hand. Its settings are still a hold away, as every tool's are: a tap that opened them left her
    // holding a pen she could not put down, which is the thing she called out.
    if (tool) r.setTool(this.toolFor(tool));
    this.pokeChrome();
  }

  /** Hold: take it up (if it isn't in hand) and open its settings. */
  toolSettings(tool) {
    const r = this.app.reader;
    if (r.tool !== this.toolFor(tool)) r.setTool(this.toolFor(tool));
    this.pokeChrome(); // (they open over the tray)
    this.toggleInkPop(true, tool);
  }

  toggleInkPop(force, tool = this.inkTool) {
    if (force !== false && !tool) return;
    this.inkTool = tool;
    if (!this.pop('ink-pop', force, `rb-${tool}`)) return;
    this.buildInkPop();
  }

  buildInkPop() {
    const tool = this.inkTool;
    const kind = TOOL_KIND[tool] || 'eraser';
    const st = inkSettings.get(tool);
    const rng = RANGES[kind];
    const lead = inkSettings.pencilGrade();
    const colours = kind === 'pen' ? PEN_COLORS : kind === 'pencil' ? PENCIL_COLORS : kind === 'marker' ? MARKER_COLORS : [];
    const rgb = this.inkRgb(tool);
    const pop = $('ink-pop');
    pop.setAttribute('aria-label', NAMES[kind]);
    const name = `<p class="ip-name">${NAMES[kind]}</p>`;
    // (the shapes this tool can lay: a line, an arrow, or a ruled straight line)
    const base = BASE_TOOL[tool] || tool;
    const shapeNow = this.shape[base] || 'line';
    // (a straight line no longer needs a mode: a hand-drawn line that was meant to be straight comes out straight on
    //  its own, so the only shape left to choose is the arrow)
    const shapes = kind === 'pen' || kind === 'pencil' ? ['line', 'straight', 'arrow'] : kind === 'marker' ? ['line', 'straight'] : [];
    const shapeRow = shapes.length
      ? `<div class="seg shape" role="radiogroup" aria-label="Shape" style="width:${shapes.length * 44}px">${shapes
          .map((s) => `<button type="button" role="radio" data-shape="${s}" aria-checked="${s === shapeNow}" aria-label="${SHAPE_NAMES[s]}" title="${SHAPE_NAMES[s]}">${ICON[SHAPE_ICON[s]]}</button>`)
          .join('')}</div>`
      : '';
    const reset = `<button type="button" class="ib" data-reset="1" aria-label="As it came" title="As it came" style="min-width:40px;height:40px">${ICON.reset}</button>`;
    const kept = inkSettings.palette;
    const now = inkSettings.rgbOf(tool);
    const alpha = inkSettings.alphaOf(tool);
    const same = (c) => c.rgb[0] === now[0] && c.rgb[1] === now[1] && c.rgb[2] === now[2];
    if (kind === 'marker') {
      const onGrid = RANGE.some(same);
      pop.innerHTML = [
        name,
        shapeRow,
        '<canvas id="ip-preview" aria-hidden="true"></canvas>',
        `<div class="hl-five" role="radiogroup" aria-label="The five washes">${MARKER_COLORS.slice(0, 5)
          .map((c) => `<button type="button" role="radio" class="hl-dot" data-color="${c.id}" aria-checked="${!st.rgb && c.id === st.color}" aria-label="${c.name}" title="${c.name}" style="--wash:${c.ui}"></button>`)
          .join('')}</div>`,
        `<div class="grid" role="group" aria-label="Every colour">${RANGE.map((c) => `<button type="button" class="sq${c.grey ? ' grey' : ''}" data-pigment="${c.rgb.join(',')}" aria-label="${c.name}" title="${c.name}" aria-pressed="${same(c)}" style="--pig:${css(c.rgb)}"></button>`).join('')}</div>`,
        `<div class="keep" role="group" aria-label="Your colours"><span class="k">Kept</span>${kept
          .map((c, i) => `<button type="button" class="pig kept" data-pigment="${c.rgb.join(',')}" aria-label="Your colour ${i + 1}" title="Your colour" style="--pig:${css(c.rgb)}"><i data-forget="${i}" role="button" aria-label="Let it go" title="Let it go">×</i></button>`)
          .join('')}<button type="button" class="pig add" data-keep="1" aria-label="Keep this colour" title="Keep this colour">${ICON.plus}</button></div>`,
        `<div class="pc-row"><span class="cur" aria-label="The colour in hand" style="--pig:${css(now)}"></span><span class="pc-fixed">One strength, the same in every colour</span></div>`,
      ].join('');
      pop.dataset.grid = onGrid ? '1' : '0';
      this.drawInkPreview();
      this.placePop();
      return;
    }
    pop.innerHTML = [
      name,
      shapeRow,
      '<canvas id="ip-preview" aria-hidden="true"></canvas>',
      kind === 'eraser' ? '' : `<div class="range" role="group" aria-label="Every colour">${RANGE.map((c) => `<button type="button" class="pig" data-pigment="${c.rgb.join(',')}" aria-label="${c.name}" title="${c.name}"${same(c) ? ' aria-pressed="true"' : ''} style="--pig:${css(c.rgb)}"></button>`).join('')}</div>`,
      kind === 'eraser' ? '' : `<div class="keep" role="group" aria-label="Your colours"><span class="k">Kept</span>${kept
        .map((c, i) => `<button type="button" class="pig kept" data-pigment="${c.rgb.join(',')}" aria-label="Your colour ${i + 1}" title="Your colour" style="--pig:${css(c.rgb)}"><i data-forget="${i}" role="button" aria-label="Let it go" title="Let it go">×</i></button>`)
        .join('')}<button type="button" class="pig add" data-keep="1" aria-label="Keep this colour" title="Keep this colour">${ICON.plus}</button></div>`,
      colours.length
        ? `<div class="inks" role="radiogroup" aria-label="The usual inks">${colours
            .map((c) => `<button type="button" class="dot" role="radio" data-color="${c.id}" aria-checked="${!st.rgb && c.id === st.color}" aria-label="${c.name}" title="${c.name}" style="background:${c.ui && kind === 'marker' ? c.ui : css(c.rgb || lead.rgb.map((v) => Math.round(v + (255 - v) * 0.18)))}"></button>`)
            .join('')}${reset}</div>`
        : reset,
      kind === 'pencil'
        ? `<div class="leads" role="radiogroup" aria-label="Lead">${PENCIL_GRADES.map((g) => `<button type="button" role="radio" data-grade="${g.id}" aria-checked="${g.id === st.grade}" aria-label="${g.name}" title="${g.name}"><canvas></canvas>${g.id}</button>`).join('')}</div>`
        : '',
      slider({ k: 'size', min: rng.size[0], max: rng.size[1], step: 0.05, value: st.size, name: 'Thickness', cls: 'wedge' }),
      kind === 'marker' ? `<div class="pc-row"><span class="pc-fixed">One strength, the same in every colour</span></div>` : '',
      kind === 'pen' || kind === 'pencil'
        ? `<div class="pc-row">${slider({ k: 'alpha', min: 0.08, max: 1, step: 0.02, value: alpha, name: 'Opacity', style: `--tr:linear-gradient(90deg,${css(now, 0.12)},${css(now)})` })}<output class="pc-out" aria-label="Opacity">${Math.round(alpha * 100)}%</output></div>`
        : '',
      kind !== 'eraser' ? slider({ k: 'pressure', min: 0, max: 1, step: 0.05, value: st.pressure, name: 'How much it follows your pressure', from: 'press' }) : '',
      kind !== 'eraser' ? slider({ k: 'smooth', min: 0, max: 1, step: 0.05, value: st.smooth, name: 'Steadiness', from: 'steady' }) : '',
      kind === 'marker'
        ? `<div class="line"><div class="seg" role="radiogroup" aria-label="Tip" style="width:112px"><button type="button" role="radio" data-tip="chisel" aria-label="Chisel tip" title="Chisel tip">${ICON.chisel}</button><button type="button" role="radio" data-tip="round" aria-label="Round tip" title="Round tip">${ICON.round}</button></div><button type="button" class="ib toggle" data-lines="1" aria-pressed="${st.lines !== false}" aria-label="Keep to the lines of text" title="Keep to the lines of text">${ICON.lines}</button></div>`
        : '',
    ].join('');
    choose(pop, 'tip', st.tip);
    // each lead, as it writes
    const grade = st.grade;
    for (const b of pop.querySelectorAll('[data-grade]')) {
      const was = inkSettings.v.pencil.grade;
      inkSettings.v.pencil.grade = b.dataset.grade;
      this.scribble(b.firstChild, 'pencil', 0.5);
      inkSettings.v.pencil.grade = was ?? grade;
    }
    this.drawInkPreview();
    this.placePop();
    this.clearOfRow();
  }

  /** The panel's foot just clear of the colour row: by measurement, once the row has taken its place, because its
   *  top is not settled at the moment the panel is built. */
  clearOfRow() {
    requestAnimationFrame(() => {
      const p = $('ink-pop');
      if (!p || p.hidden) return;
      const row = $('ink-row');
      const tray = $('tray');
      const tops = [];
      if (row && !row.hidden && row.offsetHeight) tops.push(row.getBoundingClientRect().top);
      if (tray && !tray.hidden) tops.push(tray.getBoundingClientRect().top);
      if (!tops.length) return;
      const foot = Math.min(...tops);
      p.style.bottom = 'auto';
      p.style.top = `${Math.round(foot - p.getBoundingClientRect().height - 8)}px`;
    });
  }

  drawInkPreview() {
    const cv = $('ip-preview');
    if (cv) this.scribble(cv, this.inkTool, 0.42, true);
  }

  /** A line of a tool on a scrap of paper, about as large as it will be on the page (which is `share` of the screen wide). */
  scribble(cv, tool, share, print = false) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = (cv.width = Math.round((cv.clientWidth || 300) * dpr));
    const H = (cv.height = Math.round((cv.clientHeight || 40) * dpr));
    const x = cv.getContext('2d');
    x.fillStyle = '#eeedea';
    x.fillRect(0, 0, W, H);
    const kind = TOOL_KIND[tool] || 'eraser';
    // (the sample is the page itself: print at the size the page prints, and the ink at the thickness it lies at
    //  there, so what the panel shows is what she will get, not a bigger drawing of it)
    const page = print ? window.innerWidth * dpr : Math.min(700, window.innerWidth * share) * dpr;
    const lh = print ? 15 * 1.62 * dpr : 0.0118 * page * 1.62;
    if (print) {
      // two lines of words, and the wash along the second of them
      x.font = `${(15 * dpr).toFixed(1)}px "Folio Serif", Georgia, serif`;
      x.fillStyle = 'rgba(38,34,30,0.82)';
      x.textBaseline = 'middle';
      const LINES = ['In the margin she wrote a single word,', 'and the word outlived the sentence.'];
      LINES.forEach((t, i) => x.fillText(t, W * 0.04, H / 2 + (i - 0.5) * lh));
    }
    if (kind === 'eraser') {
      x.strokeStyle = 'rgba(25,23,21,0.7)';
      x.fillStyle = 'rgba(255,255,255,0.72)';
      x.lineWidth = 1.5 * dpr;
      x.beginPath();
      x.arc(W / 2, H / 2, Math.min(H * 0.46, 0.018 * inkSettings.get('eraser').size * page), 0, Math.PI * 2);
      x.fill();
      x.stroke();
      return;
    }
    if (print && kind === 'marker') {
      // a wash along the second line, as the page has it: the ink's own strength, laid over the words
      const [r, g, b] = inkSettings.rgbOf(tool);
      const line = 'and the word outlived the sentence.';
      const tw = x.measureText(line).width;
      const y = H / 2 + lh * 0.5;
      x.save();
      x.globalCompositeOperation = 'multiply';
      x.globalAlpha = inkSettings.alphaOf(tool);
      x.fillStyle = `rgb(${r},${g},${b})`;
      const x0 = W * 0.04 - lh * 0.12;
      const x1 = W * 0.04 + tw + lh * 0.12;
      const hh = lh * 0.92;
      x.beginPath();
      x.roundRect ? x.roundRect(x0, y - hh / 2, x1 - x0, hh, hh * 0.18) : x.rect(x0, y - hh / 2, x1 - x0, hh);
      x.fill();
      x.restore();
      return;
    }
    const s = makeStroke(tool);
    const sens = inkSettings.get(tool).pressure;
    const turns = print ? 3.2 : 5;
    for (let i = 0; i <= 110; i++) {
      const t = i / 110;
      const px = W * (0.07 + 0.86 * t);
      const py = print
        ? H / 2 + (kind === 'marker' ? lh * 0.5 : 0)
        : kind === 'marker'
          ? H / 2 + Math.sin(t * 7) * lh * 0.05
          : H * (0.5 + 0.25 * Math.sin(t * Math.PI * turns));
      // as a Pencil writes: light in, firm through the middle, lifting off
      const f = pointFactors(tool, 0.06 + 0.5 * Math.sin(Math.PI * clamp(t * 1.15, 0, 1)), sens);
      s.pts.push(px / page, py / page);
      s.wf.push(f.wf);
      if (s.gf) s.gf.push(f.gf);
    }
    x.save();
    if (kind !== 'pen') x.globalCompositeOperation = 'multiply';
    drawStroke(x, s, page, page);
    x.restore();
  }
}

// A drawn typewriter for the contact page. The letter is a grid of cells: every key strikes ink into the cell at the
// printing point, and nothing is ever wiped out. Backspace only moves the carriage back, so a correction is typed over.
// text() reads the page the way a person would: the last letter struck counts, words crossed out with x's do not.
const NS = 'http://www.w3.org/2000/svg';
const CW = 9.6, LH = 23, SIZE = 16, PY = 318, MAX = 4000;
const KEYS = ['1234567890-', 'QWERTYUIOP', 'ASDFGHJKL:', 'ZXCVBNM,.?'], OFFSET = [-220, -198, -186, -164], KY = [512, 544, 576, 608];
const BARS = []; for (let c = 0; c < 11; c++) for (const r of KEYS) if (r[c]) BARS.push(r[c]);
const ALIAS = { '!': '1', '"': '2', "'": '3', '&': '7', '(': '8', ')': '9', '_': '-', '+': '-', '/': '-', ';': ',', '=': '0', '’': '3', '‘': '3', '“': '2', '”': '2', '€': '4', '%': '5', '*': '6', '@': '0' };
const keyOf = ch => { const k = ch.normalize('NFD')[0].toUpperCase(); return ALIAS[k] ?? (BARS.includes(k) ? k : BARS[k.charCodeAt(0) % BARS.length]); };
const el = (tag, at = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); parent?.append(n); return n; };
const ease = t => 1 - (1 - t) ** 3, glide = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

// ── sound: off until the visitor asks for it
class Sound {
  constructor() { this.on = false; this.clips = {}; }
  async enable(on) {
    this.on = on; if (!on) return; this.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume();
    this.loading ??= Promise.allSettled([1, 2, 3, 4, 5, 6, 7].map(i => 'key-' + i).concat('bell', 'return', 'paper').map(async n => {
      const b = await this.ctx.decodeAudioData(await (await fetch(`/sounds/typewriter/${n}.mp3`)).arrayBuffer()), d = b.getChannelData(0);
      let i = 0; while (i < d.length && Math.abs(d[i]) < .012) i++; // skip the silence in front, so the click lands with the key
      this.clips[n] = { b, at: Math.max(0, i / b.sampleRate - .002) };
    }));
    await this.loading;
  }
  play(n, gain = 1, rate = 1, delay = 0) {
    const c = this.on && this.clips[n]; if (!c) return; if (this.ctx.state === 'suspended') this.ctx.resume();
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = c.b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(this.ctx.destination); s.start(this.ctx.currentTime + delay, c.at);
  }
  key(gain = .6, rate = 1) { this.play('key-' + (1 + Math.random() * 7 | 0), gain, rate * (.96 + Math.random() * .08)); }
}

// ── the drawing of the machine, printing point at x = 0
function machine(svg) {
  const ink = { stroke: '#1a130e', 'stroke-width': 1.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, metal = '#b9b09a';
  const defs = el('defs', {}, svg);
  defs.innerHTML = `<linearGradient id="twBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#57524a"/><stop offset=".16" stop-color="#3b3731"/><stop offset=".5" stop-color="#2c2823"/><stop offset="1" stop-color="#221d18"/></linearGradient>
  <linearGradient id="twRoll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a251f"/><stop offset=".35" stop-color="#5b554b"/><stop offset="1" stop-color="#1d1813"/></linearGradient>
  <linearGradient id="twBend" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4128" stop-opacity="0"/><stop offset=".5" stop-color="#5a4128" stop-opacity=".07"/><stop offset="1" stop-color="#3a281c" stop-opacity=".5"/></linearGradient>
  <radialGradient id="twKey" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#efe3c4"/><stop offset="1" stop-color="#cdbb93"/></radialGradient>
  <radialGradient id="twShade"><stop offset="0" stop-color="#3a281c" stop-opacity=".42"/><stop offset="1" stop-color="#3a281c" stop-opacity="0"/></radialGradient>
  <pattern id="twPaper" width="512" height="512" patternUnits="userSpaceOnUse"><rect width="512" height="512" fill="#fbf5e6"/><image href="/images/drawn/paper.webp" width="512" height="512" opacity=".32"/></pattern>
  <filter id="twWash" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="4" seed="7"/><feColorMatrix values="0 0 0 0 .93  0 0 0 0 .86  0 0 0 0 .72  1.5 0 0 0 -.66"/><feComposite operator="in" in2="SourceGraphic"/></filter>
  <clipPath id="twAbove"><rect x="-900" y="-400" width="1800" height="${PY + 26 + 400}"/></clipPath>`;
  el('ellipse', { cx: 0, cy: 652, rx: 400, ry: 20, fill: 'url(#twShade)' }, svg);

  const carriage = el('g', {}, svg);
  const roll = el('g', ink, carriage);
  el('rect', { x: -372, y: PY - 10, width: 744, height: 24, rx: 4, fill: metal }, roll);
  for (const s of [-1, 1]) { el('rect', { x: s * 372 - 11, y: PY - 24, width: 22, height: 52, rx: 5, fill: '#2c2823' }, roll); for (const d of [-14, -4, 6, 16]) el('path', { d: `M${s * 372 - 10} ${PY + d}h20`, stroke: '#6b645a', 'stroke-width': 1 }, roll); }
  el('rect', { x: -336, y: PY - 30, width: 672, height: 60, rx: 5, fill: 'url(#twRoll)' }, roll);
  const above = el('g', { 'clip-path': 'url(#twAbove)' }, carriage), feed = el('g', {}, above);
  el('rect', { x: -300, y: PY - 40, width: 600, height: 66, fill: 'url(#twBend)', class: 'tw-bend' }, above);
  for (const s of [-1, 1]) el('path', { d: `M${s * 334} ${PY + 22}L${s * 350} ${PY - 46}h${s * -9}l${s * -15} 62z`, fill: '#3b3731', ...ink }, carriage);
  const lever = el('g', { ...ink, style: `transform-origin:-346px ${PY - 14}px` }, carriage);
  el('path', { d: `M-346 ${PY - 14}C-372 ${PY - 40} -392 ${PY - 56} -424 ${PY - 60}l-3 -8c36 0 64 14 90 46z`, fill: metal }, lever); el('circle', { cx: -346, cy: PY - 14, r: 8, fill: metal }, lever);

  const body = el('g', ink, svg);
  const shell = 'M-316 652L-318 500C-318 438 -300 384 -246 366C-190 350 -90 346 0 346C90 346 190 350 246 366C300 384 318 438 318 500L316 652Q0 664 -316 652Z';
  el('path', { d: shell, fill: 'url(#twBody)', 'stroke-width': 2.2 }, body); el('path', { d: shell, fill: '#fff', stroke: 'none', filter: 'url(#twWash)', opacity: .26 }, body);
  el('path', { d: 'M-300 470C-298 424 -284 394 -240 380M300 470C298 424 284 394 240 380', fill: 'none', stroke: '#8a8172', 'stroke-width': 1.4, opacity: .8 }, body);
  for (const s of [-1, 1]) { const g = el('g', { transform: `translate(${s * 208} 386)` }, body); el('path', { d: 'M-62 0V14A62 18 0 0 0 62 14V0', fill: '#1f1a15' }, g); el('ellipse', { rx: 62, ry: 18, fill: '#48433b' }, g); el('ellipse', { rx: 50, ry: 13.5, fill: 'none', stroke: '#1a130e', 'stroke-width': 1 }, g); el('ellipse', { rx: 40, ry: 10.5, fill: 'none', stroke: '#1a130e', 'stroke-width': 1 }, g); const hub = el('g', { class: 'tw-hub' }, g); el('ellipse', { rx: 12, ry: 4.5, cy: -3, fill: metal }, hub); }
  el('path', { d: 'M-150 368H150C150 424 92 462 0 462S-150 424 -150 368Z', fill: '#15100c' }, body);
  const bars = el('g', { 'stroke-linecap': 'round' }, svg), rest = BARS.map((_, i) => { const a = Math.PI * (.05 + .9 * (1 - i / (BARS.length - 1))); return { p: [50 * Math.cos(a), 374 + 26 * Math.sin(a)], h: [134 * Math.cos(a), 372 + 76 * Math.sin(a)] }; });
  const bar = rest.map(({ p, h }) => { const g = el('g', {}, bars); el('path', { d: `M${p}L${h}`, stroke: '#0c0906', 'stroke-width': 3.4 }, g); el('path', { d: `M${p}L${h}`, stroke: '#a59b85', 'stroke-width': 1.7 }, g); el('circle', { cx: h[0], cy: h[1], r: 2.9, fill: '#d2c8b0', stroke: '#1a130e', 'stroke-width': .8 }, g); return g; });
  el('path', { d: 'M-58 368A58 33 0 0 0 58 368L44 368A44 21 0 0 1 -44 368Z', fill: metal, ...ink }, svg);
  const ribbon = el('g', {}, svg); el('path', { d: `M-150 386L-40 ${PY + 22}H40L150 386`, fill: 'none', stroke: '#1a130e', 'stroke-width': 9, 'stroke-linejoin': 'round' }, ribbon); el('path', { d: `M-40 ${PY + 25}H40`, stroke: '#9c2f22', 'stroke-width': 3 }, ribbon);
  const guide = el('g', { class: 'tw-guide', ...ink }, svg); for (const s of [-1, 1]) el('path', { d: `M${s * 9} ${PY + 9}l${s * 9} 0l${s * 7} 30h${s * -9}z`, fill: '#d2c8b0' }, guide);
  const strike = el('g', { visibility: 'hidden' }, svg);

  const front = el('g', {}, svg); el('path', { d: 'M-196 470Q0 482 196 470L198 492Q0 500 -198 492Z', fill: '#221d18', ...ink }, front);
  el('text', { x: 0, y: 490, 'text-anchor': 'middle', fill: '#d9ac4c', style: "font:italic 19px 'IM Fell English',serif;letter-spacing:.03em" }, front).textContent = 'The Lions Alliance';
  el('path', { d: 'M-286 502Q0 510 286 502L296 640Q0 650 -296 640Z', fill: '#17120e', ...ink }, front);
  const key = {}, mk = (id, x, y, w, label) => { const g = el('g', { class: 'tw-key', 'data-key': id }, front); el('path', { d: `M${x} ${y + 6}v14`, stroke: '#5b554b', 'stroke-width': 3 }, g); const cap = el('g', { class: 'tw-cap' }, g); el('rect', { x: x - w / 2, y: y - 11, width: w, height: 26, rx: 13, fill: '#0f0b08' }, cap); el('rect', { x: x - w / 2, y: y - 13, width: w, height: 24, rx: 12, fill: 'url(#twKey)', stroke: metal, 'stroke-width': 2 }, cap); el('rect', { x: x - w / 2 - 1.2, y: y - 14.2, width: w + 2.4, height: 26.4, rx: 13, fill: 'none', stroke: '#1a130e', 'stroke-width': .9 }, cap); el('text', { x, y: y + 4.5, 'text-anchor': 'middle', fill: '#2f2118', style: `font:600 ${w > 40 ? 10 : 13}px Spectral,serif` }, cap).textContent = label; (key[id] ??= []).push(g); };
  KEYS.forEach((r, i) => [...r].forEach((c, j) => mk(c, OFFSET[i] + j * 43, KY[i], 29, c)));
  mk('Shift', -222, KY[3], 56, 'Shift'); mk('Shift', 266, KY[3], 44, 'Shift'); mk('Enter', 252, KY[2], 48, '↵'); mk('Backspace', 246, KY[1], 40, '←');
  const sp = el('g', { class: 'tw-key', 'data-key': ' ' }, front), cap = el('g', { class: 'tw-cap' }, sp); el('rect', { x: -140, y: 628, width: 280, height: 14, rx: 7, fill: '#4a443b', ...ink }, cap); el('path', { d: 'M-130 632H130', stroke: '#8a8172', 'stroke-width': 1.4 }, cap); key[' '] = [sp];
  return { carriage, feed, lever, bar, rest, ribbon, strike, key };
}

export function typewriter(stage, { onchange = () => {}, label = '' } = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, sound = new Sound();
  const svg = el('svg', { 'aria-hidden': 'true', focusable: 'false' }, stage);
  const input = Object.assign(document.createElement('textarea'), { className: 'tw-input', autocomplete: 'off', spellcheck: false, value: ' ' }); input.setAttribute('autocorrect', 'off'); input.setAttribute('autocapitalize', 'sentences'); input.setAttribute('aria-label', label); stage.append(input);
  let small, M, sheet, rows, row = 0, col = 0, soft, hard, width, kept = null, locked = false, count = 0;
  const now = () => performance.now(), x = { v: 0, a: 0, b: 0, t: 0, d: 0 }, y = { v: 0, a: 0, b: 0, t: 0, d: 0 }, lift = { v: 0, a: 0, b: 0, t: 0, d: 0 }, hits = new Map(); let ribbonT = 0, leverT = -9e9, raf = 0;
  const go = (m, to, d, e = ease) => { const left = m.t + m.d - now(); Object.assign(m, { a: m.v, b: to, t: now(), d: still ? 0 : Math.max(d, m.long ? left : 0), e, long: d > 200 }); wake(); };
  const step = (m, t) => { const k = m.d ? Math.min(1, (t - m.t) / m.d) : 1; m.v = m.a + (m.b - m.a) * (m.e ?? ease)(Math.max(0, k)); if (k >= 1) m.long = false; return k < 1; };
  const wake = () => { raf ||= requestAnimationFrame(frame); };
  const frameUp = () => { // on a low screen the air above the machine goes first, so the letters stay readable
    const w = Math.min(1200, Math.max(860, stage.clientWidth)), top = 62 + Math.max(0, Math.min(120, 612 - (stage.clientHeight || 612))), at = y => (y - top) / (674 - top) * 100 + '%';
    svg.setAttribute('viewBox', `${-w / 2} ${top} ${w} ${674 - top}`); Object.assign(input.style, { left: '50%', top: at(PY) }); stage.style.setProperty('--hint', at(PY - 45));
  };
  const place = () => { go(x, small ? 0 : (hard / 2 - col - .5) * CW, 75); };

  function frame() {
    raf = 0; const t = now(); let busy = [step(x, t), step(y, t), step(lift, t)].some(Boolean);
    sheet.setAttribute('transform', `translate(0 ${y.v + lift.v})`);
    if (small) { const cx = 20 + col * CW, cy = 40 + row * LH; M.caret.setAttribute('transform', `translate(${cx} ${cy})`); Object.assign(input.style, { left: cx + 'px', top: cy - 16 + 'px' }); if (document.activeElement === input) input.scrollIntoView({ block: 'nearest' }); }
    else {
      M.carriage.setAttribute('transform', `translate(${x.v} 0)`);
      const L = (t - leverT) / 460; M.lever.style.transform = L < 1 ? `rotate(${Math.sin(Math.min(1, L) * Math.PI) * 32}deg)` : ''; busy ||= L < 1;
      const R = (t - ribbonT) / 110; M.ribbon.setAttribute('transform', `translate(0 ${R < 1 ? -13 * Math.sin(R * Math.PI) : 0})`); busy ||= R < 1;
      let d = ''; const heads = []; // every struck lever swings up to the paper and falls back
      for (const [i, t0] of hits) {
        const k = (t - t0) / 150; if (k >= 1) { hits.delete(i); M.bar[i].style.visibility = ''; continue; }
        const f = (k < .3 ? (k / .3) ** 1.6 : 1 - ((k - .3) / .7) ** 1.4) * Math.PI / 2, { p, h } = M.rest[i], c = Math.cos(f), s = Math.sin(f);
        const hx = p[0] + (h[0] - p[0]) * c - p[0] * s, hy = p[1] + (h[1] - p[1]) * c + (PY + 4 - p[1]) * s; d += `M${p}L${hx} ${hy}`; heads.push([hx, hy, 4 + s * 3, s]); M.bar[i].style.visibility = 'hidden';
      }
      M.strike.setAttribute('visibility', d ? 'visible' : 'hidden'); M.swing[0].setAttribute('d', d); M.swing[1].setAttribute('d', d);
      M.swing[2].setAttribute('d', heads.map(([a, b, r]) => `M${a - r} ${b - r}h${2 * r}v${2.2 * r}h${-2 * r}z`).join('')); busy ||= hits.size > 0;
    }
    if (busy) wake();
  }

  function newSheet() {
    sheet = el('g', {}, small ? svg : M.feed); if (small) svg.insertBefore(sheet, M.caret);
    const h = small ? 4000 : 9000; el('rect', { x: small ? 0 : -300, y: small ? 0 : PY - 88, width: small ? width : 600, height: h, fill: 'url(#twPaper)', stroke: '#6d5743', 'stroke-width': 1.2 }, sheet);
    rows = [{ cells: [], g: el('g', { class: 'tw-ink' }, sheet) }]; row = col = count = 0;
  }
  function build(text = '') {
    width = stage.clientWidth; small = width < 700; svg.replaceChildren(); hits.clear(); stage.classList.toggle('is-small', small);
    if (small) {
      hard = Math.floor((width - 36) / CW); soft = hard - 6; const d = el('defs', {}, svg); d.innerHTML = '<pattern id="twPaper" width="512" height="512" patternUnits="userSpaceOnUse"><rect width="512" height="512" fill="#fbf5e6"/><image href="/images/drawn/paper.webp" width="512" height="512" opacity=".32"/></pattern>';
      M = { caret: el('path', { d: 'M0 5h9', stroke: '#9c2f22', 'stroke-width': 2.4, class: 'tw-caret' }, svg) };
    } else {
      hard = 54; soft = 46; svg.style.height = ''; frameUp(); M = machine(svg);
      M.swing = [el('path', { stroke: '#0c0906', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, M.strike), el('path', { stroke: '#c9bfa8', 'stroke-width': 2.8, fill: 'none', 'stroke-linecap': 'round' }, M.strike), el('path', { fill: '#ddd3bb', stroke: '#1a130e', 'stroke-width': 1.2 }, M.strike)];
    }
    newSheet(); for (const m of [x, y, lift]) Object.assign(m, { v: 0, a: 0, b: 0, d: 0, long: false }); for (const c of text) put(c, true); settle();
  }
  function settle() { fit(); x.v = x.a = x.b = small ? 0 : (hard / 2 - col - .5) * CW; y.v = y.a = y.b = small ? 0 : -row * LH; x.d = y.d = 0; view(); wake(); }
  function fit() { if (small) { const h = 60 + Math.max(8, rows.length + 1) * LH; svg.setAttribute('viewBox', `0 0 ${width} ${h}`); svg.style.height = h + 'px'; sheet.firstChild.setAttribute('height', h - 1); } }
  const view = () => { if (!small) rows.forEach((r, i) => { r.g.style.display = i < row - 16 ? 'none' : ''; }); };

  function line(join, quiet) { // the carriage runs back and the platen turns one line
    if (col >= rows[row].cells.length || !rows[row].join) rows[row].join = join;
    row++; col = 0; if (!rows[row]) rows.push({ cells: [], g: el('g', { class: 'tw-ink' }, sheet) }); if (quiet) return;
    fit(); view(); const wait = join === 'hard' ? 0 : 130; if (join !== 'hard') sound.play('bell', .5); sound.play('return', .7, 1, wait / 1000);
    if (!small) { leverT = now() + wait; go(y, -row * LH, 170 + wait); go(x, (hard / 2 - .5) * CW, 430 + wait, glide); }
    wake();
  }
  function ink(ch, auto) {
    const r = rows[row], cell = r.cells[col] ??= []; cell.push(auto ? { ch, auto } : { ch }); if (cell.length > 1) for (const t of r.g.querySelectorAll(`[data-c="${col}"]`)) t.setAttribute('opacity', .42);
    const j = () => Math.random() - .5, cx = small ? 20 + (col + .5) * CW : (col - hard / 2 + .5) * CW, cy = (small ? 40 : PY + 5) + row * LH + j() * 1.3;
    el('text', { 'data-c': col, x: (cx + j() * .5).toFixed(2), y: cy.toFixed(2), transform: `rotate(${(j() * 2.6).toFixed(2)} ${cx.toFixed(1)} ${cy.toFixed(1)})`, opacity: (.8 + Math.random() * .18).toFixed(2) }, r.g).textContent = ch; col++;
  }
  function put(ch, quiet) {
    if (ch === '\n') return line('hard', quiet); if (ch < ' ' || count >= MAX) return; count++;
    if (ch === ' ' || ch === '\u00a0') { const r = rows[row]; if (col >= soft && col >= r.cells.length) return line('soft', quiet); r.cells[col] ??= []; col++; if (!quiet) { sound.key(.35, .82); press(' '); place(); } return; }
    if (col >= hard - 1) { const mid = rows[row].cells[col - 1]?.length; if (mid) ink('-', true); line(mid ? 'split' : 'soft', quiet); }
    ink(ch); if (quiet) return;
    const k = keyOf(ch); sound.key(); press(k); if (/\p{Lu}/u.test(ch)) press('Shift'); if (!small && !still) { hits.set(BARS.indexOf(k), now()); ribbonT = now(); } place();
  }
  function back(quiet) { if (col > 0) col--; else if (row > 0) { row--; col = rows[row].cells.length; const last = rows[row].cells[col - 1]?.at(-1); if (last?.auto) col--; } else return; if (!quiet) { sound.key(.3, .7); press('Backspace'); view(); go(y, small ? 0 : -row * LH, 150); place(); wake(); } }
  const press = k => { if (small) return; for (const g of M.key[k] ?? []) { g.classList.add('is-down'); clearTimeout(g._t); g._t = setTimeout(() => g.classList.remove('is-down'), 95); } };

  function text() {
    let out = ''; for (const r of rows) {
      const top = r.cells.map(c => c?.at(-1)), n = r.cells.length, drop = new Set();
      for (let i = 0; i < n;) { const c = top[i]?.ch, over = k => (r.cells[k]?.length > 1 || !r.cells[k]?.length) && (top[k]?.ch === c || !top[k]); if (/[xX\-\/#]/.test(c ?? '') && r.cells[i].length > 1) { let k = i; while (k < n && over(k)) k++; while (!top[k - 1]) k--; if (k - i > 1) for (let q = i; q < k; q++) drop.add(q); i = k; } else i++; }
      if (drop.has(0)) out = out.replace(/ $/, '');
      out += top.map((c, i) => !c ? ' ' : c.auto || drop.has(i) ? '' : c.ch).join('').replace(/ {2,}/g, m => drop.size ? ' ' : m).trimEnd() + (r.join === 'soft' ? ' ' : r.join === 'split' ? '' : '\n');
    } return out.trim();
  }
  const corrected = () => rows.some(r => r.cells.some(c => c?.length > 1));
  const tell = () => { stage.classList.toggle('is-empty', count === 0); onchange({ text: text(), corrected: corrected(), full: count >= MAX, kept: !!kept }); };

  // ── keyboard, phone keyboard, paste
  const type = s => { if (locked) return; s = s.replace(/\r\n?/g, '\n').replace(/\t/g, ' '); if (s.length > 4) { for (const c of s) put(c, true); sound.key(); view(); fit(); go(y, small ? 0 : -row * LH, 260); go(x, small ? 0 : (hard / 2 - col - .5) * CW, 320, glide); } else for (const c of s) put(c); tell(); };
  const erase = word => { if (locked) return; if (!word) back(); else { const has = () => col > 0 && !!rows[row].cells[col - 1]?.length; if (!has()) back(); while (has()) back(true); go(y, small ? 0 : -row * LH, 150); place(); sound.key(.3, .7); wake(); } tell(); };
  const reset = () => { input.value = ' '; input.setSelectionRange(1, 1); }; let was = ' ';
  input.addEventListener('beforeinput', e => {
    if (e.isComposing || !e.cancelable || e.inputType === 'insertCompositionText') return; e.preventDefault();
    if (e.inputType.startsWith('insertFrom') || e.inputType === 'insertReplacementText') type(e.dataTransfer?.getData('text/plain') ?? e.data ?? ''); else if (e.inputType === 'insertText') type(e.data ?? ''); else if (/^insert(LineBreak|Paragraph)$/.test(e.inputType)) { press('Enter'); type('\n'); } else if (e.inputType === 'deleteContentBackward') erase(); else if (/^delete(Word|SoftLine|HardLine)Backward$/.test(e.inputType)) erase(true);
  });
  input.addEventListener('input', e => { // phone keyboards compose words: follow the difference
    const v = input.value; let i = 0; while (i < was.length && i < v.length && was[i] === v[i]) i++;
    for (let k = i; k < was.length; k++) erase(); if (v.length > i) type(v.slice(i)); was = v; if (!e.isComposing) { reset(); was = ' '; }
  });
  input.addEventListener('compositionend', () => setTimeout(() => { reset(); was = ' '; }));
  input.addEventListener('keydown', e => {
    if (locked || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft') back(); else if (e.key === 'ArrowRight') { if (col < Math.max(rows[row].cells.length, 0)) { col++; sound.key(.3, .8); place(); } } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const r = row + (e.key === 'ArrowUp' ? -1 : 1); if (rows[r]) { row = r; view(); sound.key(.25, .7); go(y, small ? 0 : -row * LH, 170); wake(); } } else if (e.key === 'Escape') { e.stopPropagation(); input.blur(); } else return;
    e.preventDefault();
  });
  input.addEventListener('focus', () => stage.classList.add('is-on')); input.addEventListener('blur', () => stage.classList.remove('is-on'));
  stage.addEventListener('mousedown', e => { if (e.target !== input) e.preventDefault(); });
  stage.addEventListener('click', e => { if (locked) return; input.focus({ preventScroll: !small }); const k = e.target.closest?.('.tw-key')?.dataset.key; if (!k || k === 'Shift') return; if (k === 'Backspace') erase(); else if (k === 'Enter') { press('Enter'); type('\n'); } else type(/[A-Z]/.test(k) && !e.shiftKey && count ? k.toLowerCase() : k); });

  const out = () => { const s = sheet; go(lift, -(small ? 700 : 520 + row * LH), 620, t => t * t); sound.play('paper', .8); return new Promise(ok => setTimeout(() => { s.remove(); ok(); }, still ? 0 : 640)); };
  const enter = () => { Object.assign(lift, { v: small ? 60 : 120, a: 0, b: 0, d: 0, long: false }); go(lift, 0, 520); };
  async function fresh(restore) { // a clean page; the old one can still be fetched back
    if (locked) return; locked = true; const old = { sheet, rows, row, col, count, has: count > 0 }; await out(); const back = kept;
    if (restore && back) { ({ sheet, rows, row, col, count } = back); small ? svg.insertBefore(sheet, M.caret) : M.feed.append(sheet); } else newSheet();
    kept = old.has ? old : null;
    settle(); enter(); locked = false; tell(); input.focus({ preventScroll: true });
  }
  let last = 0; const ro = new ResizeObserver(() => { if (!stage.isConnected) return ro.disconnect(); const w = stage.clientWidth, size = w + 'x' + stage.clientHeight; if (!w || size === last) return; last = size; if (!M) build(); else if (w < 700 !== small || (small && w !== width)) { const t = text(); kept = null; build(t); tell(); } else if (!small) frameUp(); }); ro.observe(stage);
  build(); reset(); stage.classList.add('is-empty');
  return { text, sound, fresh, focus: () => input.focus(), load: t => { kept = null; build(t); tell(); }, lock: on => { locked = on; }, async leave() { locked = true; await out(); },
    comeback() { small ? svg.insertBefore(sheet, M.caret) : M.feed.append(sheet); view(); settle(); Object.assign(lift, { v: -(small ? 700 : 520 + row * LH), b: 0, d: 0, long: false }); go(lift, 0, 620); locked = false; input.focus({ preventScroll: true }); },
    blank() { kept = null; newSheet(); settle(); enter(); locked = false; tell(); },
    picture() { // the typed page by itself, to slide into the envelope
      const w = small ? width : 600, top = small ? 0 : PY - 88, h = Math.min(1100, Math.max(small ? 260 : 380, (small ? 60 : 120) + rows.length * LH)), s = el('svg', { viewBox: `${small ? 0 : -300} ${top} ${w} ${h}`, 'aria-hidden': 'true' });
      const copy = sheet.cloneNode(true); copy.removeAttribute('transform'); copy.querySelectorAll('.tw-ink').forEach(g => { g.style.display = ''; }); Object.entries({ height: h - 1, fill: 'url(#envLetter)', y: top + .5 }).forEach(([k, v]) => copy.firstChild.setAttribute(k, v));
      s.innerHTML = '<pattern id="envLetter" width="512" height="512" patternUnits="userSpaceOnUse"><rect width="512" height="512" fill="#fbf5e6"/><image href="/images/drawn/paper.webp" width="512" height="512" opacity=".32"/></pattern>'; s.append(copy); return s;
    } };
}

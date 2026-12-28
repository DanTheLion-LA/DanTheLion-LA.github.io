// The homepage: starts the drawn workshop, and lets the paper sheet grow into the whole project page and shrink back.
// The pages stay ordinary pages with their own address: opened directly, or without JavaScript, they simply load.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isHome = path => path === '/' || path === '/nl/' || path === '/nl';
const homePath = l => (l === 'nl' ? '/nl/' : '/');
const inPaper = path => /^\/(touchscreens|jan-truijen|puzzlequests|immersive|contact|privacy)\/(nl\/)?$/.test(path);
let lang = document.documentElement.lang, homeTitle = document.title, layer = null, origin = null, runs = 0, busy = 0, scene = null;

const cache = new Map();
const load = url => { if (!cache.has(url)) cache.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch(e => { cache.delete(url); throw e; })); return cache.get(url); };
const parse = async url => new DOMParser().parseFromString(await load(url), 'text/html');

function setLang(l) { if (l === lang) return; lang = l; document.documentElement.lang = l; scene?.language(l); translateHome(l); }
async function translateHome(l) { // the homepage's own words
  const doc = await parse(homePath(l)); if (l !== lang) return;
  for (const q of ['.home__title', '.home__links', '.home-paper', '.swipe']) { const a = document.querySelector(q), b = doc.querySelector(q); if (a && b) a.innerHTML = b.innerHTML; }
  homeTitle = doc.title; if (!layer) document.title = homeTitle;
}

// put a page's content in the sheet and run its scripts for that content
async function fill(el, path) {
  const doc = await parse(path);
  for (const link of doc.querySelectorAll('head link[rel="stylesheet"]')) if (!document.querySelector(`link[href="${link.getAttribute('href')}"]`)) await new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = link.getAttribute('href'); l.onload = l.onerror = ok; document.head.append(l); });
  for (const st of doc.querySelectorAll('head style')) if (![...document.querySelectorAll('head style')].some(o => o.textContent === st.textContent)) document.head.append(document.importNode(st, true));
  const scripts = [...doc.querySelectorAll('script[type="module"]')]; doc.querySelectorAll('script, noscript, .hall-skip').forEach(s => s.remove());
  el.replaceChildren(...[...doc.body.children].map(n => document.importNode(n, true))); el.scrollTop = 0; el.dataset.path = path;
  document.title = doc.title; el.setAttribute('aria-label', doc.title); runs++;
  return () => { for (const s of scripts) { const n = document.createElement('script'), src = s.getAttribute('src'); n.type = 'module'; if (src) n.src = src + (src.includes('?') ? '&' : '?') + 'v=' + runs; else n.textContent = s.textContent + `\n//${runs}`; el.append(n); } };
}

const visible = e => { const r = e?.isConnected && e.getBoundingClientRect(); return r && r.width > 40 && r.bottom > 0 && r.top < innerHeight ? r : null; };
const EASE = 'cubic-bezier(.62, .02, .12, 1)';
function morph(el, r, open) { // between the small sheet and the full window: one scale, so the page is literally zoomed
  if (still || !r) return el.animate([{ opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0 }], { duration: still ? 150 : 300, fill: 'both' }).finished;
  const s = r.width / innerWidth, small = { transform: `translate(${r.left}px, ${r.top}px) scale(${s})`, clipPath: `inset(0 0 ${Math.max(0, innerHeight - r.height / s)}px 0)` }, big = { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0 0 0px 0)' };
  const time = { duration: open ? 950 : 800, easing: EASE, fill: 'both' };
  el.animate(open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 1, offset: .72 }, { opacity: 0 }], { duration: open ? 260 : time.duration, fill: 'both' });
  shade.animate({ opacity: open ? [0, .45] : [.45, 0] }, time);
  return el.animate(open ? [small, big] : [big, small], time).finished;
}
const shade = Object.assign(document.createElement('div'), { className: 'paper__shade' });
const behind = on => { for (const q of ['#scene', '.home__title', '.home__links', '.home-paper']) document.querySelector(q)?.toggleAttribute('inert', on); document.body.classList.toggle('has-paper', on); };

async function open(path, from) {
  const job = ++busy;
  if (layer) { // another page on the same sheet
    const el = layer; await parse(path); if (!still) await el.animate({ opacity: [1, 0] }, { duration: 140, fill: 'both' }).finished; if (job !== busy) return;
    const run = await fill(el, path); setLang(path.endsWith('/nl/') ? 'nl' : 'en'); run(); el.getAnimations().forEach(a => a.cancel()); if (!still) el.animate({ opacity: [0, 1] }, { duration: 260 }); el.focus({ preventScroll: true }); return;
  }
  const el = document.createElement('div'); el.className = 'paper tla-page is-moving'; el.tabIndex = -1; el.setAttribute('role', 'region');
  let run; try { run = await fill(el, path); } catch { location.href = path; return; } if (job !== busy) return;
  origin = from; layer = el; const r = visible(from); document.body.append(shade, el); behind(true); setLang(path.endsWith('/nl/') ? 'nl' : 'en');
  await morph(el, r, true); if (layer !== el) return;
  el.getAnimations().forEach(a => a.cancel()); el.classList.remove('is-moving'); scene?.pause(true); el.focus({ preventScroll: true }); run();
}
async function close() {
  busy++; const el = layer; if (!el) return; layer = null; scene?.pause(false); document.title = homeTitle;
  const sheet = document.querySelector('.sheet.is-on'), to = visible(sheet) ? sheet : origin; sheet?.classList.add('is-back');
  el.classList.add('is-moving'); behind(false); await morph(el, visible(to), false); el.remove(); if (!layer) shade.remove();
  (sheet?.querySelector('.tla-btn') ?? (origin?.isConnected ? origin.closest('article')?.querySelector('.tla-btn') : null))?.focus({ preventScroll: true });
}

const depth = () => history.state?.depth ?? 0;
addEventListener('click', e => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href]'); if (!a || a.target || a.origin !== location.origin) return;
  if (a.matches('[data-lang-switch]') && !layer) { e.preventDefault(); return void change(lang === 'nl' ? 'en' : 'nl'); }
  if (a.getAttribute('href').startsWith('#')) { const t = (layer ?? document).querySelector(a.getAttribute('href')); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); } return; }
  if (layer && isHome(a.pathname)) { e.preventDefault(); return void history.go(-depth()); }
  if (!inPaper(a.pathname)) return;
  e.preventDefault(); if (layer?.dataset.path === a.pathname) return void layer.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  const from = a.closest('.sheet') ?? a.closest('article')?.querySelector('.mount') ?? a;
  if (layer && a.hreflang) history.replaceState(history.state, '', a.pathname); else history.pushState({ depth: depth() + 1 }, '', a.pathname);
  open(a.pathname, from);
});
addEventListener('pointerover', e => { const a = e.target.closest?.('a[href]'); if (a && a.origin === location.origin && inPaper(a.pathname)) load(a.pathname).catch(() => {}); });
addEventListener('keydown', e => { if (e.key === 'Escape' && layer && !document.fullscreenElement && !layer.querySelector('.hall-nav.is-open')) history.go(-depth()); });
function change(l) { setLang(l); history.replaceState(history.state, '', homePath(l) + location.search + location.hash); }
addEventListener('scene-language', e => change(e.detail));
addEventListener('scene-swipe', () => document.querySelector('.swipe')?.classList.add('is-done'));
addEventListener('popstate', () => {
  if (!isHome(location.pathname)) return void open(location.pathname, document.querySelector('.sheet.is-on'));
  if (location.pathname !== homePath(lang)) history.replaceState(history.state, '', homePath(lang) + location.hash); // language changed while a page was open
  close(); scene?.show(location.hash.slice(1));
});
if (location.hash === '#studio') document.getElementById('studio')?.scrollIntoView();
import('./drawn.js').then(m => { scene = m; if (layer) m.pause(true); m.language(lang, true); }).catch(e => console.warn('The 3D scene could not start; the drawing and the list below still work.', e));

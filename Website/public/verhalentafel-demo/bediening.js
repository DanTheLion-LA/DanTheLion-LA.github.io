/* The controls around the demo: the buttons "De tafel" / "Beheer", and the visitor's colours, logo and name.
   They sit on the page itself, outside the demo; the demo is two frames, tafel.html and beheer.html.
   Used by /touchscreens/ (both languages) and by index.html, the demo in its own tab. */
const MAP = new URL('.', import.meta.url).href;
const laad = (tag, props) => new Promise((ok, mis) => { const e = Object.assign(document.createElement(tag), props); e.onload = ok; e.onerror = mis; document.head.append(e); });

/* el holds .vt-podium (with a poster and a start button, or empty) */
export async function bedien(el, { taal = 'nl', start = false } = {}) {
  if (el.dataset.klaar) return; el.dataset.klaar = 1;
  await Promise.all([window.DEMO || laad('script', { src: MAP + 'staat.js' }), document.querySelector(`link[href="${MAP}bediening.css"]`) || laad("link", { rel: "stylesheet", href: MAP + "bediening.css" })]);
  const DEMO = window.DEMO, L = (nl, en) => taal === 'en' ? en : nl, $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
  const podium = $('.vt-podium');

  /* main, second, accent */
  const SETS = [
    ['The Lions Alliance', DEMO.STD.main, DEMO.STD.second, DEMO.STD.accent],
    [L('Zee', 'Sea'), '#1d4e6b', '#9fc1cf', '#b8541f'],
    [L('Bos', 'Forest'), '#2f5a3a', '#c4cc98', '#8a4b1c'],
    [L('Baksteen', 'Brick'), '#7c2d26', '#dcbf9a', '#2b5d73'],
    [L('Zwart-wit', 'Black and white'), '#1f1f24', '#cfcfd4', '#d13f1f'],
  ];
  const VELDEN = [['main', L('Hoofdkleur', 'Main colour')], ['second', L('Tweede kleur', 'Second colour')], ['accent', L('Accentkleur', 'Accent colour')]];
  const kop = document.createElement('div'); kop.className = 'vt-kop';
  kop.innerHTML = `<div class="vt-keuze" role="group" aria-label="${L('Wat wilt u zien?', 'What would you like to see?')}">
      <button type="button" data-v="tafel">${L('De tafel', 'The table')}</button>
      <button type="button" data-v="beheer">${L('Beheer', 'Your content')}<span>${L(', zelf iets toevoegen', ', add something yourself')}</span></button></div>`;
  const stijl = document.createElement('div'); stijl.className = 'vt-stijl';
  stijl.innerHTML = `<div class="vt-rij">
      ${VELDEN.map(([k, n]) => `<div class="vt-kleur"><input type="color" data-c="${k}" aria-label="${n}"><label>${n}<input type="text" data-h="${k}" maxlength="7" spellcheck="false" autocomplete="off"></label></div>`).join('')}
      <div class="vt-sets" role="group" aria-label="${L('Voorbeelden', 'Examples')}">${SETS.map((s, i) => `<button type="button" data-set="${i}" title="${s[0]}" aria-label="${s[0]}"><i style="background:${s[1]}"></i><i style="background:${s[2]}"></i><i style="background:${s[3]}"></i></button>`).join('')}</div>
    </div><div class="vt-rij">
      <div class="vt-logo"><img alt="${L('Uw logo', 'Your logo')}" hidden><label class="vt-kies"><input type="file" accept="${DEMO.ACCEPT}"><span></span></label><button type="button" class="vt-link" data-logoweg hidden>${L('Weghalen', 'Remove')}</button></div>
      <label class="vt-naam">${L('Naam van uw museum', 'Name of your museum')}<input type="text" maxlength="40" autocomplete="off"></label>
      <button type="button" class="vt-link" data-wis>${L('Opnieuw beginnen', 'Start again')}</button>
    </div><p class="vt-fout" role="alert"></p>`;
  podium.before(kop, stijl);
  const maakFrame = (naam, titel) => { const f = document.createElement('iframe'); f.className = 'vt-frame'; f.dataset.f = naam; f.title = titel; f.hidden = true; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; podium.append(f); return f; };
  const tafel = maakFrame('tafel', L('De tafel, zoals de bezoeker hem ziet', 'The table as a visitor sees it'));
  const beheer = maakFrame('beheer', L('Beheer: inhoud toevoegen en wijzigen', 'Beheer: add and change content'));
  const melding = t => { $('.vt-fout').textContent = t; };

  /* ---- the visitor's style ---- */
  const naam = $('.vt-naam input'), proef = $('.vt-logo img');
  function vul() {
    const s = DEMO.lees(), k = { ...DEMO.STD, ...s.kleur };
    for (const [v] of VELDEN) { $(`[data-c=${v}]`).value = k[v]; const h = $(`[data-h=${v}]`); if (document.activeElement !== h) { h.value = k[v]; h.removeAttribute('aria-invalid'); } }
    $$('[data-set]').forEach((b, i) => b.setAttribute('aria-pressed', VELDEN.every(([v], j) => SETS[i][j + 1] === k[v])));
    if (document.activeElement !== naam) naam.value = s.naam ?? DEMO.naamVan(s);
    const logo = DEMO.logoVan(s); proef.hidden = $('[data-logoweg]').hidden = !logo; if (logo) proef.src = logo; else proef.removeAttribute('src');
    proef.style.background = s.logoLicht ? DEMO.kleuren(s)['--logo-ground'] : '';
    $('.vt-kies span').textContent = L('Uw logo kiezen', 'Choose your logo');
  }
  function zet(verandering) {
    if (!DEMO.bewaar(Object.assign(DEMO.lees(), verandering))) return melding(L('Er is geen ruimte meer in deze demo. Haal eerst een foto weg.', 'This demo is out of space. Remove a photo first.'));
    melding(''); vul();
    if (!nu) return naar('tafel');
    for (const f of [tafel, beheer]) try { f.contentWindow.nieuweHuisstijl?.(); } catch {}
  }
  const zetKleur = (k, v) => zet({ kleur: { ...DEMO.STD, ...DEMO.lees().kleur, [k]: v } });
  for (const [k] of VELDEN) {
    $(`[data-c=${k}]`).oninput = e => zetKleur(k, e.target.value);
    const h = $(`[data-h=${k}]`);
    h.oninput = () => {
      let v = h.value.trim().replace(/^#?/, '#').toLowerCase(); if (/^#[0-9a-f]{3}$/.test(v)) v = '#' + [...v.slice(1)].map(c => c + c).join('');
      const goed = /^#[0-9a-f]{6}$/.test(v); h.setAttribute('aria-invalid', !goed); if (goed) zetKleur(k, v);
    };
    h.onblur = () => setTimeout(vul);
  }
  $$('[data-set]').forEach(b => b.onclick = () => { const s = SETS[b.dataset.set]; zet({ kleur: { main: s[1], second: s[2], accent: s[3] } }); });
  naam.oninput = () => zet({ naam: naam.value });
  $('[data-logoweg]').onclick = () => { zet({ logo: null, logoLicht: false }); $('.vt-logo input').focus({ preventScroll: true }); };
  $('[data-wis]').onclick = () => { DEMO.wis(); naam.blur(); melding(''); vul(); vuil = true; if (nu === 'tafel') laadTafel(''); if (beheer.src) beheer.contentWindow.location.reload(); };
  $('.vt-logo input').onchange = async e => {
    const b = e.target.files[0]; e.target.value = ''; if (!b) return;
    try {
      const c = await DEMO.afbeelding(b, 600, 300);
      /* a white logo on a transparent ground would vanish on the paper: it gets the main colour behind it */
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let som = 0, n = 0, door = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) { door++; continue; } som += d[i] * .2126 + d[i + 1] * .7152 + d[i + 2] * .0722; n++; }
      zet({ logo: c.toDataURL('image/png'), logoLicht: n > 0 && door > c.width * c.height * .05 && som / n > 200 });
    } catch (f) { melding(DEMO.foutTekst(f, taal)); }
  };

  /* ---- table and Beheer ---- */
  let nu = null, vuil = true;
  function laadTafel(ref) {
    let t = taal; try { t = tafel.contentWindow.getLang?.() || taal; } catch {}
    /* in the query, not after a #: a fragment in a frame also scrolls the page around it. replace() keeps the back button clean */
    const url = `${MAP}tafel.html?lang=${t}&v=${Date.now()}&ref=${encodeURIComponent(ref)}`;
    if (tafel.src) tafel.contentWindow.location.replace(url); else tafel.src = url;
    vuil = false;
  }
  function naar(welk, ref) {
    if (nu === 'beheer' && welk === 'tafel') try { beheer.contentWindow.bewaarNu?.(); } catch {}
    nu = welk; podium.classList.add('is-live'); podium.classList.toggle('is-beheer', welk === 'beheer');
    tafel.hidden = welk !== 'tafel'; beheer.hidden = welk !== 'beheer';
    $$('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === welk));
    if (welk === 'beheer' && !beheer.src) beheer.src = `${MAP}beheer.html?lang=${taal}`;
    if (welk === 'tafel' && (vuil || ref != null)) laadTafel(ref || '');
    el.dispatchEvent(new Event('vt-start'));
  }
  $$('[data-v]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.v === 'tafel'); b.onclick = () => naar(b.dataset.v); });
  const zichtbaar = e => { const r = e.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight) e.scrollIntoView({ block: 'start' }); };
  addEventListener('message', function luister(e) {
    if (!el.isConnected) return removeEventListener('message', luister);
    if (e.origin !== location.origin || ![tafel.contentWindow, beheer.contentWindow].includes(e.source) || !e.data) return;
    if (e.data.vuil) vuil = true;
    if (e.data.naar != null) { naar('tafel', String(e.data.naar)); zichtbaar(kop); }
    if (e.data.paneel && !document.fullscreenElement) {   /* "Uw logo" on the table: show where to choose it */
      const k = $('.vt-kies'); zichtbaar(stijl); $('.vt-logo input').focus({ preventScroll: true });
      k.classList.add('tik'); setTimeout(() => k.classList.remove('tik'), 1600);
    }
  });
  vul();
  podium.querySelector('button')?.addEventListener('click', () => naar('tafel'));
  if (start || Object.keys(DEMO.lees()).length) naar('tafel');   /* back on the page with a style already chosen */
}

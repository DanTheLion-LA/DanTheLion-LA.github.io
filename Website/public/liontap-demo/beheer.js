const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], esc = DEMO.esc;
const taal = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'nl', L = (nl, en) => taal === 'en' ? en : nl;
document.documentElement.lang = taal;
$('header h1').textContent = L('Beheer', 'Your content');
$('#op').textContent = L('Opslaan', 'Save'); $('#kijk').textContent = L('Bekijk op de tafel', 'See it on the table');
window.nieuweHuisstijl = () => DEMO.zetKleuren(DEMO.lees()); nieuweHuisstijl();

const loc = v => v == null ? '' : typeof v === 'string' ? v : v[taal] ?? v.nl ?? '';
/* Editing Dutch leaves the other languages of an existing text alone; a new text is the same in every language. */
const zetLoc = (oud, v) => oud && typeof oud === 'object' ? { ...oud, [taal]: v } : v;
const uitHtml = h => { const d = new DOMParser().parseFromString(h || '', 'text/html'); return [...d.querySelectorAll('p')].map(p => p.textContent.trim()).join('\n\n'); };
const naarHtml = t => t.split(/\n\s*\n/).filter(p => p.trim()).map(p => `<p>${esc(p.trim())}</p>`).join('');
/* "3200 v.Chr.", "221 BC", "-221", "1492": a year. "rond 1500": shown as typed, sorted at 1500. */
function jaar(t) { const m = /-?\d+/.exec(t); if (!m) return null; const n = +m[0]; return /v\.?\s*chr|\bbce?\b/i.test(t) ? -Math.abs(n) : n; }
const jaarTekst = y => y == null ? '' : y < 0 ? `${-y} ${L('v.Chr.', 'BC')}` : String(y);
const tussen = p => !p ? '' : [p.from, p.to].filter(y => y != null).map(jaarTekst).join(' – ');

const DEEL = {
  tijdlijn: { t: L('Tijdlijn', 'Timeline'), nieuw: L('Nieuw moment', 'New moment'), max: 8 },
  fotoarchief: { t: L('Foto-archief', 'Photo archive'), nieuw: L('Nieuw album', 'New album'), max: 24 },
  personen: { t: L('Personen', 'People'), nieuw: L('Nieuwe persoon', 'New person'), max: 8 },
  kaart: { t: L('Kaart', 'Map'), nieuw: L('Nieuwe plek', 'New place'), max: 8 },
};
const APPS = [['timeline', DEEL.tijdlijn.t], ['photos', DEEL.fotoarchief.t], ['stories', L('Verhalen (films)', 'Stories (films)')], ['map', DEEL.kaart.t], ['people', DEEL.personen.t]];

let man, S = DEMO.lees(), deel = 'tijdlijn', id = null, w = null, vuil = false;
const comp = c => man.components.find(x => x.id === c);
const alles = c => DEMO.samen(comp(c), S);

/* entry -> form */
function vorm(c, e) {
  if (!e) return { nieuw: true, titel: '', kort: '', tekst: '', jaar: '', van: '', tot: '', fotos: [], rd: c === 'kaart' ? [...comp('kaart').mapLayers.focus] : null, weg: false };
  return { titel: loc(e.name), kort: c === 'fotoarchief' ? '' : loc(e.subtitle), tekst: c === 'tijdlijn' ? loc(e.text) : uitHtml(loc(e.bodyHtml)),
    jaar: e.yearText || jaarTekst(e.year), van: jaarTekst(e.period?.from), tot: jaarTekst(e.period?.to), fotos: (e.items || []).map(f => ({ ...f, bij: loc(f.caption) })), rd: e.place?.rd, weg: !!e.weg };
}
/* form -> the fields the table reads */
function invoer(c, oud) {
  const titel = w.titel.trim() || L('Zonder titel', 'Untitled'), uit = { name: zetLoc(oud?.name, titel), weg: w.weg };
  uit.items = w.fotos.map(({ bij, eigen, ...f }) => ({ ...f, caption: c === 'fotoarchief' ? (bij === loc(f.caption) ? f.caption : bij) : eigen ? titel : f.caption }));
  uit.hero = uit.items[0] ? { url: uit.items[0].imagePath, width: uit.items[0].width, height: uit.items[0].height } : null;
  if (c === 'tijdlijn') {
    const y = jaar(w.jaar); uit.year = y; uit.text = zetLoc(oud?.text, w.tekst.trim());
    uit.yearText = y != null && [String(y), jaarTekst(y)].includes(w.jaar.trim()) ? null : w.jaar.trim() || '?';
    uit.title = titel; return uit;
  }
  const van = jaar(w.van), tot = jaar(w.tot);
  uit.period = van != null ? { from: van, to: tot } : null;
  if (c === 'fotoarchief') {
    const n = uit.items.length, p = tussen(uit.period).replace(/ – /, '–'), woord = { nl: ["foto", "foto's"], en: ['photograph', 'photographs'], de: ['Foto', 'Fotos'], fr: ['photographie', 'photographies'] };
    uit.subtitle = Object.fromEntries(DEMO.LANGS.map(l => [l, `${n} ${woord[l][n === 1 ? 0 : 1]}${p ? ' · ' + p : ''}`]));
  } else { uit.subtitle = zetLoc(oud?.subtitle, w.kort.trim()); uit.bodyHtml = zetLoc(oud?.bodyHtml || {}, naarHtml(w.tekst)); }
  if (c === 'kaart') uit.place = { rd: w.rd, precision: 'exact' };
  if (!oud) { uit.media = []; }
  return uit;
}

function meld(t) { $('#st').textContent = t; }
function merk() { vuil = true; $('#op').disabled = false; meld(L('Nog niet opgeslagen', 'Not saved yet')); voorbeeld(); }
function bewaar() {
  if (!vuil) return true;
  const kopie = structuredClone(S);
  if (deel === 'thuis') S.thuis = w;
  else {
    const d = ((S.inhoud ??= {})[deel] ??= { wijzig: {}, nieuw: [] });
    if (w.nieuw) { id = 'eigen-' + Date.now(); d.nieuw.push({ id, ...invoer(deel, null) }); }
    else {
      const i = d.nieuw.findIndex(e => e.id === id);
      if (i >= 0) d.nieuw[i] = { ...d.nieuw[i], ...invoer(deel, null) };
      else d.wijzig[id] = invoer(deel, alles(deel).find(e => e.id === id));
    }
  }
  /* the style panel may have changed name, logo or colours meanwhile */
  const { naam, logo, logoLicht, kleur } = DEMO.lees(); Object.assign(S, { naam, logo, logoLicht, kleur });
  if (!DEMO.bewaar(S)) { S = kopie; if (w.nieuw) id = null; meld(L('Te veel foto’s voor deze demo. Haal er een weg.', 'Too many photos for this demo. Remove one.')); return false; }
  vuil = false; $('#op').disabled = true; meld(L('Opgeslagen, het staat op de tafel', 'Saved, it is on the table'));
  parent.postMessage({ vuil: true }, location.origin); return true;
}
window.bewaarNu = () => { const n = vuil; const goed = bewaar(); if (n && goed) kies(deel, id); };

function kies(c, i) {
  if (vuil && !bewaar()) return;
  deel = c; id = i;
  w = c === 'thuis' ? { titel: '', lede: '', uit: [], ...structuredClone(S.thuis || {}) } : vorm(c, i ? alles(c).find(e => e.id === i) : null);
  $('#op').disabled = true; teken(); $('#m').scrollTop = 0;
  if (w.nieuw) $('#titel, #jaar')?.focus({ preventScroll: true });
}

function teken() {
  $('#n').innerHTML = `<button class="deel ${deel === 'thuis' ? 'on' : ''}" data-d="thuis">${L('Beginscherm', 'Home screen')}</button>` + Object.entries(DEEL).map(([c, d]) => `<button class="deel" data-d="${c}" aria-expanded="${c === deel}">${d.t}</button>${c !== deel ? '' :
    `<button class="plus ${w.nieuw ? 'on' : ''}" data-i="">+ ${d.nieuw}</button>` + alles(c).map(e => `<button data-i="${esc(e.id)}" class="${e.id === id ? 'on' : ''} ${e.weg ? 'weg' : ''}">${esc(loc(e.name))}</button>`).join('')}`).join('');
  $$('[data-d]').forEach(b => b.onclick = () => { const c = b.dataset.d; kies(c, c === 'thuis' ? null : alles(c)[0]?.id); });
  $$('[data-i]').forEach(b => b.onclick = () => kies(deel, b.dataset.i || null));
  deel === 'thuis' ? thuis() : formulier(); voorbeeld();
}

const vak = (k, label, uitleg, ph = '', max = 70) => `<div class="vak"><label for="${k}">${label}</label>${uitleg ? `<small>${uitleg}</small>` : ''}<input type="text" id="${k}" maxlength="${max}" value="${esc(w[k])}" placeholder="${esc(ph)}" autocomplete="off"></div>`;
function koppel(...velden) { velden.forEach(k => { const e = $('#' + k); if (e) e.oninput = () => { w[k] = e.value; merk(); }; }); }

function thuis() {
  $('#m').innerHTML = `<h2>${L('Beginscherm', 'Home screen')}</h2><p class="klein">${L('Wat de bezoeker als eerste ziet.', 'The first thing a visitor sees.')}</p>
    ${vak('titel', L('Welkomstregel', 'Welcome line'), L('Laat leeg voor “Welkom bij” met de naam van uw museum.', 'Leave empty for “Welcome to” with the name of your museum.'), '', 50)}
    ${vak('lede', L('Zin eronder', 'Line below it'), '', L('Kies een tegel om te beginnen.', 'Choose a tile to begin.'), 140)}
    <div class="vak"><b>${L('Welke onderdelen staan op de tafel?', 'Which parts are on the table?')}</b>${APPS.map(([a, n]) => `<div class="rij"><span>${n}</span>${jaNee(!w.uit.includes(a), a)}</div>`).join('')}</div>`;
  koppel('titel', 'lede');
  $$('[data-ja]').forEach(b => b.onclick = () => {
    const [a, aan] = b.dataset.ja.split(':');
    const uit = w.uit.filter(x => x !== a).concat(aan === '1' ? [] : a);
    if (uit.length === APPS.length) return meld(L('Er moet minstens één onderdeel op de tafel blijven', 'At least one part has to stay on the table'));
    w.uit = uit; merk(); thuis();
  });
}
const jaNee = (aan, a) => `<div class="jn"><button data-ja="${a}:1" class="${aan ? 'on' : ''}" aria-pressed="${aan}">${L('Ja', 'Yes')}</button><button data-ja="${a}:0" class="${aan ? '' : 'on'}" aria-pressed="${!aan}">${L('Nee', 'No')}</button></div>`;

function formulier() {
  const c = deel, album = c === 'fotoarchief', d = DEEL[c], eigen = !w.nieuw && (S.inhoud?.[c]?.nieuw || []).some(e => e.id === id), gewijzigd = !!S.inhoud?.[c]?.wijzig?.[id];
  $('#m').innerHTML = `<h2>${w.nieuw ? d.nieuw : esc(w.titel)}</h2>
    ${c === 'tijdlijn' ? vak('jaar', L('Jaar', 'Year'), L('Bepaalt de plaats op de tijdlijn.', 'Decides its place on the timeline.'), L('Bijvoorbeeld 1870, of 50 v.Chr.', 'For example 1870, or 50 BC'), 20) : ''}
    ${vak('titel', c === 'personen' ? L('Naam', 'Name') : L('Titel', 'Title'), '')}
    ${c === 'personen' || c === 'kaart' ? vak('kort', L('Korte regel eronder', 'Short line below it'), '', c === 'personen' ? L('Bijvoorbeeld: smid in het dorp', 'For example: the village blacksmith') : '', 90) : ''}
    ${c === 'tijdlijn' ? '' : `<div class="twee">${vak('van', L('Van jaar', 'From year'), '', '', 14)}${vak('tot', L('Tot jaar', 'To year'), '', '', 14)}</div>`}
    ${album ? '' : `<div class="vak"><label for="tekst">${L('Tekst', 'Text')}</label><small>${L('Vertel het zoals u het in de zaal zou vertellen.', 'Tell it the way you would in the gallery.')}</small><textarea id="tekst" maxlength="4000">${esc(w.tekst)}</textarea></div>`}
    <div class="vak"><b>${L("Foto's", 'Photographs')}</b><small>${album ? L('Met een bijschrift per foto.', 'With a caption for each.') : L('De eerste foto komt op de tegel.', 'The first one goes on the tile.')}</small><div class="fo">
      <label><input type="file" id="fi" accept="${DEMO.ACCEPT}" multiple>${L("Foto's van uw computer", 'Photos from your computer')}</label>
      ${w.fotos.map((f, i) => `<div><i style="background-image:url('${esc(f.imagePath)}')"></i>${album ? `<input type="text" data-b="${i}" value="${esc(f.bij)}" aria-label="${L('Bijschrift', 'Caption')} ${i + 1}" placeholder="${L('Bijschrift', 'Caption')}">` : ''}<button class="link" data-x="${i}" aria-label="${L('Foto', 'Photo')} ${i + 1} ${L('weghalen', 'remove')}">${L('Weghalen', 'Remove')}</button></div>`).join('')}</div></div>
    ${c === 'kaart' ? `<div class="vak"><b>${L('Plek op de kaart', 'Place on the map')}</b><small>${L('Klik op de kaart om de speld te verzetten.', 'Click on the map to move the pin.')}</small><button class="krt" id="krt" aria-label="${L('Kaart', 'Map')}" style="background-image:url(content/kaart/kaartlagen/${laatsteLaag()}/0/0_0.webp)"><i></i></button></div>` : ''}
    <div class="vak"><b>${L('Tonen op de tafel', 'Show on the table')}</b><small>${L('Met nee verbergt u het, zonder iets weg te gooien.', 'No hides it, without throwing anything away.')}</small>${jaNee(!w.weg, 'toon')}</div>
    <div class="onder">${eigen ? `<button class="link" id="weg">${L('Verwijderen', 'Delete')}</button>` : gewijzigd ? `<button class="link" id="terug">${L('Vorige versie terugzetten', 'Restore the previous version')}</button>` : ''}</div>`;
  koppel('jaar', 'titel', 'kort', 'van', 'tot', 'tekst');
  $$('[data-b]').forEach(e => e.oninput = () => { w.fotos[e.dataset.b].bij = e.value; merk(); });
  const blijf = f => { f(); merk(); const y = $('#m').scrollTop; formulier(); $('#m').scrollTop = y; };
  $$('[data-x]').forEach(b => b.onclick = () => blijf(() => w.fotos.splice(+b.dataset.x, 1)));
  $$('[data-ja]').forEach(b => b.onclick = () => blijf(() => { w.weg = b.dataset.ja === 'toon:0'; }));
  if ($('#krt')) {
    const e = comp('kaart').mapLayers.extent, pin = $('#krt i'), zet = () => { pin.style.left = (w.rd[0] - e.xmin) / (e.xmax - e.xmin) * 100 + '%'; pin.style.top = (e.ymax - w.rd[1]) / (e.ymax - e.ymin) * 100 + '%'; };
    zet(); $('#krt').onclick = v => { if (!v.detail) return; const r = $('#krt').getBoundingClientRect(); w.rd = [e.xmin + (v.clientX - r.left) / r.width * (e.xmax - e.xmin), e.ymax - (v.clientY - r.top) / r.height * (e.ymax - e.ymin)]; zet(); merk(); };
  }
  const wis = f => () => { vuil = false; f(); DEMO.bewaar(Object.assign(DEMO.lees(), { inhoud: S.inhoud })); parent.postMessage({ vuil: true }, location.origin); };
  if ($('#weg')) $('#weg').onclick = wis(() => { S.inhoud[c].nieuw = S.inhoud[c].nieuw.filter(e => e.id !== id); kies(c, alles(c)[0].id); meld(L('Verwijderd', 'Deleted')); });
  if ($('#terug')) $('#terug').onclick = wis(() => { delete S.inhoud[c].wijzig[id]; kies(c, id); meld(L('Vorige versie staat terug', 'Previous version restored')); });
  $('#fi').onchange = async v => {
    const bestanden = [...v.target.files]; let mis = null, vol = 0; const ww = w, nieuw = [];
    for (const b of bestanden) {
      if (w.fotos.length + nieuw.length >= d.max) { vol++; continue; }
      try { nieuw.push(await foto(b)); } catch (e) { mis = e; }
    }
    if (ww !== w) return;                       // somebody opened another item meanwhile
    if (nieuw.length) blijf(() => w.fotos.unshift(...nieuw));
    if (mis) meld(DEMO.foutTekst(mis, taal));
    else if (vol) meld(L(`Er passen ${d.max} foto's bij`, `There is room for ${d.max} photos`));
  };
}
const laatsteLaag = () => comp('kaart').mapLayers.layers.at(-1).id;
async function foto(b) {
  const k = await DEMO.afbeelding(b, 900, 900, '#fff');
  return { imagePath: k.toDataURL('image/jpeg', .78), width: k.width, height: k.height, credit: '', caption: '', bij: '', eigen: 1 };
}

function voorbeeld() {
  const im = i => `<div class="im" ${w.fotos[i] ? `style="background-image:url('${esc(w.fotos[i].imagePath)}')"` : ''}></div>`, titel = esc(w.titel) || L('Titel', 'Title');
  $('#vb').className = w.weg ? 'weg' : ''; $('#vk').textContent = w.weg ? L('Nu verborgen', 'Hidden for now') : L('Zo ziet de bezoeker het', 'How a visitor sees it');
  const jaren = tussen({ from: jaar(w.van || ''), to: jaar(w.tot || '') });
  $('#vb').innerHTML = deel === 'thuis' ? `<div class="v-tekst"><h3 style="font-size:34px">${esc(w.titel) || L('Welkom bij', 'Welcome to') + ' ' + (esc(DEMO.naamVan(DEMO.lees())) || L('uw museum', 'your museum'))}</h3><p>${esc(w.lede) || L('Kies een tegel om te beginnen.', 'Choose a tile to begin.')}</p><p style="line-height:2">${APPS.filter(a => !w.uit.includes(a[0])).map(a => a[1]).join('\n')}</p></div>`
    : deel === 'tijdlijn' ? `<div class="v-tijd"><div>${im(0)}<div class="j">${esc(w.jaar) || L('Jaar', 'Year')}</div><span>${titel}</span></div></div><div class="v-tekst"><p style="margin:0">${esc(w.tekst)}</p></div>`
    : deel === 'fotoarchief' ? `<div class="v-foto">${im(2)}${im(1)}${im(0)}</div><div class="v-tekst" style="text-align:center"><h3>${titel}</h3><p>${w.fotos.length} ${w.fotos.length === 1 ? L('foto', 'photo') : L("foto's", 'photos')}${jaren ? ' · ' + jaren : ''}</p></div>`
    : `<div class="v-tekst">${im(0)}<div class="j">${jaren}</div><h3>${titel}</h3><p><em>${esc(w.kort)}</em></p><p>${esc(w.tekst)}</p></div>`;
}
$('#op').onclick = () => { if (bewaar()) { const t = $('#st').textContent; kies(deel, id); meld(t); } };
$('#kijk').onclick = () => {
  if (!bewaar()) return;
  const ref = deel === 'thuis' || w.weg || !id ? '' : `${deel}:${id}`, app = { tijdlijn: 'timeline', fotoarchief: 'photos', personen: 'people', kaart: 'map' }[deel];
  if (id || deel === 'thuis') kies(deel, id);
  parent.postMessage({ naar: (S.thuis?.uit || []).includes(app) ? '' : ref }, location.origin);
};
fetch('demo/manifest.json').then(r => r.json()).then(m => { man = m; kies('tijdlijn', alles('tijdlijn')[3]?.id || alles('tijdlijn')[0]?.id); });

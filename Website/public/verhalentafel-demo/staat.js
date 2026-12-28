/* What the visitor of the demo changes: colours, logo, name, and everything typed in Beheer.
   Shared by the controls (bediening.js), the table (tafel.html) and Beheer (beheer.html).
   It lives in sessionStorage: on the visitor's own computer, in this tab, gone when the tab closes.
   Nothing is ever sent anywhere. */
(function () {
  const KEY = 'verhalentafel', LANGS = ['nl', 'en', 'de', 'fr'];
  /* The Lions Alliance's own colours: canal water, laid paper, the surveyor's red ink. */
  const STD = { main: '#3c4e49', second: '#cfb27a', accent: '#9c2f22' };
  /* The demo opens as our own table. Never set = ours; emptied by the visitor ('' or null) = "uw museum" and "Uw logo". */
  const ONS = { naam: 'The Lions Alliance', logo: new URL('../images/branding/lions-mark.svg', document.currentScript.src).href };
  const naamVan = s => (s.naam ?? ONS.naam).trim(), logoVan = s => s.logo === undefined ? ONS.logo : s.logo;

  /* Only colours that are colours and pictures that are our own: a stored value can never point elsewhere. */
  const PLAATJE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/, EIGEN = /^content\/[^"'()\\<>:]+$/;
  const goedPlaatje = u => typeof u === 'string' && (PLAATJE.test(u) || EIGEN.test(u));
  function schoon(s) {
    if (!s || typeof s !== 'object') return {};
    for (const k in s.kleur || {}) if (!/^#[0-9a-f]{6}$/.test(s.kleur[k])) delete s.kleur[k];
    if (s.logo && !PLAATJE.test(s.logo)) delete s.logo;
    for (const d of Object.values(s.inhoud || {})) for (const e of [...Object.values(d.wijzig || {}), ...(d.nieuw || [])]) {
      if (e.items) e.items = e.items.filter(i => goedPlaatje(i.imagePath));
      if (e.hero && !goedPlaatje(e.hero.url)) e.hero = null;
    }
    return s;
  }
  const lees = () => { try { return schoon(JSON.parse(sessionStorage.getItem(KEY))); } catch { return {}; } };
  const bewaar = s => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };

  /* ---- colour ---- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /* a tint of `kleur` that stays light enough to read dark text on */
  const tint = (kleur, deel, licht) => { let t = deel, c; do { c = mix('#ffffff', kleur, t); t -= 0.02; } while (lum(c) < licht && t > 0); return c; };
  /* `kleur` darkened until it reads as text on `op` */
  const leesbaar = (kleur, op, eis) => { let c = kleur, t = 0; while (contrast(c, op) < eis && t < 1) c = mix(kleur, '#000000', t += 0.04); return c; };

  function kleuren(s) {
    const k = Object.assign({}, STD, s && s.kleur);
    const surface = tint(k.second, 0.3, 0.8), wash = tint(k.second, 0.5, 0.62);
    const ink = k.main === STD.main ? '#3a281c' : leesbaar(k.main, surface, 10);
    const op = c => contrast('#ffffff', c) >= contrast(ink, c) ? '#ffffff' : ink;
    const tekst = leesbaar(k.accent, wash, 4.6);
    return {
      '--main': k.main, '--on-main': op(k.main), '--main-deep': mix(k.main, '#000000', 0.22),
      '--logo-ground': contrast(k.main, '#ffffff') >= 3 ? k.main : ink,   /* behind a white logo */
      '--second': k.second, '--on-second': op(k.second),
      '--accent': k.accent, '--on-accent': op(k.accent), '--accent-text': tekst, '--accent-deep': mix(k.accent, '#000000', 0.18),
      '--surface': surface, '--surface-2': wash, '--card': mix(surface, '#ffffff', 0.55),
      '--ink': ink, '--ink-soft': mix(ink, surface, 0.2), '--ink-mute': mix(ink, surface, 0.3), '--line': mix(ink, surface, 0.62),
      /* the hub's own names */
      '--purple': tekst, '--purple-deep': tekst, '--purple-soft': mix(k.accent, surface, 0.4), '--purple-wash': wash,
      '--cream': surface, '--cream-2': wash, '--white': mix(surface, '#ffffff', 0.55),
      '--gold': k.main, '--gold-wash': wash,
      '--on-surface': ink, '--on-surface-soft': mix(ink, surface, 0.2),
    };
  }
  const zetKleuren = (s, el = document.documentElement) => Object.entries(kleuren(s)).forEach(([n, v]) => el.style.setProperty(n, v));

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---- content ----
     s.inhoud[component] = { wijzig: { id: {changed fields} }, nieuw: [whole entries] } */
  const lijst = c => c.entries || c.collection;
  const jaarVan = e => e.period ? e.period.from : e.year;
  function samen(comp, s) {
    const d = (s.inhoud || {})[comp.id] || {};
    const alles = lijst(comp).map(e => Object.assign({}, e, (d.wijzig || {})[e.id])).concat(d.nieuw || []);
    if (comp.id === 'tijdlijn') alles.sort((a, b) => (a.year ?? 1e6) - (b.year ?? 1e6));
    return alles;
  }

  /* The three globals the table's host would inject, with the visitor's changes laid over them. */
  function toepassen(manifest, product, strings, s) {
    manifest.components.forEach(c => {
      if (!lijst(c)) return;
      const zichtbaar = samen(c, s).filter(e => !e.weg);
      if (c.entries) c.entries = zichtbaar; else c.collection = zichtbaar;
    });
    const thuis = s.thuis || {}, uit = thuis.uit || [];
    product.apps = product.apps.filter(a => !uit.includes(a.id));
    product.apps.forEach(a => { a.featured = product.apps.length === 5 && a.id === product.apps[0].id; });
    LANGS.forEach(l => { strings[l]._title = strings[l]['home.title']; strings[l]._lede = strings[l]['home.lede']; });
    merk(product, strings, s);
  }
  function merk(product, strings, s) {
    const thuis = s.thuis || {}, naam = naamVan(s);
    product.brand.logo = logoVan(s);
    LANGS.forEach(l => {
      const t = strings[l];
      t['home.title'] = thuis.titel ? esc(thuis.titel) : naam ? t['home.titleNamed'].replace('{name}', () => esc(naam)) : t._title;
      t['home.lede'] = thuis.lede || t._lede;
    });
    product.brand.name = naam;
  }

  /* ---- pictures ----
     The only way in for a file. It goes nowhere: it is opened here, drawn again, and only the drawing is kept,
     so hidden data, scripts and the place a photo was taken stay behind. Judged by its first bytes, not by its name.
     SVG is refused: it is a document that can hold code, not a picture. */
  const MAX_MB = 25, MAX_PIXELS = 60e6;
  const fout = soort => Object.assign(new Error(soort), { soort });
  function kop(buf) {   /* what the file really is, and how large it says it is, before anything is decoded */
    const d = new DataView(buf), n = buf.byteLength, a = (i, l) => String.fromCharCode(...new Uint8Array(buf, i, l));
    if (n < 30) return null;
    if (d.getUint32(0) === 0x89504e47) return ['image/png', d.getUint32(16), d.getUint32(20)];
    if (a(0, 4) === 'GIF8') return ['image/gif', d.getUint16(6, true), d.getUint16(8, true)];
    if (a(0, 4) === 'RIFF' && a(8, 4) === 'WEBP') {
      const soort = a(12, 4);
      if (soort === 'VP8X') return ['image/webp', (d.getUint32(24, true) & 0xffffff) + 1, (d.getUint32(26, true) >>> 8) + 1];
      if (soort === 'VP8L') { const b = d.getUint32(21, true); return ['image/webp', (b & 0x3fff) + 1, (b >>> 14 & 0x3fff) + 1]; }
      if (soort === 'VP8 ') return ['image/webp', d.getUint16(26, true) & 0x3fff, d.getUint16(28, true) & 0x3fff];
    }
    if (d.getUint16(0) === 0xffd8) for (let i = 2; i + 9 < n;) {
      if (d.getUint8(i) !== 0xff) return null;
      const m = d.getUint8(i + 1); if (m === 0xff) { i++; continue; }
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return ['image/jpeg', d.getUint16(i + 7), d.getUint16(i + 5)];
      i += 2 + d.getUint16(i + 2);
    }
    return null;
  }
  async function afbeelding(bestand, maxB, maxH, grond) {
    if (bestand.size > MAX_MB * 1e6) throw fout('groot');
    const buf = await bestand.arrayBuffer(), k = kop(buf);
    if (!k || !k[1] || !k[2]) throw fout('soort');
    if (k[1] * k[2] > MAX_PIXELS) throw fout('groot');
    let p; try { p = await createImageBitmap(new Blob([buf], { type: k[0] })); } catch { throw fout('soort'); }
    const f = Math.min(1, maxB / p.width, maxH / p.height), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(p.width * f)); c.height = Math.max(1, Math.round(p.height * f));
    const x = c.getContext('2d'); if (grond) { x.fillStyle = grond; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(p, 0, 0, c.width, c.height); p.close(); return c;
  }
  const FOUTEN = {
    soort: ['Dit bestand kan niet als afbeelding worden geopend. Kies een PNG, JPG, WebP of GIF.', 'This file cannot be opened as a picture. Choose a PNG, JPG, WebP or GIF.'],
    groot: ['Deze afbeelding is te groot voor de demo. Kies een kleinere.', 'This picture is too large for the demo. Choose a smaller one.'],
  };
  const foutTekst = (e, taal) => (FOUTEN[e && e.soort] || FOUTEN.soort)[taal === 'en' ? 1 : 0];

  window.DEMO = { naamVan, logoVan, ACCEPT: 'image/png,image/jpeg,image/webp,image/gif', afbeelding, foutTekst, STD, LANGS, lees, bewaar, kleuren, zetKleuren, contrast, esc, lijst, samen, jaarVan, toepassen, merk, wis: () => sessionStorage.removeItem(KEY) };
  if (document.currentScript?.dataset.kleur != null) zetKleuren(lees());
})();

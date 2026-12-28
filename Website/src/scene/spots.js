// The four clickable things in the workshop: what they are, how the camera looks at them, and the paper sheet with text.
// Every text exists in Dutch (nl) and English (en); always change both.
// objects: what lights up and can be clicked · frame: what the camera frames · dir: from the object towards the camera (three.js axes)
// tag: where the paper label hangs [object, 'top' or 'bottom', shift in metres x/y/z]
export const SPOTS = [
  { id: 'table', objects: ['Table', 'Table_Screen'], frame: ['Table_Screen'], dir: [.2, .95, .66], fill: .94, tag: ['Table', 'bottom', 0, .52, .75], page: 'touchscreens',
    nl: { name: 'Verhalentafel', note: 'In gebruik bij Museum Medelo',
      text: ['Een tafel om samen omheen te staan. Het fotoarchief van het museum, een kaart van het dorp, de mensen en hun verhalen, allemaal binnen handbereik.',
        'Onze software draait sinds de opening op 20 september 2026 in Museum Medelo in Meijel, daar onder de naam Medelotapps, op een aanraaktafel en een schoolbord. De inhoud maken wij per locatie, uit het eigen archief.'], link: 'Bekijk de Verhalentafel' },
    en: { name: 'Story table', note: 'In use at Museum Medelo',
      text: ['A table to gather around. The museum’s photo archive, a map of the village, its people and their stories, all within reach of a finger.',
        'Our software has been running at Museum Medelo in Meijel, under the name Medelotapps, since the opening on 20 September 2026, on a touch table and a classroom board. We make the content for each venue from its own archive.'], link: 'See the Story table' } },
  { id: 'jan', objects: ['Jan_Box', 'Portrait_Jan', 'Jan_Webcam', 'Typewriter'], frame: ['Jan_Box', 'Portrait_Jan', 'Jan_Webcam'], dir: [.36, .16, 1], fill: .68, tag: ['Jan_Webcam', 'top', 0, .04, 0], page: 'jan-truijen',
    nl: { name: 'Pratend schilderij', note: 'Te zien in Museum Medelo',
      text: ['Bezoekers typen op een antieke typemachine een brief aan de man in het schilderij. Hij leest de brief en antwoordt hardop, in karakter, vanuit het archief van het museum.',
        '‘Brief aan Jan Truijen’ staat sinds december 2026 in Museum Medelo in Meijel. Dezelfde opstelling kan ook een ander portret tot leven brengen, op uw locatie.'], link: 'Bekijk het Pratend schilderij' },
    en: { name: 'Talking painting', note: 'On show at Museum Medelo',
      text: ['Visitors type a letter to the man in the painting on an antique typewriter. He reads it and answers out loud, in character, from the museum’s own archive.',
        '‘Brief aan Jan Truijen’ (A letter to Jan Truijen) has been at Museum Medelo in Meijel since December 2026. The same setup can bring another portrait to life, at your venue.'], link: 'See the Talking painting' } },
  { id: 'key', objects: ['Lion_Key'], frame: ['Lion_Key', 'Board_KeyHub'], dir: [.42, .62, 1], fill: .88, tag: ['Lion_Key', 'top', .1, .03, 0], page: 'puzzlequests',
    nl: { name: 'Puzzelspeurtocht', note: 'In bouw en test',
      text: ['Een wandelroute door Meijel, met een handgemaakte sleutel met leeuwenkop. Houd de sleutel bij een verborgen slot: hij reageert, en u hoort het volgende stuk van het verhaal.',
        'Geen app en geen scherm: alleen een sleutel, een boekje en het dorp. ‘Skeleton Key’ is onze eerste speurtocht. De groene printplaat ernaast is de echte elektronica die erin gaat.'], link: 'Bekijk de Puzzelspeurtocht' },
    en: { name: 'Puzzle trail', note: 'In build and testing',
      text: ['A walking route through Meijel with a hand-built key, topped by a lion’s head. Hold it near a hidden lock: the key responds, and you hear the next piece of the story.',
        'No app and no screen: just a key, a booklet and the village. ‘Skeleton Key’ is our first trail. The green board beside it is the real electronics that go inside.'], link: 'See the Puzzle trail' } },
  { id: 'boat', objects: ['Boat'], frame: ['Boat'], dir: [-.3, .34, .95], fill: .96, tag: ['Boat', 'top', 0, .05, 0], page: 'immersive',
    nl: { name: 'VR-rondvaart', note: 'Klantproject en demofilm',
      text: ['Een plek van vroeger waar u middenin staat. VRVoyage, gebouwd bij Enversed Studios, neemt passagiers op een echte Amsterdamse rondvaartboot mee terug naar de Gouden Eeuw.',
        'De Immersive World Demo is onze eigen korte 360°-film, gemaakt in Unreal Engine om te laten zien wat er nog meer mogelijk is.'], link: 'Bekijk de VR-rondvaart' },
    en: { name: 'VR canal tour', note: 'Client work and demo film',
      text: ['A place from the past, with you in the middle of it. VRVoyage, built at Enversed Studios, takes passengers on a real Amsterdam canal boat back to the Golden Age.',
        'The Immersive World Demo is our own short 360° film, made in Unreal Engine to show what else is possible.'], link: 'See the VR canal tour' } },
];
const WORDS = {
  nl: { back: 'Terug naar de werkplaats', projects: 'Projecten', other: 'Taal', swap: 'Taal: Nederlands. Schakel over naar Engels', scene: 'Een getekende werkplaats aan een Amsterdamse gracht' },
  en: { back: 'Back to the workshop', projects: 'Projects', other: 'Language', swap: 'Language: English. Switch to Dutch', scene: 'A drawn workshop beside an Amsterdam canal' },
};

// Labels, the text sheet and the small-screen menu. `go(id or null)` moves the camera, `swap()` changes the language.
export function ui(go, hover, swap) {
  const el = (tag, cls) => { const e = document.createElement(tag); e.className = cls; return e; };
  const tags = el('div', 'tags'), menu = el('nav', 'menu'), sheet = el('aside', 'sheet');
  sheet.hidden = true; sheet.tabIndex = -1; sheet.setAttribute('aria-labelledby', 'sheet-title');
  let opener = null, lang = 'nl', open = null;
  const button = (id, cls, act) => { const b = el('button', cls); b.type = 'button'; b.append(el('span', '')); b.onclick = () => act(b); b.onpointerenter = b.onfocus = () => hover(id); b.onpointerleave = b.onblur = () => hover(null); return b; };
  const pairs = SPOTS.map(s => { const act = b => { opener = b; go(s.id); }, t = button(s.id, `tag tag--${s.tag[1]}`, act), m = button(s.id, 'menu__item', act); tags.append(t); menu.append(m); return [s, t, m]; });
  const flagTag = button('flag', 'tag tag--bottom tag--lang', swap); tags.append(flagTag);
  document.getElementById('scene').append(tags, menu, sheet);
  addEventListener('keydown', e => { if (e.key === 'Escape' && open && !document.querySelector('.paper')) go(null); });
  const write = () => { const s = open, w = s[lang];
    sheet.innerHTML = `<button type="button" class="sheet__back">← ${WORDS[lang].back}</button><h2 id="sheet-title">${w.name}</h2><p class="note">${w.note}</p>${w.text.map(t => `<p>${t}</p>`).join('')}<a class="tla-btn" href="/${s.page}/${lang === 'nl' ? 'nl/' : ''}">${w.link}</a>`;
    sheet.querySelector('.sheet__back').onclick = () => go(null); };
  const left = () => Math.min(innerWidth * .56, innerWidth - 400); // where the sheet starts on a wide window
  const place = () => sheet.style.setProperty('--left', `${left()}px`); addEventListener('resize', place); place();
  return {
    tags: [...pairs.map(p => p[1]), flagTag],
    language(l) {
      lang = l; const w = WORDS[l]; document.getElementById('c').setAttribute('aria-label', w.scene); menu.setAttribute('aria-label', w.projects);
      for (const [s, t, m] of pairs) t.firstChild.textContent = m.firstChild.textContent = s[l].name;
      for (const b of [flagTag]) { b.firstChild.textContent = w.other; b.setAttribute('aria-label', w.swap); }
      if (open) write();
    },
    show(s) {
      open = s; document.body.classList.toggle('is-close', !!s);
      if (!s) { sheet.classList.remove('is-on', 'is-back'); sheet.hidden = true; if (opener?.offsetParent) opener.focus({ preventScroll: true }); opener = null; return; }
      write(); sheet.hidden = false; sheet.scrollTop = 0; void sheet.offsetWidth; sheet.classList.add('is-on'); sheet.focus({ preventScroll: true });
    },
    // part of the window the picture has to leave free: [right, bottom], 0 to 1
    covers() { return innerWidth / innerHeight < 1.1 ? [0, .52] : [1 - left() / innerWidth, 0]; },
  };
}

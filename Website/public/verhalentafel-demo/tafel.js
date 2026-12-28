  /* ------------------------------------------------------------------
     Browser bootstrap.

     On the touch table a WPF host scans the content folders and injects
     four globals before any page script runs. There is no host here, so
     this fetches the same four things off disk and injects them the same
     way, then loads the hub's own scripts in the order hub.html does.

     The hub is unmodified product code. Everything demo-specific lives
     in the JSON this fetches and in demo.css.
     ------------------------------------------------------------------ */
  (function () {
    const HUB = 'hub/';

    /* ----------------------------------------------------------------
       The corner home buttons, and the one piece of host behaviour they
       need.

       hub.js already posts {type:'immersive'} through chrome.webview
       whenever a film goes edge to edge, so the WPF host can collapse its
       two always-on-top button windows and keep a house icon out of the
       picture. Outside WebView2 that call is swallowed by a try/catch —
       which is why the demo had no corner buttons and no need for them.

       Now that it has them, the cheapest way to get the same behaviour is
       to BE the host: expose the one API hub.js expects and listen. That
       keeps hub.js untouched, which matters — it is product code, and a
       demo that forks it stops demonstrating the product.
       ---------------------------------------------------------------- */
    const homeButtons = [document.getElementById('demo-home-tr'),
                         document.getElementById('demo-home-bl')];

    homeButtons.forEach(b => b && b.addEventListener('click', () => {
      if (typeof window.goHome === 'function') window.goHome();
    }));

    /* ----------------------------------------------------------------
       Mouse drag-to-scroll on the Tijdlijn rail.

       On the table the rail is swiped with a finger, which overflow-x and
       touch-action: pan-x already handle. A mouse has no swipe, and the
       scrollbar is hidden on purpose, so without this a laptop visitor sees
       three eras and no way to the other seven.

       Delegated on the document because the rail is rebuilt on every
       navigation and language switch. Mouse only — touch keeps the native
       scroll it already has. A drag that moved never also opens the era it
       started on: the click that follows it is swallowed.
       ---------------------------------------------------------------- */
    const DRAG_THRESHOLD = 6;   // screen px before a press becomes a drag
    let drag = null;
    let swallowClickUntil = 0;

    document.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const strip = e.target.closest && e.target.closest('.timeline-strip');
      if (!strip) return;
      // The stage is CSS-scaled, and scrollLeft is in the strip's own unscaled
      // pixels, so a screen-pixel movement has to be divided by the scale.
      const scale = strip.getBoundingClientRect().width / strip.offsetWidth || 1;
      drag = { strip, x: e.clientX, left: strip.scrollLeft, scale, moved: false };
    });

    window.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < DRAG_THRESHOLD) return;
        drag.moved = true;
        drag.strip.classList.add('is-dragging');
      }
      drag.strip.scrollLeft = drag.left - dx / drag.scale;
    });

    const endDrag = () => {
      if (!drag) return;
      if (drag.moved) swallowClickUntil = performance.now() + 80;
      drag.strip.classList.remove('is-dragging');
      drag = null;
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    document.addEventListener('click', e => {
      if (performance.now() < swallowClickUntil) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);

    // The thumbnails are <img>s, and a browser drags an image out as a file.
    document.addEventListener('dragstart', e => {
      if (e.target.closest && e.target.closest('.timeline-strip')) e.preventDefault();
    });

    window.chrome = window.chrome || {};
    window.chrome.webview = window.chrome.webview || {
      postMessage(msg) {
        if (!msg || msg.type !== 'immersive') return;
        homeButtons.forEach(b => { if (b) b.hidden = !!msg.on; });
      },
    };
    const SCRIPTS = [
      'data.js', 'icons.js', 'interactive.js', 'videocontrols.js',
      'keyboard.js', 'namesearch.js', 'collection.js',
      'views/generations.js', 'views/yearwheel.js',
      'views/youtube.js', 'views/storyplayer.js',
      'views/kaartlagen.js', 'views/placemap.js', 'views/photoalbums.js',
      'hub.js',
    ];

    // One more try after a dropped request: a museum's Wi-Fi is not always steady.
    const json = (url, again = true) => fetch(url).then(r => {
      if (!r.ok) throw new Error(url + ' → ' + r.status);
      return r.json();
    }).catch(err => {
      if (!again) throw err;
      return new Promise(r => setTimeout(r, 700)).then(() => json(url, false));
    });

    function loadSequentially(list) {
      return list.reduce((chain, src) => chain.then(() => new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = HUB + src;
        s.onload = resolve;
        s.onerror = () => reject(new Error('failed to load ' + src));
        document.body.appendChild(s);
      })), Promise.resolve());
    }

    const LANGS = ['nl', 'en', 'de', 'fr'];

    Promise.all([
      json(HUB + 'product.json'),
      json('demo/manifest.json'),
      json('demo/strings.json'),
      Promise.all(LANGS.map(l => json(HUB + 'strings/' + l + '.json'))),
    ]).then(([product, manifest, overrides, base]) => {
      const strings = {};
      LANGS.forEach((lang, i) => {
        strings[lang] = Object.assign({}, base[i], overrides[lang] || {});
      });

      window.__PRODUCT__ = product;
      window.__MANIFEST__ = manifest;
      window.__STRINGS__ = strings;
      window.__FEATURES__ = [];

      // The visitor's own name, logo, colours and Beheer changes (staat.js).
      const taal = new URLSearchParams(location.search).get('lang');
      window.__LANG__ = LANGS.includes(taal) ? taal : 'nl';
      document.documentElement.lang = window.__LANG__;
      DEMO.toepassen(manifest, product, strings, DEMO.lees());

      return loadSequentially(SCRIPTS);
    }).then(() => {
      const boot = document.getElementById('demo-boot');
      if (boot) { boot.classList.add('is-done'); setTimeout(() => boot.remove(), 500); }
      document.documentElement.classList.add('demo-ready');

      // The shell calls this when a colour, the logo or the name changes.
      window.nieuweHuisstijl = () => {
        const s = DEMO.lees();
        DEMO.zetKleuren(s);
        document.documentElement.classList.toggle('logo-licht', !!s.logoLicht);
        DEMO.merk(window.__PRODUCT__, window.__STRINGS__, s);
        window.hubRefresh();
      };
      window.nieuweHuisstijl();
      // "Uw logo" in the header is an invitation: it points at the logo control instead of going home.
      document.addEventListener('click', e => {
        if (!e.target.closest('.tt-brand-empty') || parent === window) return;
        e.stopPropagation();
        parent.postMessage({ paneel: true }, location.origin);
      }, true);
      // Beheer's "Bekijk op de tafel" lands on the very thing that was edited.
      const ref = new URLSearchParams(location.search).get('ref');
      if (ref) window.openRef(ref);
    }).catch(err => {
      console.error('[demo] boot failed', err);
      const boot = document.getElementById('demo-boot');
      if (boot) boot.innerHTML = '<div class="demo-boot__text">' + (new URLSearchParams(location.search).get('lang') === 'en' ? 'The demo could not load.' : 'De demo kon niet laden.') + '<br><small>' + String(err.message || err) + '</small></div>';
    });
  })();
  

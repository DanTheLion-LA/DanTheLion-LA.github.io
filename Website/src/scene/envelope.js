// The letter's journey on the contact page. One timeline, so it can run forwards (typewriter out to the right, envelope in from
// the left, the typed page slides in from above, flap down, seal) and backwards (back to the letter).
const clamp = v => Math.max(0, Math.min(1, v)), part = (t, a, b) => clamp((t - a) / (b - a));
const inOut = k => k * k * k * (k * (6 * k - 15) + 10), out = k => 1 - (1 - k) ** 4, into = k => k * k * k;
const mix = (a, b, k) => a + (b - a) * k;
export const LENGTH = 2900;

export function envelope({ machine, form, page }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = q => form.querySelector(q);
  const card = $('.env__card'), sheet = $('.env__sheet'), seal = $('.env__seal'), from = $('.env__from'), under = $('.env__under'), shadow = $('.env__shadow'), flaps = [...form.querySelectorAll('.env__flap')];
  let m = null, raf = 0, at = 0;
  const measure = () => { const h = card.offsetHeight; m = { w: page.clientWidth, h, open: h * .53, rest: card.offsetTop, paper: sheet.offsetHeight }; };
  const flap = u => { // u: -1 open, 1 closed
    const t = 226 * u, d = `M4 5C150 ${.4 * t + 3} 288 ${.87 * t} 334 ${.975 * t}Q360 ${1.04 * t} 386 ${.975 * t}C432 ${.87 * t} 570 ${.4 * t + 3} 716 5Z`;
    for (const f of flaps) { f.querySelectorAll('path').forEach(p => p.setAttribute('d', d)); f.style.visibility = (f.dataset.side === 'shut') === (u > 0) ? 'inherit' : 'hidden'; }
    shadow.setAttribute('d', d); shadow.setAttribute('opacity', u > 0 ? .16 * u : 0);
  };
  function pose(t) {
    at = t; const a = inOut(part(t, 0, 760)), b = out(part(t, 420, 1240)), c = inOut(part(t, 1080, 1960)), d = inOut(part(t, 1900, 2350)), s = out(part(t, 2300, 2560)), up = inOut(part(t, 2180, 2820)), f = part(t, 2560, LENGTH);
    machine.style.transform = a ? `translate3d(${a * (m.w * .5 + 200)}px,0,0)` : ''; machine.style.opacity = a ? 1 - part(t, 260, 720) : '';
    card.style.transform = b < 1 || up < 1 ? `translate3d(${mix(-(m.w * .5 + 120), 0, b)}px,${mix(m.open, 0, up)}px,0)` : ''; card.style.opacity = part(t, 420, 800);
    sheet.style.transform = `translate3d(0,${mix(-(m.paper + m.open + m.rest + 60), 12, c)}px,0)`; sheet.style.visibility = t > 1060 ? 'inherit' : 'hidden';
    flap(mix(-1, 1, d)); seal.style.opacity = s; seal.style.transform = `scale(${mix(1.7, 1, s)})`; under.style.opacity = from.style.opacity = f;
  }
  function run(to, speed = 1, draw = pose, start = at) { // plays from where it is to `to`
    cancelAnimationFrame(raf); if (still) { draw(to); return Promise.resolve(); }
    return new Promise(ok => { const t0 = performance.now(), dir = Math.sign(to - start) || 1; const step = now => { const t = start + dir * Math.max(0, now - t0) * speed, done = dir > 0 ? t >= to : t <= to; draw(done ? to : t); done ? ok() : raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); });
  }
  const only = el => { for (const e of [machine, form]) { const on = !el || e === el; e.style.visibility = on ? '' : 'hidden'; e.toggleAttribute('inert', e !== el); } };
  const clear = () => { machine.style.transform = machine.style.opacity = card.style.transform = card.style.opacity = ''; };
  only(machine);
  return {
    async close(picture, sounds) { sheet.replaceChildren(picture); only(null); measure(); pose(0); sounds?.(); await run(LENGTH); only(form); },
    async open() { only(null); measure(); await run(0, 1.35, pose, LENGTH); clear(); only(machine); },
    async send() { // the envelope leaves to the right, the typewriter follows from the left
      only(null); measure(); under.style.opacity = 0; const w = m.w;
      await run(1300, 1, t => { const a = into(part(t, 0, 700)), b = out(part(t, 420, 1300)); card.style.transform = `translate3d(${a * (w * .5 + 460)}px,${-70 * a}px,0) rotate(${5 * a}deg)`; card.style.opacity = 1 - part(t, 480, 700); machine.style.transform = `translate3d(${mix(-(w * .5 + 200), 0, b)}px,0,0)`; machine.style.opacity = part(t, 420, 800); }, 0);
      at = 0; clear(); only(machine);
    },
  };
}

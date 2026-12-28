import * as THREE from 'three';

// The flag on the far bank: a slanted pole on the house front, with a cloth that waves. Dutch = Dutch texts, British = English texts.
const RED = '#a8503c', WHITE = '#e9dcbd', BLUE = '#5b6f8a'; // faded, like the washes on the old prints
function cloth(draw) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 340; const g = c.getContext('2d'); draw(g, 512, 340);
  // uneven watercolour: pale blooms and darker pools, plus a loose pen line along the edge
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { const x = rnd() * 512, y = rnd() * 340, r = 20 + rnd() * 70, d = g.createRadialGradient(x, y, 0, x, y, r), k = rnd() < .55 ? '247,236,208' : '70,48,34'; d.addColorStop(0, `rgba(${k},.13)`); d.addColorStop(.8, `rgba(${k},.07)`); d.addColorStop(1, `rgba(${k},0)`); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.strokeStyle = 'rgba(58,38,26,.75)'; g.lineWidth = 7; g.strokeRect(2, 2, 508, 336);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const dutch = (g, w, h) => [RED, WHITE, BLUE].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 3, w, h / 3 + 1); });
function british(g, w, h) {
  const line = (x0, y0, x1, y1, t, c) => { g.strokeStyle = c; g.lineWidth = t * h; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  g.fillStyle = BLUE; g.fillRect(0, 0, w, h); line(0, 0, w, h, .2, WHITE); line(0, h, w, 0, .2, WHITE);
  // the red diagonals sit off-centre: four quarters, each clipped to one side of its white diagonal
  const cx = w / 2, cy = h / 2; for (const [x, y, nx, ny] of [[0, 0, w, 0], [w, 0, w, h], [w, h, 0, h], [0, h, 0, 0]]) { g.save(); g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.lineTo(x === nx ? x : cx, x === nx ? cy : y); g.closePath(); g.clip(); line(x, y, cx, cy, .135, RED); g.restore(); }
  line(cx, 0, cx, h, .333, WHITE); line(0, cy, w, cy, .333, WHITE); line(cx, 0, cx, h, .2, RED); line(0, cy, w, cy, .2, RED); g.restore?.();
}
// no lighting: folds are flat bands of shadow with pen hatching, as in the drawings
function drawn(map, time) {
  const m = new THREE.MeshBasicMaterial({ map, color: 0xe2d6c2, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.t = time;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float t;').replace('#include <map_fragment>', `#include <map_fragment>
      float fold = cos(vMapUv.x * 9. - t * 1.7 + (1. - vMapUv.y) * 1.3) + .25 * sin(vMapUv.y * 9. + vMapUv.x * 4.);
      float shade = smoothstep(.42, .5, fold), hatch = smoothstep(.2, .45, abs(fract(vMapUv.x * 15. + vMapUv.y * 7.) - .5));
      diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.62, .55, .5), vec3(.8, .75, .69), hatch), shade);`); };
  return m;
}
export function makeFlag(at) {
  const group = new THREE.Group(), maps = { nl: cloth(dutch), en: cloth(british) }, up = new THREE.Vector3(-.74, .67, 0).normalize(), L = 3.5, H = 1.62, W = 2.45, NX = 18, NY = 10;
  const wood = new THREE.MeshBasicMaterial({ color: 0xb89a72 }), brass = new THREE.MeshBasicMaterial({ color: 0xa98a4e }), iron = new THREE.MeshBasicMaterial({ color: 0x4a3d32 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .065, L, 8), wood); pole.position.copy(up).multiplyScalar(L / 2); pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), brass); knob.position.copy(up).multiplyScalar(L + .05);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(.12, .34, .22), iron), geo = new THREE.PlaneGeometry(1, 1, NX, NY), time = { value: 0 }, mat = drawn(maps.nl, time), sheet = new THREE.Mesh(geo, mat);
  sheet.frustumCulled = false; group.add(pole, knob, foot, sheet); group.position.copy(at); group.scale.setScalar(.5);
  const fly = new THREE.Vector3(-.1, -.3, -1).normalize(), n = new THREE.Vector3().crossVectors(up, fly).normalize(), v = new THREE.Vector3(), p = geo.attributes.position;
  let lang = 'nl', next = 'nl', turn = 1, last = 0;
  const wave = (t, open) => { time.value = t; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = i / NX, s = L - .12 - H * j / NY, a = .1 * u * open;
      v.copy(up).multiplyScalar(s).addScaledVector(fly, W * u * (.05 + .95 * open)).addScaledVector(n, a * Math.sin(u * 9 - t * 1.7 + j / NY * 1.3)); v.y -= u * u * .28; p.setXYZ(j * (NX + 1) + i, v.x, v.y, v.z); }
    p.needsUpdate = true; };
  wave(0, 1);
  return { group, parts: [pole, knob, foot, sheet], sheet,
    set(l, now) { next = l; if (now) { lang = l; mat.map = maps[l]; turn = 1; } else if (l !== lang) turn = 0; },
    // furl towards the pole, change cloth, unfurl again
    move(t) { const dt = Math.min(.05, t - last); last = t; if (turn < 1) { turn = Math.min(1, turn + dt / 1.1); if (turn >= .5 && lang !== next) { lang = next; mat.map = maps[lang]; } } wave(t, .5 + .5 * Math.cos(turn * Math.PI * 2)); } };
}

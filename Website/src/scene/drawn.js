import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { SPOTS, ui } from './spots.js';
import { makeFlag } from './flag.js';

// The workshop drawing as a real 3D scene. The model comes from scene-prototype/tools/drawn/build_drawn.py; run
// `npm run scene` after a rebuild. Started and steered by src/scene/paper.js, which owns the page's address and history.
// Two passes: light + textures, and normals + depth + object id. The final shader turns the
// second one into clean brown pen lines and adds contact shading, distance haze and paper.
const canvas = document.getElementById('c');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const r = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.5, 160);
// the camera placed in Homepage_Drawn.blend (written by the build; Blender Z-up to three.js Y-up)
const CAM = await (await fetch('/scene/drawn-camera.json', { cache: 'no-cache' })).json();
const HOME = new THREE.Vector3(CAM.loc[0], CAM.loc[2], -CAM.loc[1]), YAW = CAM.rot[2], PITCH = CAM.rot[0] - Math.PI / 2;

scene.add(new THREE.HemisphereLight(0xf4f3f0, 0xb79f86, 1.75));
const sun = new THREE.DirectionalLight(0xfff3df, 2.25);
sun.position.set(-10, 23, 28); sun.target.position.set(2, 0, 0); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 95 });
scene.add(sun, sun.target);
const lamp = new THREE.PointLight(0xffd694, 7, 7, 1.6); lamp.position.set(-3.6, 2.7, 2.8); scene.add(lamp);
const lamp2 = lamp.clone(); lamp2.intensity = 4; lamp2.position.set(-6.6, 2.7, 3.2); scene.add(lamp2);

const sky = new THREE.Mesh(new THREE.PlaneGeometry(380, 190), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load('/scene/sky-wide.jpg'), depthWrite: false }));
sky.material.map.colorSpace = THREE.SRGBColorSpace; sky.material.map.wrapS = sky.material.map.wrapT = THREE.MirroredRepeatWrapping; // mirrored beyond the picture: an upright phone sees far more sky
{ const u = sky.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2 - .5, u.getY(i) * 2); }
sky.position.set(HOME.x - Math.sin(YAW) * 108, 77.5, HOME.z - Math.cos(YAW) * 108); sky.rotation.y = YAW; sky.renderOrder = -1; scene.add(sky);

// Paper grain and uneven wash, fixed to the surfaces: calculated from each object's own coordinates, never from the
// screen, so nothing crawls when the camera moves. Two sizes are cross-faded to keep the grain equally fine at any distance.
const PAPER = `float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec2 e = vec2(0., 1.);
      return mix(mix(mix(h3(i), h3(i+e.yxx), f.x), mix(h3(i+e.xyx), h3(i+e.yyx), f.x), f.y), mix(mix(h3(i+e.xxy), h3(i+e.yxy), f.x), mix(h3(i+e.xyy), h3(i+e.yyy), f.x), f.y), f.z); }
    float level(vec3 p, float cell){ float l = -log2(cell), f = floor(l); return mix(n3(p * exp2(f)), n3(p * exp2(f + 1.) + 17.), l - f); }
    float paperAt(vec3 p, float px){ return .62 * level(p, px * 1.3) + .38 * level(p, px * 70.); }`;
const pxSize = { value: .001 }; // size of one drawing pixel at a distance of 1 m
const swaps = []; // [mesh, drawn material, data material]
const dataMat = (id, map, cut) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { id: { value: id }, map: { value: map }, pxSize }, defines: id < 0 ? { SOFT: 1 } : cut ? { CUT: 1 } : map ? { LEAF: 1 } : {},
  vertexShader: 'varying vec3 n; varying float d; varying vec2 u; varying vec3 q; void main(){ q = position * length(modelMatrix[0].xyz); n = normalize(mat3(modelMatrix) * normal); u = uv; vec4 p = modelViewMatrix * vec4(position, 1.); d = -p.z; gl_Position = projectionMatrix * p; }',
  fragmentShader: `layout(location = 1) out highp vec4 grain; uniform float id, pxSize; uniform sampler2D map; varying vec3 n; varying float d; varying vec2 u; varying vec3 q;
    ${PAPER}
    void main(){
      grain = vec4(paperAt(q, d * pxSize), 0., 0., 1.);
      #ifdef LEAF
        if (texture2D(map, u).a < .5) discard; gl_FragColor = vec4(0., 0., d, -1.);
      #else
        #ifdef CUT
          if (texture2D(map, u).a < .5) discard;
        #endif
        vec3 m = normalize(n); 
        #ifdef SOFT
          m = vec3(0.); // outline only: too much relief for inner lines
        #endif
        gl_FragColor = vec4(m.x + m.y * .37, m.z - m.y * .53, d, abs(id));
      #endif
    }` });

const opt = { type: THREE.HalfFloatType };
const A = new THREE.WebGLRenderTarget(4, 4, { ...opt, samples: 4 }), B = new THREE.WebGLRenderTarget(4, 4, { ...opt, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, count: 2 });
B.textures[1].type = THREE.UnsignedByteType; B.textures[1].minFilter = B.textures[1].magFilter = THREE.LinearFilter;
const post = new THREE.ShaderMaterial({
  uniforms: { A: { value: A.texture }, B: { value: B.textures[0] }, P: { value: B.textures[1] }, pxSize, ray: { value: new THREE.Vector4() }, turn: { value: new THREE.Matrix3() }, px: { value: new THREE.Vector2() }, k: { value: 1 }, t: { value: 0 }, hot: { value: 0 }, ha: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D A, B, P; uniform vec2 px; uniform vec4 ray; uniform mat3 turn; uniform float k, t, hot, ha, pxSize; varying vec2 v;
    ${PAPER}
    float on(vec2 p){ return step(.5, hot) * (1. - step(.5, abs(floor(texture2D(B, p).w / 30.) - hot))); } // part of the pointed-at object?
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    vec4 g(vec2 p){ vec4 c = texture2D(B, p); if (c.z <= 0.) c = vec4(0., 0., 200., -2.); return c; }
    float edge(vec2 p, float w){ // depth creases, normal changes and object borders
      vec4 c = g(p); float e = 0.;
      for (int i = 0; i < 2; i++){ vec2 o = (i == 0 ? vec2(1,0) : vec2(0,1)) * px * w; vec4 a = g(p+o), b = g(p-o);
        float near = min(c.z, min(a.z, b.z)), leaf = (c.w == -1. || a.w == -1. || b.w == -1.) ? 0. : 1.;
        e = max(e, leaf * smoothstep(.006, .02, abs(a.z + b.z - 2.*c.z) / near));
        e = max(e, leaf * smoothstep(.25, .7, length(a.xy - b.xy)));
        e = max(e, leaf * .8 * step(.5, abs(a.w - b.w))); }
      return e; }
    void main(){
      vec2 s = v / px / k;                                   // drawing-size pixels
      vec2 wob = vec2(0.);                                    // only the water ripples
      vec4 c = g(v); if (c.w == 900.) wob.x += (n(vec2(s.x * .012, s.y * .22 - t * .5)) - .5) * 26. * smoothstep(60., 8., c.z);
      if (g(v + wob * px * k * .35).w != 900.) wob = vec2(0.);  // keep the banks, posts and boats sharp
      vec3 col = texture2D(A, v + wob * px * k * .35).rgb;
      float grain = c.w < -1.5 ? paperAt(turn * normalize(vec3((v * 2. - 1. + ray.zw) * ray.xy, -1.)), pxSize) : texture2D(P, v).r; bool flame = c.w == 950.;
      float ao = 0.; // contact shading
      for (int i = 0; i < 14; i++){ float a = float(i) * 2.4 + grain * 40., l = sqrt(float(i) + .5) / 3.7; vec2 o = vec2(cos(a), sin(a)) * l * min(160. * k, 520. * k / c.z * .9) * px;
        float dz = c.z - g(v + o).z; ao += smoothstep(.02, .25, dz) * smoothstep(1.4, .4, dz); }
      if (c.w > 0. && !flame) col *= 1. - .62 * ao / 14. * smoothstep(60., 20., c.z);
      col = pow(clamp(col * 1.14, 0., 1.), vec3(1./2.2));
      float L = dot(col, vec3(.3, .59, .11));
      col = mix(vec3(L), col, 1.08); if (c.w < -1.5) col = mix(col, vec3(.80, .89, .93), .3) * 1.06;
      vec3 paper = vec3(.935, .895, .81);
      float haze = c.z < 150. ? smoothstep(12., 75., c.z) * .55 : 0.; col = mix(col, paper, haze);
      // pen: one clean line, smoothed over four sub-pixel samples
      vec2 q = v; float ink = 0.;
      for (int i = 0; i < 4; i++) ink += edge(q + (vec2(i == 0 || i == 3 ? -.25 : .25, i < 2 ? -.25 : .25)) * px, .6 * k);
      if (flame) ink = 0.; ink *= .25 * .85 * mix(.88, .32, smoothstep(6., 45., c.z));
      col = mix(col, vec3(.25, .165, .11), clamp(ink, 0., 1.));
      // pointed at: a touch lighter, with a soft white glow around it
      if (ha > 0.) { float me = on(v), ring = 0.; for (int i = 0; i < 36; i++) { float a = float(i) * 2.4, l = float(i) / 35.; ring = max(ring, on(v + vec2(cos(a), sin(a)) * px * k * (1.5 + 8.5 * l)) * pow(1. - l, 1.4)); }
        col = mix(col, col * 1.13 + .035, me * ha); col = mix(col, vec3(1., .995, .97), min(1., ring * 1.15) * (1. - me) * ha); }
      // paper fibre and uneven wash
      if (!flame) col *= 1. + (grain - .5) * .17;
      col *= mix(vec3(1.), paper / .93, .35);
      gl_FragColor = vec4(col, 1.);
    }` });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), flat = new THREE.Scene().add(quad), oc = new THREE.Camera();

function size() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, 2), a = 2400 / 1344;
  r.setPixelRatio(pr); r.setSize(w, h, false); A.setSize(w * pr, h * pr); { const ss = pr < 1.5 ? 2 : 1.5; B.setSize(w * pr * ss, h * pr * ss); }
  post.uniforms.px.value.set(1 / (w * pr), 1 / (h * pr)); post.uniforms.k.value = Math.max(w / 1500, h / 840) * pr;
  // fill the window: crop the drawing's 16:9 frame, never letterbox
  const tx = 18 / CAM.lens, ty = tx / a, s = Math.min(1, (w / h) / a), t = w / h > a ? tx / (w / h) : ty;
  home.tan = t; home.sy = 2 * CAM.shift * a * (ty / t); cam.aspect = w / h;
  tall = w / h < .8; // an upright phone: a wider lens, and swiping turns from the workshop to the canal
  if (tall) { const P = PHONE; home.tan = Math.max(P.tan, P.across / cam.aspect); home.sy = P.sy; }
}
// pan: -1 = the workshop, 1 = the canal. It opens on the canal side and turns to the workshop by itself, which shows there is more to see
const PHONE = { tan: .8, across: .4, sy: .2, from: .34, to: -.36, slide: 1.2 }; let tall = false, pan = still ? -.8 : .7, panTo = -.8, swiped = false;
// ---- views: the drawing as Daniel framed it (home), and a close look at one of the four projects
const view = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), tan: 1, sx: 0, sy: 0 }), home = view(), close = view(), from = view(), now_ = view();
const copy = (a, b) => { a.p.copy(b.p); a.q.copy(b.q); a.tan = b.tan; a.sx = b.sx; a.sy = b.sy; };
const FLAG = { id: 'flag', tag: [null, 'bottom'] }, TARGETS = [...SPOTS, FLAG]; let lang = document.documentElement.lang === 'nl' ? 'nl' : 'en';
let spot = null, fly = 1, hot = null, UI = null, booted = false;
const eul = new THREE.Euler(0, 0, 0, 'YXZ'), mat = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
function homeView() {
  home.p.set(HOME.x + x * .75, HOME.y - y * .28, HOME.z);
  const d0 = Math.atan2(HOME.x - look.x, HOME.z - look.z), d1 = Math.atan2(home.p.x - look.x, home.p.z - look.z);
  home.q.setFromEuler(eul.set(PITCH, YAW + (d1 - d0) * .8, 0));
  if (tall) { const P = PHONE, a = YAW + P.from + (P.to - P.from) * (pan + 1) / 2; if (!still) pan += (panTo - pan) * (swiped ? .16 : .022); else pan = panTo; home.p.set(HOME.x + pan * P.slide, HOME.y, HOME.z); home.q.setFromEuler(eul.set(PITCH, a, 0)); }
  return home;
}
function closeView(s) { // stand just far enough away for the object to fill the part of the window the text leaves free
  const [cr, cb] = UI.covers(), c = s.box.getCenter(new THREE.Vector3()), d = new THREE.Vector3(...s.dir).normalize(), v = new THREE.Vector3(); let dist = 0;
  close.tan = .34; close.q.setFromRotationMatrix(mat.lookAt(d, v.set(0, 0, 0), UP)); const inv = close.q.clone().invert();
  for (let i = 0; i < 8; i++) { v.set(i & 1 ? s.box.max.x : s.box.min.x, i & 2 ? s.box.max.y : s.box.min.y, i & 4 ? s.box.max.z : s.box.min.z).sub(c).applyQuaternion(inv);
    dist = Math.max(dist, v.z + Math.abs(v.x) / (close.tan * cam.aspect * (1 - cr) * s.fill), v.z + Math.abs(v.y) / (close.tan * (1 - cb) * s.fill)); }
  close.p.copy(c).addScaledVector(d, dist).add(v.set(x * .04 * dist, -y * .025 * dist, 0).applyQuaternion(close.q)); close.sx = cr; close.sy = -cb; return close;
}
let before = 0;
function place(ms) {
  const dt = Math.min(.05, (ms - before) / 1000); before = ms; fly = still ? 1 : Math.min(1, fly + dt / 1.7);
  const to = spot ? closeView(spot) : homeView(), e = fly * fly * fly * (fly * (fly * 6 - 15) + 10);
  if (fly >= 1) copy(now_, to); else { now_.p.lerpVectors(from.p, to.p, e); now_.q.slerpQuaternions(from.q, to.q, e); for (const n of ['tan', 'sx', 'sy']) now_[n] = from[n] + (to[n] - from[n]) * e; }
  cam.position.copy(now_.p); cam.quaternion.copy(now_.q); cam.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(now_.tan)); cam.updateProjectionMatrix();
  cam.projectionMatrix.elements[8] = now_.sx; cam.projectionMatrix.elements[9] = now_.sy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
  { const u = post.uniforms, t = now_.tan; pxSize.value = 2 * t * u.px.value.y * u.k.value; u.ray.value.set(t * cam.aspect, t, now_.sx, now_.sy); u.turn.value.setFromMatrix4(cam.matrixWorld); }
  const h = spot ? null : hot, u = post.uniforms; if (h) u.hot.value = TARGETS.indexOf(h) + 1; u.ha.value += ((h ? 1 : 0) - u.ha.value) * (still ? 1 : .18); if (u.ha.value < .01) u.ha.value = 0;
  canvas.classList.toggle('can-click', !!h);
  if (!spot) TARGETS.forEach((s, i) => { const v = tv.copy(s.anchor).project(cam), t = UI.tags[i], w = t.offsetWidth, px = Math.min(innerWidth - w / 2 - 8, Math.max(w / 2 + 8, (v.x * .5 + .5) * innerWidth)), py = (.5 - v.y * .5) * innerHeight;
    t.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, ${s.tag[1] === 'top' ? '-100%' : '0'})`; t.classList.toggle('is-hot', h === s); });
}
const tv = new THREE.Vector3(), ray = new THREE.Raycaster();
function pick(e) {
  if (spot || fly < 1) return null;
  ray.setFromCamera(tv2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); let best = null, bd = 1e9;
  for (const s of TARGETS) if (ray.ray.intersectBox(s.hit, tv)) { const d = tv.distanceTo(cam.position); if (d < bd) { bd = d; best = s; } }
  return best;
}
const tv2 = new THREE.Vector2();
function show(id) { const s = SPOTS.find(q => q.id === id) || null; if (s === spot) return; copy(from, now_); fly = booted ? 0 : 1; hot = null; spot = s; UI.show(s); }
// every project has its own address (#jan), so links and the browser's back button work
function go(id) { if (id) history.pushState({ in: 1 }, '', '#' + id); else if (history.state?.in) return history.back(); else history.replaceState(null, '', location.pathname + location.search); show(id); }
export function language(l, first) { lang = l; FLAG.flag?.set(l, first || still); UI?.language(l); }
const swap = () => dispatchEvent(new CustomEvent('scene-language', { detail: lang === 'nl' ? 'en' : 'nl' }));
export { show };
// no drawing while a page covers the scene
let paused = false, covered = false; export function pause(v) { paused = v; }
addEventListener('scroll', () => { covered = scrollY > innerHeight * .98; }, { passive: true });
function spots(by) {
  UI = ui(go, id => { hot = TARGETS.find(s => s.id === id) || null; }, swap);
  language(lang, true);
  FLAG.flag.group.updateMatrixWorld(true); const fb = new THREE.Box3().setFromObject(FLAG.flag.sheet); FLAG.hit = new THREE.Box3().setFromObject(FLAG.flag.group).expandByScalar(.25); FLAG.anchor = fb.getCenter(new THREE.Vector3()); FLAG.anchor.y = fb.min.y - .04;
  const box = names => names.reduce((b, n) => b.union(new THREE.Box3().setFromObject(by(n))), new THREE.Box3());
  for (const s of SPOTS) { s.box = box(s.frame); s.hit = box(s.objects).expandByScalar(.05); const [n, side, dx, dy, dz] = s.tag, b = box([n]); s.anchor = b.getCenter(new THREE.Vector3()); s.anchor.y = side === 'top' ? b.max.y : b.min.y; s.anchor.add(tv.set(dx, dy, dz)); }
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') hot = pick(e); }); canvas.addEventListener('pointerleave', () => { hot = null; });
  canvas.addEventListener('click', e => { if (dragged) { dragged = false; return; } if (spot) { if (fly >= 1) go(null); } else { const s = pick(e); if (s === FLAG) swap(); else if (s) go(s.id); } });
  show(location.hash.slice(1)); place(0); booted = true;
}
let tx = 0, ty = 0, x = 0, y = 0, dragged = false;
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; });
{ // swipe sideways on a phone (up and down still scrolls the page)
  let id = null, x0 = 0, p0 = 0; canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', e => { if (tall && !spot) { id = e.pointerId; x0 = e.clientX; p0 = pan; } });
  addEventListener('pointermove', e => { if (e.pointerId !== id || !tall) return; const d = (e.clientX - x0) / innerWidth; if (Math.abs(d) > .03) { if (!swiped) dispatchEvent(new Event('scene-swipe')); swiped = true; dragged = Math.abs(d) > .03; panTo = Math.max(-1, Math.min(1, p0 - d * 1.9)); } });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === id) id = null; });
}
const look = new THREE.Vector3(-2.6, 1.8, 3.2); // the point the camera keeps turning around
addEventListener('resize', size); size();
// things that glow: [object name, light colour, strength, reach, halo size, pulse(t)]
const glows = [];
const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, 'rgba(255,255,255,.75)'); d.addColorStop(.3, 'rgba(255,255,255,.25)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
function glow(o, color, power, reach, size, pulse) {
  const p = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()), l = new THREE.PointLight(color, power, reach, 1.6); l.position.copy(p); l.position.z += .28; scene.add(l);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.copy(p); s.position.z += .2; s.scale.setScalar(size); s.layers.set(1); scene.add(s);
  const mats = []; o.traverse(m => m.isMesh && mats.push(m.material)); glows.push(t => { const a = pulse(t); l.intensity = power * a; s.material.opacity = .55 * a; for (const m of mats) m.emissiveIntensity = a; });
}
// every candle on the chandelier is its own small light, flickering on its own; they hang on the chandelier and sway with it
const FLAME = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.12, .55) });
function candles(o) {
  o.updateWorldMatrix(true, true); const c = o.worldToLocal(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3())), every = tall ? 2 : 1; // half the lights on a phone
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) * Math.PI / 4, at = new THREE.Vector3(c.x + .56 * Math.cos(a), c.y, c.z + .56 * Math.sin(a));
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: 0xffc56a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.copy(at); s.scale.setScalar(.42); s.layers.set(1); o.add(s);
    const l = i % every ? null : new THREE.PointLight(0xffb45e, 1, 5, 1.6); if (l) { l.position.copy(at); l.position.y += .06; o.add(l); }
    glows.push(t => { const f = .9 + .07 * Math.sin(t * (6.3 + i * .57) + i * 2.1) + .06 * Math.sin(t * (11.2 + i * .83) + i * 4.7); if (l) l.intensity = .55 * every * f; s.material.opacity = .8 * f; });
  }
}
function frame(now) {
  if (paused || (covered && booted)) return;
  for (const g of glows) g(still ? 0 : now / 1000);
  if (!still) { stroll(now / 1000); for (const m of movers) m(now / 1000); }
  if (!still) post.uniforms.t.value = now / 1000;
  if (!still) { x += (tx - x) * .05; y += (ty - y) * .05; }
  place(now);
  r.setRenderTarget(A); r.render(scene, cam);
  for (const [m, , d] of swaps) m.material = d; sky.visible = false; cam.layers.disable(1); const sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
  r.setRenderTarget(B); r.setClearColor(0, 0); r.render(scene, cam);
  for (const [m, a] of swaps) m.material = a; sky.visible = true; cam.layers.enable(1); r.shadowMap.autoUpdate = sm;
  r.setRenderTarget(null); r.render(flat, oc);
}
// people cut from the archive drawings: flat cardboard puppets that stroll along the far quay and flip round to walk back
// [picture, height, lane x, from, to (metres along the canal, towards the bridge), speed, way the drawing looks: 1 = right, lane on the bridge]
// with a bridge lane they walk on past the corner, over the bridge and back again
const CAST = [['barrow', 1.7, 11.45, -1.6, 7, .42, 1], ['maids', 1.62, 10.45, 1.6, 0, .4, 1, 11.75], ['mother', 1.66, 11.2, 5.5, 0, .36, -1, 12.75], ['gents', 1.75, 11.3, -1.2, 1.2, .26, 1],
  ['boy', 1.5, 10.42, 4.2, 0, .55, 1, 12.2], ['cane', 1.72, 11.4, 7, 0, .38, 1, 12.5], ['dog2', .55, 10.4, -1.5, 5, .75, 1], ['fatherson', 1.74, 10.5, .2, .4, 0, -1], ['carriage', 2.5, 11.72, -12, 34, 1.1, -1]];
const deck = x => .015 + .74 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - .9) / 9.05))) ** 1.15; // top of the bridge, as in build_drawn.py
function stand(w, up, roll) { // w.y = metres walked: along the quay, and past the corner across the bridge
  let px = w.x, py = w.y, base = w.base;
  if (w.over) { const R = 1, d = w.y - w.over, t = THREE.MathUtils.clamp((d + R) / (2 * R), 0, 1); // rounded corner
    if (d > R) { py = w.over; px = w.x - d; } else if (d > -R) { px = w.x - R * t * t; py = w.over - R * (1 - t) * (1 - t); }
    base += (-.12 - w.base) * t * t * (3 - 2 * t); }
  w.g.rotation.set(0, base + w.rot, roll); w.g.position.set(px, deck(px) - .015 + up, -py);
}
const walkers = [];
async function people() {
  const asp = await (await fetch('/scene/figures/figures.json')).json(), tl = new THREE.TextureLoader(); let id = 700;
  await Promise.all(CAST.map(async ([k, h, x, a, to, v, face, over], n) => {
    const b = over ? over + x + .7 : to; // the far side of the bridge
    const map = await tl.loadAsync(`/scene/figures/${k}.webp`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const g = new THREE.Group(), geo = new THREE.PlaneGeometry(h * asp[k], h).translate(0, h / 2, 0), d = dataMat(id++, map, true), T = .035;
    const pic = new THREE.MeshBasicMaterial({ map, alphaTest: .5, side: THREE.DoubleSide, color: 0xf2ece0 }), card = new THREE.MeshBasicMaterial({ alphaMap: null, map, alphaTest: .5, side: THREE.DoubleSide });
    card.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.rgb = vec3(.50, .38, .25);'); };
    for (let i = 0; i <= 8; i++) { const o = new THREE.Mesh(geo, i % 8 ? card : pic); o.position.z = T * (i / 4 - 1); g.add(o); swaps.push([o, o.material, d]); } // front, cardboard edge, back
    const y = a + (b - a) * ((n * .37 + (over ? .2 : 0)) % 1); scene.add(g);
    walkers.push({ g, x, over, a, b, v, face, y, dir: n % 2 ? 1 : -1, wait: 0, turn: null, ph: n * 1.7, base: k === 'carriage' ? -Math.PI / 2 + .1 : -Math.PI / 2 + .42, roll: k === 'carriage' ? .004 : .03 });
  }));
  for (const w of walkers) { w.rot = w.want = w.dir * w.face < 0 ? 0 : Math.PI; stand(w, 0, 0); }
}
let last = 0;
function stroll(t) {
  const dt = Math.min(.05, t - last); last = t;
  for (const w of walkers) {
    if (!w.v) { w.g.rotation.z = Math.sin(t * .9 + w.ph) * .008; continue; }
    if (w.wait > 0) w.wait -= dt;
    else if (Math.abs(w.want - w.rot) > .001) { const s = Math.min(1, dt * 5); w.rot += (w.want - w.rot) * s; if (Math.abs(w.want - w.rot) < .02) w.rot = w.want; }
    else { w.y += w.dir * w.v * dt; w.ph += dt * w.v * 13;
      if (w.y > w.b || w.y < w.a) { w.y = Math.min(w.b, Math.max(w.a, w.y)); w.dir *= -1; w.want += Math.PI; w.wait = w.v > 1 ? 9 : 1 + (Math.sin(t * 7.3 + w.x) + 1) * 2.5; } }
    stand(w, Math.abs(Math.sin(w.ph)) * w.roll * .7, Math.sin(w.ph) * w.roll);
  }
}
// paper gulls: a flat body and two hinged wings, gliding in wide loops with short bursts of flapping
const movers = [];
function birds() {
  const shape = pts => new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2);
  const body = shape([[.34, 0], [.27, .045], [.1, .07], [-.12, .055], [-.3, .02], [-.42, .07], [-.42, -.07], [-.3, -.02], [-.12, -.055], [.1, -.07], [.27, -.045]]);
  const wing = shape([[.13, 0], [.15, .28], [.05, .5], [-.03, .5], [-.09, .28], [-.13, 0]]), tip = shape([[.05, 0], [-.06, .3], [-.16, .47], [-.1, .2], [-.03, 0]]);
  const white = new THREE.MeshBasicMaterial({ color: 0xe9e2d0, side: THREE.DoubleSide }), grey = new THREE.MeshBasicMaterial({ color: 0x5f564b, side: THREE.DoubleSide });
  // centre x, height, z, loop radii, speed, size, phase
  [[17, 12.4, -20, 12, 8, .17, 1.7, 0], [17, 13.1, -21, 12, 8, .17, 1.6, .28], [17, 11.8, -20, 12.5, 8.5, .17, 1.6, .5], [15, 13.9, -24, 10, 7, -.2, 1.5, 2.6], [5.5, 6.6, -4, 4.2, 7, .3, .95, 1.2], [5.5, 7.3, -5, 4.6, 7.5, .3, .95, 1.65]].forEach(([cx, cy, cz, rx, rz, v, sz, ph], n) => {
    const b = new THREE.Group(), d = dataMat(740 + n, null), add = (geo, mat, to) => { const o = new THREE.Mesh(geo, mat); to.add(o); swaps.push([o, mat, d]); return o; };
    add(body, white, b); const wings = [1, -1].map(s => { const w = new THREE.Group(), t = new THREE.Group(); w.scale.z = s; add(wing, white, w); t.position.z = -.5; add(tip, grey, t); w.add(t); b.add(w); return [w, t]; });
    b.scale.setScalar(sz * .3); scene.add(b);
    movers.push(t => { const a = t * v + ph, up = Math.sin(a * 2.3 + n) * .5; b.position.set(cx + Math.cos(a) * rx, cy + up, cz + Math.sin(a) * rz);
      const dx = -Math.sin(a) * rx * v, dz = Math.cos(a) * rz * v; b.rotation.set(0, Math.atan2(-dz, dx), 0, 'YXZ'); b.rotateX(v > 0 ? .3 : -.3);
      const beat = THREE.MathUtils.smoothstep(Math.sin(t * .7 + n * 1.9), -.2, .4), f = Math.sin(t * 7.5 + n) * beat; for (const [w, q] of wings) { const s = w.scale.z; w.rotation.x = s * (.16 + f * .55); q.rotation.x = -.22 + Math.sin(t * 7.5 + n - .9) * beat * .4; } });
  });
}
const draco = new DRACOLoader().setDecoderPath('/scene/draco/');
new GLTFLoader().setDRACOLoader(draco).load('/scene/drawn.glb', async ({ scene: g }) => {
  // ids 30-149 belong to the four clickable projects and the flag (30 each), everything else starts at 180
  const by = n => g.getObjectByName(n), own = new Map(), next = [0, 30, 60, 90, 120]; SPOTS.forEach((s, i) => s.objects.forEach(n => by(n).traverse(o => own.set(o, i + 1))));
  let id = 180; const ids = new Map(), cache = new Map();
  g.traverse(o => {
    if (!o.isMesh) return;
    const src = o.material, nm = src.name.slice(2), leaf = nm === 'leaves', key = o.parent.name + nm;
    if (!cache.has(nm)) {
      src.map.anisotropy = 16;
      cache.set(nm, nm === 'table_screen' ? new THREE.MeshBasicMaterial({ map: src.map, color: 0xf6ecd8 }) : nm === 'water' ? new THREE.MeshBasicMaterial({ map: src.map, transparent: true, opacity: .58, color: 0xe4e6de }) : nm === 'glass' ? new THREE.MeshBasicMaterial({ color: 0xffe9b8 })
        : nm === 'candle' ? new THREE.MeshBasicMaterial({ map: src.map, color: 0xffd9a0 }) : new THREE.MeshLambertMaterial({ map: src.map, side: THREE.DoubleSide, alphaTest: leaf ? .4 : 0, alphaToCoverage: leaf, vertexColors: leaf, color: leaf ? 0xd6d8b4 : nm === 'globe_map' ? 0xd8cdb4 : 0xffffff, emissive: nm === 'sail' ? 0x4a4438 : nm === 'crystal' ? 0x2f7f92 : 0x000000 }));
    }
    const m = cache.get(nm);
    if (!ids.has(key)) ids.set(key, own.has(o) ? next[own.get(o)]++ : id++);
    // light the crown as one round volume, card by card
    if (leaf) { const p = o.geometry.attributes.position, nn = o.geometry.attributes.normal, bb = new THREE.Box3().setFromBufferAttribute(p), c = bb.getCenter(new THREE.Vector3()), e = bb.getSize(new THREE.Vector3()), t = new THREE.Vector3();
      const ar = new Float32Array(p.count * 3), tint = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 4) { t.set(0, 0, 0); for (let j = 0; j < 4; j++) t.add(new THREE.Vector3().fromBufferAttribute(p, i + j)); t.multiplyScalar(.25).sub(c).divide(e); t.y += .12; t.normalize(); for (let j = 0; j < 4; j++) { t.toArray(ar, (i + j) * 3); tint.fill(.62 + .62 * (Math.sin(i * 12.9) * 43758.5 % 1 + 1) % 1, (i + j) * 3, (i + j) * 3 + 3); } }
      o.geometry.setAttribute('normal', new THREE.BufferAttribute(ar, 3)); o.geometry.setAttribute('color', new THREE.BufferAttribute(tint, 3)); }
    const flame = o.name.startsWith('Chandelier_Flames') || o.parent.name === 'Chandelier_Flames';
    o.material = flame ? FLAME : m; o.castShadow = nm !== 'water' && nm !== 'glass' && !flame; o.receiveShadow = !leaf;
    swaps.push([o, o.material, dataMat(flame ? 950 : nm === 'water' ? 900 : nm === 'bronze' ? -ids.get(key) : ids.get(key), leaf ? src.map : null)]);
  });
  scene.add(g);
  glow(by('Crystal'), 0x7fe3ff, 2.4, 2.1, 1.15, t => .78 + .42 * Math.sin(t * 1.5)); // slow breathing
  candles(by('Chandelier_Flames'));
  glow(by('Shelf_Lantern_Candle'), 0xffa648, 1.1, 1.5, .6, t => .9 + .07 * Math.sin(t * 9.1) + .06 * Math.sin(t * 14.7 + 1.));
  // reflections: the houses, bridge, boat and trees again, upside down below the water surface
  const mir = new THREE.Group(); mir.scale.y = -1; mir.position.y = -1.0;
  for (const o of g.children) if (/^(House_[RES]|Bridge|Boat|Barge|Tree|Quay)/.test(o.name)) mir.add(o.clone());
  const under = [new THREE.Plane(new THREE.Vector3(0, -1, 0), -.5)], cm = new Map(); r.localClippingEnabled = true; // nothing of the mirror image above the water
  mir.traverse(o => { if (o.isMesh) { if (!cm.has(o.material)) { const m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; m.clippingPlanes = under; cm.set(o.material, m); } o.material = cm.get(o.material); o.castShadow = o.receiveShadow = false; o.layers.set(1); } }); scene.add(mir); cam.layers.enable(1);
  sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; // nothing moves, so draw the shadows once
  // small life in the room, and birds over the canal
  const turn = (n, f) => { const o = by(n); if (o) movers.push(t => f(o, t)); };
  turn('Windmill_Sails', (o, t) => { o.rotation.z = -t * .9; });
  turn('Globe_Ball', (o, t) => { o.rotation.y = t * .16; });
  turn('Votive_Ship', (o, t) => { o.rotation.z = Math.sin(t * .55) * .016; o.rotation.y = Math.sin(t * .23) * .07; });
  for (const n of ['Chandelier', 'Chandelier_Flames']) turn(n, (o, t) => { o.rotation.z = Math.sin(t * .8) * .008; o.rotation.x = Math.sin(t * .63 + 1) * .006; });
  // the boats ride the water a little; their reflections do the same, and the mooring ropes follow the rowing boat
  const bob = (n, up, roll, pitch, v, ph, also) => { const os = [by(n), mir.getObjectByName(n)], b0 = os[0].position.y; movers.push(t => { const h = up * (Math.sin(t * v + ph) + .35 * Math.sin(t * v * 1.7 + ph)), z = roll * Math.sin(t * v * .8 + ph + 1), x = pitch * Math.sin(t * v * .63 + ph);
    for (const o of os) { o.position.y = b0 + h; o.rotation.z = z; o.rotation.x = x; } also?.(h, x); }); };
  const ropes = []; by('Mooring_Ropes').traverse(o => { if (o.isMesh) ropes.push([o.geometry.attributes.position, o.geometry.attributes.position.clone()]); });
  const mid = by('Boat').position.z;
  bob('Boat', .032, .028, .007, 1.15, 0, (h, pitch) => { for (const [p, p0] of ropes) { for (let i = 0; i < p.count; i++) { const w = THREE.MathUtils.smoothstep(p0.getX(i), .7, 1.9); p.setY(i, p0.getY(i) + w * (h - pitch * (p0.getZ(i) - mid))); } p.needsUpdate = true; } });
  bob('Barge', .05, .022, .008, .8, 2);
  birds();
  const flag = FLAG.flag = makeFlag(new THREE.Vector3(12.12, 3.71, -4.54)); scene.add(flag.group); flag.parts.forEach((o, i) => swaps.push([o, o.material, dataMat(150 + i, null)])); movers.push(t => flag.move(t));
  if (still) for (const m of movers) m(9);   // reduced motion: a frozen moment
  await people(); spots(by);
  r.setAnimationLoop(frame); requestAnimationFrame(() => requestAnimationFrame(() => { canvas.parentElement.classList.add('is-live'); window.__ready = true; }));
});

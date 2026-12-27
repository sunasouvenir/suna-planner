// 정원 한 병: 놀이 진행, 손가락 조작, 유리병에 담기, 설계도
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const S = { screen: 'title', tab: 'land', tool: null, items: [], met: [], unl: [], nid: 1, sel: null, cm: 12, name: '', mute: false, seen: {}, night: false };
const KEY = 'suna-garden-1';
if (calm) U.uSway.value = 0;

/* ---------- 재료 칸 ---------- */
const BRUSH = {
  up: { n: '언덕 올리기' }, down: { n: '낮추기' }, flat: { n: '고르게' },
  white: { n: '흰 모래', p: PAINT.white }, blue: { n: '파란 모래', p: PAINT.blue }, pebble: { n: '잔돌', p: PAINT.pebble }, soil: { n: '흙으로', p: PAINT.soil },
  silk: { n: '비단이끼', p: PAINT.silk }, cushion: { n: '가는흰털이끼', p: PAINT.cushion }, pine: { n: '솔이끼', p: PAINT.pine }, frost: { n: '서리이끼', p: PAINT.frost }, peel: { n: '걷어내기', p: PAINT.soil }
};
const of = c => Object.keys(KIND).filter(k => KIND[k].cat === c);
const TABS = { land: ['땅', () => ['up', 'down', 'flat', 'white', 'blue', 'pebble', 'soil']], moss: ['이끼', () => ['silk', 'cushion', 'pine', 'frost', 'peel']], plant: ['식물', () => of('plant')], deco: ['돌·소품', () => [...S.unl, ...of('deco')]] };
const ICON = {
  up: '<path d="M2 20c4 0 5-9 10-9s6 9 10 9M12 7V2M9 4.500L12 2l3 2.500"/>', down: '<path d="M2 14c4 0 5 6 10 6s6-6 10-6M12 3v10M9 10l3 3 3-3"/>', flat: '<path d="M2 18h20M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3"/>',
  soil: '<path d="M3 19h18M6 19c0-6 3-9 6-9s6 3 6 9M9 15h.01M13 13h.01M14 17h.01"/>', peel: '<path d="M3 20h18M7 20c0-4 2-6 5-6M12 14c5 0 8-3 8-8-5 0-8 3-8 8zM12 14c-4 0-6-2-6-6 4 0 6 2 6 6z"/>'
};
const thumbs = {};
function makeThumbs() {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(28, 1, .1, 60), D = 168, L = new THREE.DirectionalLight('#fff4dd', 3); L.position.set(3, 6, 5); s.add(new THREE.HemisphereLight('#f2fbff', '#a8b98a', 2), L);
  renderer.setPixelRatio(1); renderer.setSize(D, D, false); renderer.shadowMap.enabled = false;
  const shoot = (k, obj, back = .02) => { s.add(obj); const b = new THREE.Box3().setFromObject(obj), m = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2; c.position.copy(m).add(new THREE.Vector3(.42, .5, 1).normalize().multiplyScalar(r / Math.sin(.244) * (KIND[k]?.cat === 'plant' ? .68 : .84))); c.lookAt(m); c.updateMatrixWorld(); renderer.setClearColor(0, 0); renderer.render(s, c); const v = document.createElement('canvas'); v.width = v.height = D; v.getContext('2d').drawImage(canvas, 0, 0); thumbs[k] = v.toDataURL(); s.remove(obj); };
  for (const k in KIND) shoot(k, guestParts(k, new THREE.Mesh(geoOf(k), MAT.thing)));
  const mound = (top, tuft, n) => { const g = new THREE.Group(), G = new Geo(), R = rng(8); G.ball(0, 0, 0, 1, '#6b4c39', { sy: .3 }); G.ball(0, .06, 0, .97, top, { sy: .3 }); g.add(new THREE.Mesh(G.done(), MAT.thing)); if (tuft) for (let i = 0; i < n; i++) { const a = i * 2.4, r = .92 * Math.sqrt((i + .5) / n), m = new THREE.Mesh(geoOf(tuft, i % 3), MAT.thing); m.position.set(Math.cos(a) * r, .06 + .29 * Math.sqrt(1 - r * r) - .02, Math.sin(a) * r); m.rotation.y = R() * 6; m.scale.setScalar(.75); g.add(m); } return g; };
  shoot('silk', mound('#749a4c', 'm1', 40)); shoot('cushion', mound('#8eac6c', 'm2', 13)); shoot('pine', mound('#52763c', 'm3', 26)); shoot('frost', mound('#80946a', 'm4', 42)); shoot('white', mound('#f3e8d0')); shoot('blue', mound('#70bed6')); shoot('pebble', mound('#968c7c', 'm7', 44));
  renderer.shadowMap.enabled = true;
}
function guestParts(k, mesh) {
  if (k !== 'butterfly' && k !== 'lamp') return mesh; const g = new THREE.Group(); g.add(mesh);
  if (k === 'lamp') { const b = new THREE.Mesh(PR.box, MAT.glow); b.scale.set(.36, .36, .36); b.position.y = 1.27; g.add(b); return g; }
  const w = [-1, 1].map(s => { const m = new THREE.Mesh(geoOf('wing'), MAT.thing); m.scale.x = s; m.rotation.z = s * .55; g.add(m); return m; }); g.userData.wings = w; g.scale.setScalar(1.25); return g;
}
function drawTabs() {
  $('tabs').innerHTML = Object.entries(TABS).map(([k, [n]]) => `<button role="tab" data-tab="${k}" aria-selected="${S.tab === k}">${n}</button>`).join('');
  $('cards').firstElementChild.innerHTML = TABS[S.tab][1]().map(k => `<button class="card" data-k="${k}" aria-pressed="${S.tool === k}">${thumbs[k] ? `<img src="${thumbs[k]}" alt="">` : `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`}${(KIND[k] || BRUSH[k]).n}</button>`).join('');
  $('hand').setAttribute('aria-pressed', S.tool === 'hand'); $('mist').setAttribute('aria-pressed', S.tool === 'mist');
}
function setTool(k) { S.tool = k; if (k !== 'hand') select(null); drawTabs(); coach(); }

/* ---------- 심은 것들 ---------- */
const M3 = new Map(); // id → { it, g, pop }
const dropTex = pano(64, 64, g => { g.fillStyle = '#4fb4e0'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 6); g.bezierCurveTo(46, 24, 52, 32, 52, 41); g.arc(32, 41, 20, 0, Math.PI); g.bezierCurveTo(12, 32, 18, 24, 32, 6); g.fill(); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.beginPath(); g.arc(32, 41, 11, Math.PI * .55, Math.PI * .95); g.stroke(); });
const dropMat = new THREE.SpriteMaterial({ map: dropTex, depthTest: false });
const full = it => it.s * (.5 + .5 * it.g);
function show(it, pop) {
  const mesh = new THREE.Mesh(geoOf(it.k, it.id % 3), MAT.thing); mesh.castShadow = mesh.receiveShadow = true; const g = new THREE.Group(), body = guestParts(it.k, mesh); g.add(body); itemsG.add(g);
  const e = { it, g, body, pop: pop && !calm ? 0 : 1, seed: it.id * 1.7 };
  if (KIND[it.k].cat === 'plant' && it.g < 1) { e.drop = new THREE.Sprite(dropMat); e.drop.renderOrder = 20; itemsG.add(e.drop); }
  M3.set(it.id, e); return e;
}
function hide(id) { const e = M3.get(id); if (!e) return; itemsG.remove(e.g); if (e.drop) itemsG.remove(e.drop); M3.delete(id); }
function add(k, x, z, o = {}) { const it = { id: S.nid++, k, x, z, r: Math.random() * TAU, s: 1, g: KIND[k].cat === 'plant' ? .1 : 1, ...o }; S.items.push(it); show(it, o.pop !== 0); delete it.pop; dirty(); return it; }
function remove(id) { S.items = S.items.filter(i => i.id !== id); hide(id); if (S.sel === id) select(null); dirty(); }
function reshow() { for (const id of [...M3.keys()]) hide(id); S.items.forEach(i => show(i)); }
function select(id) { S.sel = id; $('pill').hidden = !id; }
function liveItems(dt, t) {
  let L = 0; for (const l of lampLights) l.intensity = 0;
  for (const e of M3.values()) {
    const { it, g, body } = e, K = KIND[it.k], y = heightAt(it.x, it.z); if (e.pop < 1) e.pop = Math.min(1, e.pop + dt * 2.4);
    const q = e.pop, b = q < 1 ? 1 + Math.pow(2, -9 * q) * Math.sin((q * 9 - .75) * 2.1) * -1 : 1, s = full(it) * b; g.position.set(it.x, y - (K.sink || 0) * it.s, it.z); g.rotation.y = it.r; g.scale.setScalar(Math.max(.001, s));
    if (e.drop) { if (it.g >= 1) { itemsG.remove(e.drop); e.drop = null; } else { e.drop.visible = S.screen === 'garden'; e.drop.position.set(it.x, y + K.h * s + .55 + Math.sin(t * 3 + e.seed) * .06, it.z); e.drop.scale.setScalar(.55); } }
    if (it.k === 'lamp' && L < 2) { const l = lampLights[L++]; l.position.set(it.x, y + 1.3 * s, it.z); l.intensity = nightK * 8; }
    if (calm) { if (it.k === 'butterfly') body.position.y = 1.3; continue; }
    const T = t + e.seed;
    if (it.k === 'butterfly') { body.position.set(Math.cos(T * .8) * .5, 1.35 + Math.sin(T * 1.7) * .22, Math.sin(T * .8) * .5); body.rotation.y = -T * .8; const f = .25 + Math.abs(Math.sin(T * 7)) * .95; body.userData.wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * f); }
    else if (it.k === 'snail') { body.position.x = Math.sin(T * .35) * .22; body.scale.x = 1 + Math.sin(T * 1.6) * .05; }
    else if (it.k === 'rabbit' || it.k === 'frog' || it.k === 'bird') { const c = (T * (it.k === 'bird' ? .8 : .45)) % 1, j = c < .22 ? Math.sin(c / .22 * Math.PI) : 0; body.position.y = j * (it.k === 'frog' ? .5 : .28); body.scale.y = 1 + j * .1 + Math.sin(T * 2.4) * .015; body.rotation.y = Math.sin(T * .3) * .5; }
    else if (it.k === 'bear') { body.rotation.z = Math.sin(T * 1.2) * .04; body.scale.y = 1 + Math.sin(T * 1.9) * .012; }
  }
}

/* ---------- 알갱이 효과 ---------- */
const PM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: .85 }), 260), parts = []; PM.frustumCulled = false; PM.count = 0; PM.setColorAt(0, col('#fff')); scene.add(PM);
function puff(x, y, z, color, n, o = {}) { if (calm) return; for (let i = 0; i < n && parts.length < 260; i++) { const a = Math.random() * TAU, v = (o.v || 1.4) * (.4 + Math.random()); parts.push({ x: x + (Math.random() - .5) * (o.w || .2), y, z: z + (Math.random() - .5) * (o.w || .2), vx: Math.cos(a) * v * (o.sp ?? 1), vy: o.vy ?? 1.6 + Math.random() * 1.6, vz: Math.sin(a) * v * (o.sp ?? 1), g: o.g ?? 6, l: 1, d: o.d || 1.7, s: (o.s || .07) * (.6 + Math.random() * .8), c: Array.isArray(color) ? color[i % color.length] : color }); } }
function liveParts(dt) { let n = 0; for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.l -= dt * p.d; if (p.l <= 0) { parts.splice(i, 1); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; _o.position.set(p.x, p.y, p.z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(p.s * Math.min(1, p.l * 3)); _o.updateMatrix(); PM.setMatrixAt(n, _o.matrix); PM.setColorAt(n++, col(p.c)); } PM.count = n; PM.instanceMatrix.needsUpdate = true; PM.instanceColor.needsUpdate = true; }
const flies = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff0a0' }), 14); flies.frustumCulled = false; scene.add(flies);
function liveFlies(t) { flies.visible = nightK > .3 && !calm; if (!flies.visible) return; for (let i = 0; i < 14; i++) { const a = t * (.12 + i % 5 * .05) + i * 2.4, r = 1 + (i * 1.7) % 3.2; _o.position.set(Math.cos(a) * r, 1.6 + (i * .9) % 3.6 + Math.sin(t * .8 + i) * .4, Math.sin(a) * r); _o.rotation.set(0, 0, 0); _o.scale.setScalar(.35 + .65 * Math.abs(Math.sin(t * 1.1 + i * 1.9))); _o.updateMatrix(); flies.setMatrixAt(i, _o.matrix); } flies.instanceMatrix.needsUpdate = true; }

/* ---------- 소리 ---------- */
let ac; const wake = () => { if (!ac) try { ac = new (window.AudioContext || webkitAudioContext)(); } catch { } if (ac && ac.state === 'suspended') ac.resume(); };
function note(f, d = .3, v = .12, w = 'sine', at = 0, to) { if (!ac || S.mute) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = w; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .03); }
const SC = [523, 587, 659, 784, 880, 1047, 1175]; let ni = 0;
const plink = () => { note(SC[ni = (ni + 1 + (Math.random() * 3 | 0)) % 7], .4, .1, 'triangle'); note(170, .12, .14, 'sine', 0, 80); };
const chord = () => [523, 659, 784, 1047].forEach((f, i) => note(f, .7, .1, 'triangle', i * .09));
let hissT = 0; function hiss(d = .18, v = .05, f = 3800) { if (!ac || S.mute || performance.now() < hissT) return; hissT = performance.now() + d * 600; const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), D = b.getChannelData(0); for (let i = 0; i < n; i++) D[i] = (Math.random() * 2 - 1) * Math.sin(i / n * Math.PI); const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); q.type = 'bandpass'; q.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(q).connect(g).connect(ac.destination); s.start(); }

/* ---------- 붓 ---------- */
let cX, cZ, cA, area = 1;
function cells() { cX = new Float32Array(P * P); cZ = new Float32Array(P * P); cA = new Float32Array(P * P); area = 0; const at = (i, j) => toWorld(i / P * 2 - 1, j / P * 2 - 1); for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) { const q = j * P + i, [x, z] = at(i + .5, j + .5), a = at(i, j), b = at(i + 1, j), c = at(i, j + 1); cX[q] = x; cZ[q] = z; cA[q] = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); area += cA[q]; } }
function dab(x, z, p, r = .62) {
  let i0 = P, i1 = -1, j0 = P, j1 = -1;
  for (let q = 0; q < P * P; q++) { const d = Math.hypot(cX[q] - x, cZ[q] - z); if (d < r * (.86 + hash(q, 3) * .22) && W.paint[q] !== p) { W.paint[q] = p; const i = q % P, j = q / P | 0; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); } }
  if (i1 < 0) return false; const k = T / P; drawLand(Math.max(0, (i0 - 3) * k), Math.max(0, (j0 - 3) * k), Math.min(T, (i1 + 4) * k), Math.min(T, (j1 + 4) * k)); tuftBusy = true; return true;
}
function mold(x, z, how, amt, r = 2.1) {
  const H = W.H; let avg = 0, n = 0; const near = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const [a, b] = toWorld(i / N * 2 - 1, j / N * 2 - 1), d = Math.hypot(a - x, b - z); if (d < r) { const q = j * (N + 1) + i; near.push([q, .5 + .5 * Math.cos(d / r * Math.PI)]); avg += H[q]; n++; } }
  avg /= n || 1; for (const [q, f] of near) H[q] = clamp(how === 'flat' ? mix(H[q], avg, f * Math.min(1, amt * 3)) : H[q] + (how === 'up' ? 1 : -1) * f * amt, -.5, 2.3);
}
const line = (pts, p, r) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .2); for (let k = 0; k <= n; k++) dab(mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), p, r); } };

/* ---------- 새 정원과 본보기 ---------- */
function shapeUp(shape) { W.shape = shape; W.vessel = shape === 'round' ? 'jar' : 'cube'; cells(); buildSpots(); buildLogs(); $('bottleText').textContent = shape === 'round' ? '유리병에 담기' : '유리 상자에 담기'; }
function fresh(shape) {
  W.H.fill(0); W.paint.fill(0); S.items = []; S.met = []; reshow(); select(null); shapeUp(shape);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const [x, z] = toWorld(i / N * 2 - 1, j / N * 2 - 1); W.H[j * (N + 1) + i] = vnoise(x * .9 + 20, z * .9 + 7) * .22 + clamp(-z / 5, 0, 1) * .12; }
  refresh();
}
function refresh() { drawLand(); buildLand(); growTufts(1, true); }
function sample() {
  fresh('round'); mold(-1.9, -2.5, 'up', 1.6, 3.2); mold(2.2, -2.6, 'up', 1, 2.8); mold(-3.6, .6, 'up', .5, 2); refresh();
  W.paint.fill(PAINT.silk); drawLand(); dab(3, .1, PAINT.cushion, 1.3); dab(-3.3, 1.9, PAINT.cushion, 1); dab(-.4, -4, PAINT.pine, 1.5); dab(3, -3.4, PAINT.pine, 1.1);
  line([[5, 1.5], [3.2, 1.7], [2, 2.6], [1.5, 3.7], [1.8, 5]], PAINT.pebble, .85); line([[5, 1.5], [3.2, 1.7], [2, 2.6], [1.5, 3.7], [1.8, 5]], PAINT.blue, .52); line([[-.7, 5], [-.4, 3.2], [-1.1, 1.8], [-1.6, .3], [-1.7, -.7]], PAINT.white, .5);
  const I = (k, x, z, r, s = 1) => add(k, x, z, { r, s, g: 1, pop: 0 });
  I('house', -1.9, -1.9, .25, 1.05); I('palm', 2, -2.9, .4, .98); I('sanho', -3.7, -1.5, 1); I('syng', .3, -3.2, 2, 1); I('fitP', -3.1, 1.2, .5, 1.05); I('fitW', -3.7, 2.7, 1.5, .85); I('masak', 3.8, -.9, 2.4, 1.05); I('sela', .5, -1.2, 0, .95); I('pepe', 1.7, .2, 0, .95); I('fitP', .7, .9, 2, .8); I('bean', 3.6, 3, 1, .8); I('rock', 3.1, .5, .4, .9); I('lamp', -.3, .3, .3, .9); I('shroom', -4, .2, .4, .8); I('bridge', 2.5, 2.2, .9, .8); I('rabbit', -1.9, 3.7, .3, .8); I('bear', .3, 3.5, .15, .85); I('butterfly', -2.4, 1.6, 0, 1);
  refresh();
}

/* ---------- 되돌리기와 저장 ---------- */
const past = [];
const snap = () => { past.push({ H: W.H.slice(), p: W.paint.slice(), i: JSON.stringify(S.items), m: [...S.met] }); if (past.length > 30) past.shift(); $('undo').disabled = false; };
function undo() { const u = past.pop(); if (!u) return; W.H.set(u.H); W.paint.set(u.p); S.items = JSON.parse(u.i); S.met = u.m; select(null); reshow(); drawLand(); buildLand(); tuftBusy = true; dirty(); $('undo').disabled = !past.length; note(420, .15, .08, 'sine', 0, 260); }
const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let saveT; const dirty = () => { statT = 0; clearTimeout(saveT); saveT = setTimeout(save, 500); };
function save() { if (S.screen === 'title' || S.screen === 'moving') return; try { localStorage.setItem(KEY, JSON.stringify({ v: 1, shape: W.shape, vessel: W.vessel, h: b64(Uint8Array.from(W.H, h => Math.round((h + .6) * 78))), p: b64(W.paint), items: S.items.map(({ id, k, x, z, r, s, g }) => ({ id, k, x: +x.toFixed(3), z: +z.toFixed(3), r: +r.toFixed(2), s: +s.toFixed(2), g: +g.toFixed(2) })), met: S.met, unl: S.unl, cm: S.cm, name: S.name, mute: S.mute, seen: S.seen, screen: S.screen })); } catch { } }
function stored() { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 ? d : null; } catch { return null; } }
function load(d) {
  shapeUp(d.shape === 'square' ? 'square' : 'round'); if ((W.shape === 'round' ? ['jar', 'bowl'] : ['cube', 'tank']).includes(d.vessel)) W.vessel = d.vessel;
  const h = un64(d.h), p = un64(d.p); for (let i = 0; i < W.H.length; i++) W.H[i] = (h[i] || 0) / 78 - .6; W.paint.set(p.subarray(0, P * P));
  S.items = d.items.filter(i => KIND[i.k]); S.nid = Math.max(0, ...S.items.map(i => i.id)) + 1; S.met = d.met || []; reshow(); refresh();
}
function keep(d) { if (!d) return; S.unl = (d.unl || []).filter(k => KIND[k]); S.cm = d.cm || 12; S.name = d.name || ''; S.mute = !!d.mute; S.seen = d.seen || {}; }

/* ---------- 손님 ---------- */
let stat = {}, statT = 0;
function count() {
  const c = new Float32Array(8); for (let q = 0; q < P * P; q++) c[W.paint[q]] += cA[q]; const pc = [...c].map(v => v / area), grown = S.items.filter(i => KIND[i.k].cat === 'plant' && i.g >= .98), num = f => grown.filter(i => f(KIND[i.k])).length;
  let lo = 9, hi = -9; for (const h of W.H) { lo = Math.min(lo, h); hi = Math.max(hi, h); }
  stat = { pc, moss: pc[1] + pc[2] + pc[3] + pc[4], path: pc[5] + pc[7], blue: pc[6], kinds: new Set(grown.map(i => i.k)).size, plants: S.items.filter(i => KIND[i.k].cat === 'plant').length, dry: S.items.filter(i => i.g < .98).length, pink: num(k => k.pink), wet: num(k => k.wet), tall: num(k => k.tall), house: S.items.some(i => i.k === 'house') ? 1 : 0, hill: hi - lo };
}
const GUEST = {
  snail: ['이끼를 정원의 4분의 1쯤 덮어 주면 기어 와요.', s => s.moss / .25], butterfly: ['분홍 피토니아나 오색마삭줄이 세 포기 자라면 날아와요.', s => s.pink / 3],
  frog: ['파란 모래로 물길을 내고, 셀라기넬라나 콩짜개덩굴을 키워 주세요.', s => (Math.min(1, s.blue / .05) + Math.min(1, s.wet)) / 2], rabbit: ['작은 집을 놓고 흰 모래나 잔돌로 길을 내 주세요.', s => (s.house + Math.min(1, s.path / .05)) / 2],
  bird: ['키 큰 테이블야자, 산호수, 싱고니움이 세 그루 자라면 앉으러 와요.', s => s.tall / 3], bear: ['식물 다섯 가지가 자라고 다른 손님이 셋 오면, 공방의 리본 곰이 구경하러 와요.', s => (Math.min(1, s.kinds / 5) + Math.min(1, S.met.filter(k => k !== 'bear').length / 3)) / 2]
};
function spot(ok, rad) { let best = null, bd = -1; for (let i = 0; i < 700; i++) { const [x, z] = toWorld(Math.random() * 2 - 1, Math.random() * 2 - 1); if (!inside(x, z, rad)) continue; let d = 3; for (const it of S.items) d = Math.min(d, Math.hypot(it.x - x, it.z - z) - KIND[it.k].rad * .8 * it.s); d += ok(x, z, W.paint[paintIdx(x, z)]); if (d > bd) { bd = d; best = [x, z]; } } return best || [0, 2]; }
const near = (f, x, z) => { let d = 9; for (const i of S.items) if (f(KIND[i.k], i.k)) d = Math.min(d, Math.hypot(i.x - x, i.z - z)); return -d; };
const SPOT = { snail: (x, z, p) => isMoss(p) ? 2 : 0, butterfly: (x, z) => near(k => k.pink, x, z), frog: (x, z, p) => p === 6 ? 3 : 0, rabbit: (x, z, p) => (p === 5 || p === 7 ? 1.5 : 0) + near((k, n) => n === 'house', x, z) * .5, bird: (x, z) => near(k => k.tall, x, z) * .6, bear: (x, z) => z * .7 - Math.abs(x) * .3 };
let guestAt = 0;
function greet(t) {
  if (S.screen !== 'garden' || stroke || t < guestAt) return;
  for (const k in GUEST) if (!S.met.includes(k) && GUEST[k][1](stat) >= 1) {
    S.met.push(k); const fresh = !S.unl.includes(k); if (fresh) S.unl.push(k); const [x, z] = spot(SPOT[k], .6); add(k, x, z, { r: Math.atan2(camera.position.x - x, camera.position.z - z) * .6, s: .9 });
    puff(x, heightAt(x, z) + .5, z, ['#fff', '#ffd766', '#ff9db8'], 26, { v: 2 }); chord(); toast(josa(KIND[k].n, '이', '가') + ' 놀러 왔어요', k, 3200); guestAt = t + 3.4; if (S.tab === 'deco') drawTabs(); badge(); return;
  }
}
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c % 28 ? a : b); };
function badge() { $('guestCount').textContent = `손님 ${S.met.length}/6`; $('guestIcon').src = thumbs[S.met[S.met.length - 1] || 'snail']; $('sound').querySelector('.on').style.display = S.mute ? 'none' : ''; $('sound').querySelector('.off').style.display = S.mute ? '' : 'none'; $('sound').setAttribute('aria-label', S.mute ? '소리 켜기' : '소리 끄기'); }
function guestSheet() { count(); $('guestList').innerHTML = Object.keys(GUEST).map(k => { const m = S.met.includes(k), p = m ? 1 : clamp(GUEST[k][1](stat), 0, .99); return `<div class="guest ${m ? '' : 'no'}"><img src="${thumbs[k]}" alt=""><div><h3>${m ? KIND[k].n : '아직 못 만난 손님'}</h3><p>${m ? '정원에 놀러 왔어요.' : GUEST[k][0]}</p>${m ? '' : `<div class="bar"><i style="width:${Math.round(p * 100)}%"></i></div>`}</div></div>`; }).join(''); $('guests').showModal(); }

/* ---------- 말풍선 ---------- */
let toastT; function toast(s, k, ms = 2200) { const e = $('toast'), i = e.firstElementChild; i.hidden = !k; if (k) i.src = thumbs[k]; e.lastElementChild.textContent = s; e.classList.add('on'); $('coach').style.opacity = 0; clearTimeout(toastT); toastT = setTimeout(() => { e.classList.remove('on'); $('coach').style.opacity = 1; }, ms); }
function coach() {
  const e = $('coach'), g = S.seen; let s = '';
  if (S.screen === 'garden') {
    if (S.tool === 'hand') s = S.sel ? '끌어서 옮기거나 단추로 바꿔 보세요' : '옮길 것을 톡 눌러 고르세요';
    else if (S.tool === 'mist') s = stat.dry ? '물방울이 뜬 식물 위를 문질러 주세요' : '모두 촉촉해요';
    else if (!g.hill) s = '땅을 문질러 언덕을 만들어요. 앞은 낮게, 뒤는 높게';
    else if (!g.moss) s = '이끼 칸에서 하나 골라 땅에 문질러 보세요';
    else if (!g.plant) s = '식물 칸에서 골라 심을 자리를 톡 누르세요';
    else if (stat.plants >= 3 && stat.dry && !g.water) s = '물주기로 식물을 키워 주세요';
    else if (!g.guest && stat.plants > 3) s = '왼쪽 위 손님 단추를 누르면 누가 올지 볼 수 있어요';
  }
  if (e.textContent !== s) e.textContent = s; e.hidden = !s;
}

/* ---------- 손가락과 마우스 ---------- */
const ray = new THREE.Raycaster(), ptr = new Map(), v2 = new THREE.Vector2(); let stroke = null, orbit = null, pinch = null, hover = null;
const aim = (x, y) => { const r = canvas.getBoundingClientRect(); v2.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); ray.setFromCamera(v2, camera); return ray.ray; };
function hit(x, y) { const { origin: o, direction: d } = aim(x, y); if (d.y > -.02) return null; let t0 = (3 - o.y) / d.y, t1 = (-.55 - o.y) / d.y, pt = t0; for (let i = 0; i <= 70; i++) { const t = mix(t0, t1, i / 70), a = o.x + d.x * t, b = o.z + d.z * t; if (inside(a, b) && o.y + d.y * t <= heightAt(a, b)) { let lo = pt, hi = t; for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2, p = o.x + d.x * m, q = o.z + d.z * m; if (inside(p, q) && o.y + d.y * m <= heightAt(p, q)) hi = m; else lo = m; } return { x: o.x + d.x * hi, z: o.z + d.z * hi }; } pt = t; } return null; }
const A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), C3 = new THREE.Vector3();
function pick(x, y) { const r = aim(x, y); let best = null, bd = 1e9; for (const { it } of M3.values()) { const K = KIND[it.k], s = full(it), h = heightAt(it.x, it.z); A3.set(it.x, h + .1, it.z); B3.set(it.x, h + K.h * s, it.z); const q = Math.sqrt(r.distanceSqToSegment(A3, B3, C3)), R = Math.max(.38, K.rad * s * .62); if (q < R) { const d = C3.distanceTo(r.origin) + q * 2; if (d < bd) { bd = d; best = it; } } } return best; }
const placing = () => KIND[S.tool], brushing = () => BRUSH[S.tool] || S.tool === 'mist';
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  wake(); canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); cam.goal = null;
  if (ptr.size === 2) { if (stroke) { if (stroke.moved < 24) { undo(); } stroke = null; } orbit = null; const [a, b] = [...ptr.values()]; pinch = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; return; }
  if (ptr.size > 2) return;
  const o = orbit = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, tap: true };
  if (S.screen !== 'garden' || e.button === 2) { o.tap = false; return; }
  const h = hit(e.clientX, e.clientY);
  if (brushing() && h) { orbit = null; snap(); stroke = { ...h, px: e.clientX, py: e.clientY, moved: 0, mode: S.tool }; hover = h; return; }
  if (S.tool === 'hand') { const it = pick(e.clientX, e.clientY); if (it) { orbit = null; select(it.id); snap(); stroke = { mode: 'move', it, px: e.clientX, py: e.clientY, moved: 0, ox: h ? it.x - h.x : 0, oz: h ? it.z - h.z : 0 }; coach(); } }
});
canvas.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) { if (S.screen === 'garden' && e.pointerType === 'mouse') hover = hit(e.clientX, e.clientY); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (pinch && ptr.size === 2) { const [a, b] = [...ptr.values()], n = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; turn(n.x - pinch.x, n.y - pinch.y); cam.d = clamp(cam.d * pinch.d / Math.max(20, n.d), cam.minD, cam.maxD); pinch = n; return; }
  if (stroke) {
    stroke.moved += Math.hypot(dx, dy); const h = hit(e.clientX, e.clientY); if (!h) return; hover = h;
    if (stroke.mode === 'move') { if (stroke.moved > 6) { const K = KIND[stroke.it.k];[stroke.it.x, stroke.it.z] = clampIn(h.x + stroke.ox, h.z + stroke.oz, K.rad * .45 * stroke.it.s); } } else { stroke.x = h.x; stroke.z = h.z; paintNow(true); } return;
  }
  if (orbit) { if (Math.hypot(e.clientX - orbit.sx, e.clientY - orbit.sy) > 8) orbit.tap = false; if (!orbit.tap) turn(dx, dy); }
});
function turn(dx, dy) { cam.th -= dx * .0062; cam.ph = clamp(cam.ph - dy * .005, .12, S.screen === 'garden' ? 1.4 : 1.52); S.spin = 0; }
const up = e => {
  if (!ptr.delete(e.pointerId)) return; if (ptr.size < 2) pinch = null;
  if (stroke) { if (stroke.mode === 'move' && stroke.moved <= 6) { past.pop(); $('undo').disabled = !past.length; } else { if (stroke.mode === 'move') { plink(); puff(stroke.it.x, heightAt(stroke.it.x, stroke.it.z) + .1, stroke.it.z, '#8f6d53', 8); } dirty(); } const m = stroke.mode; if (BRUSH[m]) { if (m === 'up' || m === 'down') S.seen.hill = 1; if (isMoss(BRUSH[m].p)) S.seen.moss = S.seen.hill = 1; } stroke = null; count(); coach(); }
  else if (orbit && orbit.tap && e.type === 'pointerup' && S.screen === 'garden') tap(e.clientX, e.clientY);
  if (!ptr.size) orbit = null; if (e.pointerType !== 'mouse') hover = null;
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { if (!ptr.size) hover = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); cam.goal = null; cam.d = clamp(cam.d * Math.exp(e.deltaY * .0011), cam.minD, cam.maxD); }, { passive: false });
function tap(x, y) {
  if (S.tool === 'hand' || !S.tool) { const it = pick(x, y); if (it) { setTool('hand'); select(it.id); } else select(null); return coach(); }
  const k = S.tool, K = KIND[k], h = hit(x, y); if (!K || !h) return; const [a, b] = clampIn(h.x, h.z, K.rad * .55);
  if (S.items.length >= 70) return toast('정원이 가득 찼어요. 조금 덜어 내 볼까요?');
  if (K.cat === 'plant' && S.items.some(i => KIND[i.k].cat === 'plant' && Math.hypot(i.x - a, i.z - b) < .7)) { note(240, .12, .08); return toast('너무 가까워요. 조금 떨어뜨려 심어 주세요'); }
  snap(); add(k, a, b, { s: .9 + Math.random() * .15, r: K.cat === 'plant' ? Math.random() * TAU : cam.th }); puff(a, heightAt(a, b) + .1, b, ['#8f6d53', '#6b4c39', '#a5876b'], 14); plink(); if (K.cat === 'plant') S.seen.plant = S.seen.moss = S.seen.hill = 1; count(); coach();
}
function paintNow(moved) {
  if (!stroke) return; const m = stroke.mode, B = BRUSH[m]; if (!B || B.p === undefined) return; let x0 = stroke.lx ?? stroke.x, z0 = stroke.lz ?? stroke.z; const n = Math.max(1, Math.ceil(Math.hypot(stroke.x - x0, stroke.z - z0) / .25)); let any = false; for (let i = 1; i <= n; i++) any = dab(mix(x0, stroke.x, i / n), mix(z0, stroke.z, i / n), B.p, B.p === 0 ? .7 : .6) || any; stroke.lx = stroke.x; stroke.lz = stroke.z; if (any) { hiss(.14, .035, B.p >= 5 ? 5200 : 2200); if (isMoss(B.p) && Math.random() < .3) puff(stroke.x, heightAt(stroke.x, stroke.z) + .1, stroke.z, ['#9ccf6a', '#77b34d'], 2, { s: .05 }); }
}
function liveStroke(dt) {
  if (!stroke || stroke.mode === 'move') return; const m = stroke.mode, { x, z } = stroke;
  if (m === 'mist') { const y = heightAt(x, z); hiss(.22, .06, 4600); puff(x, y + 2.6, z, ['#d9f3ff', '#9fdcf5', '#fff'], 4, { w: 1.7, sp: .15, vy: -1.5, g: 7, s: .05, d: 1.5 }); for (const it of S.items) if (it.g < 1 && Math.hypot(it.x - x, it.z - z) < 1.35) { it.g = Math.min(1, it.g + dt * 1.5); if (it.g >= 1) { S.seen.water = 1; plink(); puff(it.x, heightAt(it.x, it.z) + KIND[it.k].h * .7, it.z, ['#fff', '#c9f0a0', '#ffe48a'], 12, { v: 1.2, s: .06 }); } } }
  else if (m === 'up' || m === 'down' || m === 'flat') { mold(x, z, m, dt * 1.15); buildLand(); tuftBusy = true; hiss(.2, .04, 700); }
  else paintNow();
}
const ringG = new THREE.BufferGeometry(); ringG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 3), 3)); const ringM = new THREE.LineLoop(ringG, new THREE.LineBasicMaterial({ color: '#fff', depthTest: false, transparent: true })); ringM.renderOrder = 15; ringM.frustumCulled = false; scene.add(ringM);
function liveRing() {
  let c = null, r = .6; const it = S.sel && S.items.find(i => i.id === S.sel); if (it) { c = it; r = KIND[it.k].rad * full(it) * .95; } else if (hover && S.tool && S.tool !== 'hand') { c = hover; r = placing() ? KIND[S.tool].rad * .9 : S.tool === 'mist' ? 1.3 : BRUSH[S.tool].p === undefined ? 1.2 : .62; }
  ringM.visible = S.screen === 'garden' && !!c; if (!ringM.visible) return; ringM.material.color.set(it ? '#ff5c8d' : '#ffffff'); const a = ringG.attributes.position; for (let i = 0; i < 64; i++) { const [x, z] = clampIn(c.x + Math.cos(i / 64 * TAU) * r, c.z + Math.sin(i / 64 * TAU) * r, 0); a.setXYZ(i, x, heightAt(x, z) + .07, z); } a.needsUpdate = true;
  if (it) { A3.set(it.x, heightAt(it.x, it.z) + KIND[it.k].h * full(it) + .5, it.z).project(camera); const e = $('pill'), w = e.offsetWidth; e.style.transform = `translate(${clamp((A3.x + 1) / 2 * view.w - w / 2, 8, view.w - w - 8)}px,${clamp((1 - A3.y) / 2 * view.h - 62, 126, view.h - 90)}px)`; }
}

/* ---------- 유리병에 담기 ---------- */
const tw = []; let fast = false;
const tween = (d, fn, ease = t => t * t * (3 - 2 * t)) => new Promise(ok => tw.push({ t: 0, d, fn, ease, ok }));
function liveTweens(dt) { for (let i = tw.length - 1; i >= 0; i--) { const a = tw[i]; a.t = fast ? 1 : Math.min(1, a.t + dt / a.d); a.fn(a.ease(a.t)); if (a.t >= 1) { tw.splice(i, 1); a.ok(); } } }
const say = s => $('say').firstElementChild.textContent = s;
const drop = t => { const n = 7.56, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; };
function pose(w) { cam.goal = w; if (calm) { Object.assign(cam, w); cam.goal = null; } }
const jarPose = () => { const c = W.vessel === 'jar' || W.vessel === 'cube'; return { th: cam.th, ph: 1.28, d: fitD(W.shape === 'square' ? 7.7 : 6.9, c ? 7.3 : 6.4), tx: 0, ty: c ? (W.vessel === 'jar' ? 2.4 : 1.7) : 1.2, tz: 0 }; };
const gardenPose = () => ({ th: cam.th, ph: .98, d: fitD(W.shape === 'square' ? 6.9 : 6.1, 6), tx: 0, ty: .4, tz: 0 });
const wall = on => { U.uWall.value = on ? { jar: 1, cube: 2, tank: 2, bowl: 3 }[W.vessel] : 0; };
async function bottle() {
  document.fonts?.load('24px Jua', '정원을 담을 준비를 해요하이드로볼을 깔아 물이 고일 자리를 만들어요마사토를 얇게 덮어요꾸민 그대로 내려앉아요유리를 씌워요뿌리고 뚜껑닫아요촉촉하게').catch(() => { });
  count(); if (!S.items.length && stat.moss < .05) return toast('이끼나 식물을 먼저 심어 주세요');
  select(null); setTool(null); go('moving'); fast = calm; $('say').hidden = false; $('say').querySelector('button').hidden = false; say('정원을 담을 준비를 해요'); $('fog').classList.add('on'); hiss(.9, .08); await tween(.8, () => { });
  buildSkirt(); buildLayers(); buildGlass(); pourLayers(0, 0); setPlace('table'); logs.visible = false; garden.position.y = 9.5; glassG.visible = false; layersG.visible = true; lid.visible = false;
  view.pad = 120; const p = jarPose(); Object.assign(cam, { ...p, th: .55, ph: 1.12, d: p.d * 1.12, ty: 1.2, goal: null }); $('fog').classList.remove('on'); await tween(.4, () => { });
  say('하이드로볼을 깔아 물이 고일 자리를 만들어요'); let k = 0; await tween(2.1, t => { pourLayers(t, 0); if (t > k) { k += .09; note(300 + Math.random() * 260, .07, .05, 'triangle'); } }, t => t);
  say('마사토를 얇게 덮어요'); hiss(.8, .06, 5200); await tween(1.6, t => pourLayers(1, t), t => t);
  say('꾸민 정원이 그대로 내려앉아요'); await tween(1.7, t => { garden.position.y = 9.5 * (1 - t); cam.th = .55 - t * .25; }, drop); note(120, .3, .2, 'sine', 0, 60);
  say('유리를 씌워요'); glassG.visible = true; await tween(1.6, t => { glassG.position.y = 14 * (1 - t); if (t > .75) wall(true); }); wall(true); note(1568, 1.2, .07); note(2349, 1.4, .05, 'sine', .05);
  say(lidded(W.vessel) ? '물을 뿌리고 뚜껑을 닫아요' : '물을 뿌려 촉촉하게 해요');
  const G0 = S.items.map(i => i.g); await tween(1.5, t => { if (Math.random() < .7) puff(0, 6, 0, ['#d9f3ff', '#9fdcf5', '#fff'], 5, { w: 7, sp: .1, vy: -1, g: 5, s: .06, d: .9 }); hiss(.25, .05, 4600); S.items.forEach((i, q) => i.g = Math.max(i.g, mix(G0[q], 1, t))); }, t => t);
  S.items.forEach(i => i.g = 1); if (lidded(W.vessel)) { lid.visible = true; await tween(.9, t => lid.position.y = 6 * (1 - t), drop); note(190, .2, .16, 'sine', 0, 90); }
  fast = false; $('say').hidden = true; chord(); enterJar(true); puff(0, 5, 0, ['#ffd766', '#ff9db8', '#fff', '#c9f0a0'], 60, { w: 8, v: 3, s: .09, d: .8, g: 3 });
}
function enterJar(done) {
  go('jar'); if (!done) { buildSkirt(); buildLayers(); buildGlass(); lid.position.y = glassG.position.y = garden.position.y = 0; lid.visible = true; }
  S.items.forEach(i => i.g = 1); setPlace('table'); logs.visible = false; layersG.visible = glassG.visible = true; wall(true); drawVessels(); measure(); S.spin = calm ? 0 : .12; pose(jarPose()); dirty();
}
function drawVessels() { $('vessels').innerHTML = (W.shape === 'round' ? [['jar', '뚜껑 유리병'], ['bowl', '열린 유리볼']] : [['cube', '투명 큐브'], ['tank', '열린 상자']]).map(([k, n]) => `<button data-v="${k}" aria-pressed="${W.vessel === k}">${n}</button>`).join(''); }
function enterGarden() {
  go('garden'); night(0); setPlace('meadow'); meadow.position.y = garden.position.y = 0; logs.visible = true; glassG.visible = layersG.visible = false; wall(false); measure(); S.spin = 0; if (!S.tool) setTool('up'); drawTabs(); count(); coach(); badge(); pose({ ...gardenPose(), th: clamp(Math.atan2(Math.sin(cam.th), Math.cos(cam.th)), -.16, .16) });
}
function go(s) { S.screen = s; $('title').hidden = s !== 'title'; $('top').hidden = $('dock').hidden = s !== 'garden'; $('jar').hidden = s !== 'jar'; if (s !== 'garden') { $('coach').hidden = true; hover = null; stroke = null; } }
function measure() { resize(); view.pad = S.screen === 'garden' ? $('tray').offsetHeight + 40 : S.screen === 'jar' ? $('jar').offsetHeight : S.screen === 'title' && !sideways() ? $('title').firstElementChild.offsetHeight + 30 : 0; }
function night(k, slow) { S.night = !!k; const a = nightK; $('light').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === k)); if (slow && !calm) tween(.9, t => setNight(mix(a, k, t))); else setNight(k); }

/* ---------- 설계도 ---------- */
const mapCam = new THREE.OrthographicCamera(-6, 6, 6, -6, 1, 60); mapCam.position.set(0, 30, 0); mapCam.up.set(0, 0, -1); mapCam.lookAt(0, 0, 0);
function still(w, h, c, prep, undoPrep) { prep(); const a = U.uSway.value; U.uSway.value = 0; renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.render(scene, c); const v = document.createElement('canvas'); v.width = w; v.height = h; v.getContext('2d').drawImage(canvas, 0, 0); U.uSway.value = a; undoPrep(); return v; }
function topShot(D) { const k = nightK, pl = [layersG.visible, glassG.visible]; return still(D, D, mapCam, () => { setNight(0); setPlace('paper'); layersG.visible = glassG.visible = PM.visible = false; }, () => { setPlace(S.screen === 'garden' ? 'meadow' : 'table');[layersG.visible, glassG.visible] = pl; PM.visible = true; setNight(k); resize(); }); }
function photoShot(w, h) { const c = camera.clone(); c.clearViewOffset(); c.aspect = w / h; const t = Math.tan(c.fov * Math.PI / 360), j = jarPose(), s = Math.sin(cam.ph), d = Math.max(7.3 / t, 6.5 / (t * c.aspect)); c.position.set(Math.sin(cam.th) * s * d, j.ty + Math.cos(cam.ph) * d, Math.cos(cam.th) * s * d); c.lookAt(0, j.ty, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); return still(w, h, c, () => { }, resize); }
const cups = ml => `종이컵 ${(ml / 180).toFixed(1)}컵`, r10 = v => Math.max(10, Math.round(v / 10) * 10);
function planData() {
  count(); const u = S.cm / 10, u2 = u * u, L = [], num = {}; const by = c => of(c).filter(k => S.items.some(i => i.k === k)); let n = 0;
  const back = k => Math.min(...S.items.filter(i => i.k === k).map(i => i.z)), rows = [...by('plant').sort((a, b) => back(a) - back(b)), ...by('deco'), ...by('guest')].map(k => { num[k] = ++n; const c = S.items.filter(i => i.k === k).length, K = KIND[k]; return { n, k, c, name: K.cat === 'guest' ? K.n + ' 미니어처' : K.n, sub: K.cat === 'plant' ? K.cut : '', unit: K.cat === 'plant' ? '포기' : '개', cls: K.cat === 'plant' ? '' : 's' }; });
  let soil = 0, hi = -9; for (let q = 0; q < P * P; q++) { const h = heightAt(cX[q], cZ[q]); soil += (h - SOIL_Y) * cA[q]; hi = Math.max(hi, h); }
  const sq = squeeze((HYDRO_Y + MASA_Y) / 2) ** 2, hy = (MASA_Y - HYDRO_Y) * u, ma = (SOIL_Y - MASA_Y) * u, vol = [area * u2 * hy * sq, area * u2 * ma * sq, soil * u2 * u * Math.sqrt(sq)];
  const stuff = [['하이드로볼', `두께 ${hy.toFixed(1)}cm`, vol[0]], ['마사토', `두께 ${ma.toFixed(1)}cm`, vol[1]], ['상토', `가장 높은 곳 ${((hi - SOIL_Y) * u).toFixed(1)}cm`, vol[2]]].map(([a, b, v]) => [a, b, `약 ${r10(v)}ml`, cups(v)]);
  const MN = { 1: '비단이끼', 2: '가는흰털이끼', 3: '솔이끼', 4: '서리이끼' }; for (const p of [1, 2, 3, 4]) if (stat.pc[p] > .01) stuff.push([MN[p], '흙에 닿게 꾹 눌러 덮기', `약 ${Math.max(1, Math.round(stat.pc[p] * area * u2))}cm²`, `정원의 ${Math.round(stat.pc[p] * 100)}%`]);
  for (const [p, nm] of [[5, '흰 모래'], [6, '파란 모래'], [7, '잔돌']]) if (stat.pc[p] > .01) stuff.push([nm, '0.5cm 두께로', `약 ${Math.max(5, Math.round(stat.pc[p] * area * u2 * .5 / 5) * 5)}ml`, `정원의 ${Math.round(stat.pc[p] * 100)}%`]);
  const plants = S.items.filter(i => KIND[i.k].cat === 'plant').sort((a, b) => a.z - b.z), order = [...new Set(plants.map(i => i.k))].map(k => `${num[k]}번 ${KIND[k].n}`), rest = rows.filter(r => r.cls).map(r => r.name), moss = [1, 2, 3, 4].filter(p => stat.pc[p] > .01).map(p => MN[p]), sand = [[5, '흰 모래'], [6, '파란 모래'], [7, '잔돌']].filter(([p]) => stat.pc[p] > .01).map(x => x[1]);
  const steps = [['하이드로볼 깔기', `바닥이 보이지 않게 ${hy.toFixed(1)}cm쯤 골고루 깔아요.`], ['마사토 올리기', `하이드로볼 위를 ${ma.toFixed(1)}cm쯤 얇게 덮어요.`], ['상토 채우기', stat.hill > .7 ? `설계도처럼 언덕을 만들어요. 낮은 곳과 높은 곳의 차이는 ${(stat.hill * u).toFixed(1)}cm쯤이에요.` : '앞은 조금 낮게, 뒤는 조금 높게 채워요.']];
  if (order.length) steps.push(['식물 심기', `뒤쪽부터 ${order.join(', ')} 순서로 심으면 편해요. 줄기 말고 뿌리 쪽을 잡아 자리를 잡고, 둘레 흙을 꾹 눌러요.`]); if (moss.length) steps.push(['이끼 덮기', `${moss.join(', ')}를 자리에 올리고 손끝으로 눌러 흙과 붙여요.`]); if (sand.length || rest.length) steps.push(['길과 소품 놓기', `${josa([...sand, ...rest].join(', '), '을', '를')} 자리에 놓아요.`]); steps.push(lidded(W.vessel) ? ['분무하고 닫기', '스프레이로 흙을 적시고, 유리벽을 닦은 뒤 뚜껑을 닫아요.'] : ['분무하기', '스프레이로 흙을 적시고 유리벽을 닦아요. 열린 용기는 빨리 마르니 자주 살펴봐 주세요.']);
  const tips = []; for (const k of [...new Set(plants.filter(i => KIND[i.k].tall && i.z > 1.4).map(i => i.k))]) tips.push(`키 큰 ${josa(KIND[k].n, '이', '가')} 앞쪽에 있어요. 뒤로 옮기면 작은 식물이 가려지지 않아요.`);
  if (lidded(W.vessel) && stat.pc[4] > .01) tips.push('서리이끼는 열린 테라리움에 더 잘 어울려요. 뚜껑 용기라면 비단이끼로 바꿔 보세요.'); let close = 0; plants.forEach((a, i) => plants.slice(i + 1).forEach(b => { if (Math.hypot(a.x - b.x, a.z - b.z) * u < 1.5) close++; })); if (close) tips.push(`1.5cm보다 가까이 심은 식물이 ${close}쌍 있어요. 자라면 겹칠 수 있어요.`);
  return { rows, num, stuff, steps, tips };
}
function mark(g, D, num, r) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${r * 1.25}px Jua, sans-serif`; for (const i of [...S.items].sort((a, b) => a.z - b.z)) { const x = (i.x / 12 + .5) * D, y = (i.z / 12 + .5) * D; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 1.16, 0, TAU); g.fill(); g.fillStyle = KIND[i.k].cat === 'plant' ? '#d23a69' : '#a7653f'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillText(num[i.k], x, y + r * .08); } g.fillStyle = '#1f3a2b'; g.font = `${r * 1.3}px Jua, sans-serif`; g.fillText('앞', D / 2, D - r * .75); g.fillText('뒤', D / 2, r * .85); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
let baseMap;
function planSheet(fresh) {
  const d = planData(), g = $('map').getContext('2d'); if (fresh) baseMap = topShot(900); g.drawImage(baseMap, 0, 0); mark(g, 900, d.num, 24); $('cm').value = S.cm; $('name').value = S.name; $('cmText').textContent = W.shape === 'round' ? '용기 안쪽 지름' : '용기 안쪽 한 변';
  $('things').innerHTML = d.rows.length ? d.rows.map(r => `<li><b class="${r.cls}">${r.n}</b><span>${r.name}${r.sub ? `<small>${r.sub}</small>` : ''}</span><span>${r.c}${r.unit}</span></li>`).join('') : '<li><span></span><span>놓은 것이 없어요</span></li>';
  $('stuff').innerHTML = d.stuff.map(([a, b, c, e], i) => `<li><b class="m">${'가나다라마바사아자차'[i]}</b><span>${a}<small>${b}</small></span><span>${c}<small>${e}</small></span></li>`).join('');
  const on = [...$('steps').querySelectorAll('input')].map(i => i.checked); $('steps').innerHTML = d.steps.map(([a, b], i) => `<label><input type="checkbox" id="st${i}" ${!fresh && on[i] ? 'checked' : ''}><span><strong>${a}</strong>${b}</span></label>`).join('');
  $('tips').hidden = !d.tips.length; $('tips').innerHTML = `<h3>한 번 더 볼까요</h3>${d.tips.map(t => `<p>${t}</p>`).join('')}`;
}
async function poster() {
  const d = planData(), X = 1080, MAX = 5200, v = document.createElement('canvas'); v.width = X; v.height = MAX; const g = v.getContext('2d'), J = s => g.font = `${s}px Jua, sans-serif`, B = s => g.font = `${s}px "Gowun Dodum", sans-serif`;
  const D = new Date(), name = S.name || '정원 한 병', sub = `테라리움 설계도   ${D.getFullYear()}. ${D.getMonth() + 1}. ${D.getDate()}.   ${W.shape === 'round' ? '안쪽 지름' : '안쪽 한 변'} ${S.cm}cm`;
  const words = JSON.stringify(d) + name + sub + '0123456789앞뒤놓을 것깔고 덮을 것만드는 순서'; try { await Promise.race([Promise.all(['30px Jua', '30px "Gowun Dodum"'].map(f => document.fonts.load(f, words))), new Promise(r => setTimeout(r, 4000))]); } catch { }
  const wrap = (s, x, y, w, lh) => { let l = ''; for (const c of s.split(' ')) { if (l && g.measureText(l + ' ' + c).width > w) { g.fillText(l, x, y); y += lh; l = c; } else l = l ? l + ' ' + c : c; } g.fillText(l, x, y); return y + lh; };
  g.fillStyle = '#fbfdf2'; g.fillRect(0, 0, X, MAX); g.drawImage(photoShot(1080, 1080), 0, 0); g.fillStyle = '#2b6144'; g.fillRect(0, 1080, X, 170); g.fillStyle = '#fff'; J(66); g.fillText(name, 60, 1172); B(30); g.fillText(sub, 62, 1222);
  const m = topShot(1000); mark(m.getContext('2d'), 1000, d.num, 32); g.drawImage(m, 60, 1300, 500, 500);
  const head = (s, x, y) => { g.fillStyle = '#1f3a2b'; J(42); g.fillText(s, x, y); return y + 58; };
  const rows = (L, x, w, y) => { for (const [a, b, c] of L) { g.fillStyle = '#1f3a2b'; J(31); g.fillText(a, x, y); g.textAlign = 'right'; J(29); g.fillText(c, x + w, y); g.textAlign = 'left'; if (b) { B(25); g.fillStyle = '#4c6656'; g.fillText(b, x, y + 34); y += 34; } y += 15; g.fillStyle = '#d5e2cd'; g.fillRect(x, y, w, 2); y += 41; } return y; };
  let yr = head('놓을 것', 620, 1340); yr = rows(d.rows.map(r => [`${r.n}  ${r.name}`, '', `${r.c}${r.unit}`]), 620, 400, yr); yr = head('깔고 덮을 것', 620, yr + 30); yr = rows(d.stuff.map(([a, , c, e]) => [a, e, c]), 620, 400, yr);
  let yl = head('만드는 순서', 60, 1880); d.steps.forEach(([a, b], i) => { J(33); g.fillStyle = '#d23a69'; g.fillText(i + 1, 60, yl); g.fillStyle = '#1f3a2b'; g.fillText(a, 96, yl); B(27); g.fillStyle = '#4c6656'; yl = wrap(b, 96, yl + 42, 464, 39) + 24; });
  const H = Math.min(MAX, Math.max(yl, yr) + 30), o = document.createElement('canvas'); o.width = X; o.height = H; o.getContext('2d').drawImage(v, 0, 0); return o;
}
async function give(cv, name) {
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')); try {
    if (window.claude?.use) { const d = await Promise.race([claude.use('downloads'), new Promise(r => setTimeout(r, 4000))]); if (d) { await d.save({ filename: name, data: blob }); return toast('저장했어요'); } }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); return toast('저장했어요'); }
  } catch (e) { if (/declin|cancel|denied/i.test(e?.code || e?.message || '')) return; }
  $('plan').close(); small('그림 저장하기', ''); const i = new Image(); i.id = 'shot'; i.alt = '저장할 그림'; i.src = cv.toDataURL('image/jpeg', .92); const p = document.createElement('p'); p.textContent = '그림을 길게 누르거나 오른쪽 단추로 눌러 저장해 주세요.'; $('sBody').replaceChildren(p, i);
}
const fname = s => `${(S.name || '정원 한 병').replace(/[\\/:*?"<>|]/g, '')} ${s}.png`;

/* ---------- 단추 ---------- */
function small(t, html) { $('sT').textContent = t; $('sBody').innerHTML = html; if (!$('small').open) $('small').showModal(); }
document.addEventListener('click', e => { const b = e.target.closest('button'); wake(); if (b?.classList.contains('x')) b.closest('dialog').close(); else if (e.target.tagName === 'DIALOG') e.target.close(); });
document.querySelectorAll('[data-shape]').forEach(b => b.onclick = () => { const s = b.dataset.shape; const start = () => { past.length = 0; $('undo').disabled = true; fresh(s); S.tab = 'land'; S.tool = 'up'; S.name = ''; enterGarden(); chord(); dirty(); }; if (saved) { small('새로 시작할까요?', '<p>꾸미던 정원은 지워져요.</p><div class="row"><button class="big" id="yes">새로 시작</button><button class="plain" id="no">그대로 두기</button></div>'); $('yes').onclick = () => { saved = null; $('small').close(); start(); }; $('no').onclick = () => $('small').close(); } else start(); });
$('resume').onclick = () => { load(saved); saved.screen === 'jar' ? enterJar() : enterGarden(); saved = null; plink(); };
$('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; S.tab = b.dataset.tab; const L = TABS[S.tab][1](); if (!L.includes(S.tool)) S.tool = L.find(k => S.tab !== 'deco' || KIND[k].cat === 'deco'); select(null); $('cards').scrollLeft = 0; drawTabs(); coach(); $('tabs').querySelector('[aria-selected=true]').focus({ preventScroll: true }); };
$('cards').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const x = $('cards').scrollLeft, k = b.dataset.k; setTool(k); $('cards').scrollLeft = x; if (KIND[k]?.d && !S.seen[k]) { S.seen[k] = 1; toast(KIND[k].d, k, 1900); } };
$('hand').onclick = () => setTool('hand'); $('mist').onclick = () => setTool('mist'); $('undo').onclick = undo; $('bottle').onclick = bottle; $('skip').onclick = () => { fast = true; $('skip').hidden = true; };
$('sound').onclick = () => { S.mute = !S.mute; badge(); plink(); dirty(); };
$('guestsBtn').onclick = () => { S.seen.guest = 1; guestSheet(); coach(); };
$('menu').onclick = () => { small('도움말', '<p>고른 재료로 땅을 문지르거나 톡 눌러 꾸며요. 물을 주면 식물이 자라고, 다 되면 유리병에 담아요.</p><p>빈 곳을 끌거나 두 손가락으로 끌면 정원이 돌아가고, 두 손가락을 벌리면 커져요.</p><p>꾸민 정원은 이 기기에 저절로 저장돼요.</p><button class="big" id="new">처음 화면으로</button>'); $('new').onclick = () => { save(); $('small').close(); title(); }; };
const cur = () => S.items.find(i => i.id === S.sel), tweak = f => () => { const i = cur(); if (i) { snap(); f(i); note(660, .1, .06, 'triangle'); dirty(); } };
$('pTurn').onclick = tweak(i => i.r += Math.PI / 6); $('pUp').onclick = tweak(i => i.s = Math.min(1.6, i.s + .12)); $('pDown').onclick = tweak(i => i.s = Math.max(.5, i.s - .12)); $('pDel').onclick = tweak(i => { puff(i.x, heightAt(i.x, i.z) + .3, i.z, '#8f6d53', 14); remove(i.id); coach(); });
$('vessels').onclick = e => { const v = e.target.closest('[data-v]')?.dataset.v; if (!v || v === W.vessel) return; W.vessel = v; buildSkirt(); buildLayers(); buildGlass(); lid.position.y = 0; lid.visible = true; wall(true); drawVessels(); pose(jarPose()); note(1568, .8, .06); dirty(); };
$('light').onclick = e => { const n = e.target.closest('[data-n]')?.dataset.n; if (n) { night(+n, true); note(n === '1' ? 392 : 784, .5, .08, 'triangle'); } };
$('back').onclick = () => { garden.position.y = 0; S.tool = S.tool || 'hand'; enterGarden(); };
$('planBtn').onclick = () => { planSheet(true); $('plan').showModal(); $('plan').scrollTop = 0; };
$('photo').onclick = () => give(photoShot(1200, 1500), fname('사진')); $('savePlan').onclick = async () => give(await poster(), fname('설계도'));
$('cm').oninput = e => { const v = +e.target.value; if (v >= 6 && v <= 40) { S.cm = v; const at = document.activeElement; planSheet(false); at.focus(); dirty(); } }; $('cm').onblur = e => e.target.value = S.cm; $('name').oninput = e => { S.name = e.target.value.trim(); dirty(); };
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || /INPUT/.test(e.target.tagName)) return; const k = e.key;
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z' && S.screen === 'garden') { e.preventDefault(); undo(); } else if (k === 'Escape') select(null); else if ((k === 'Delete' || k === 'Backspace') && cur()) { e.preventDefault(); $('pDel').click(); }
  else if (document.activeElement === canvas && k.startsWith('Arrow')) { e.preventDefault(); cam.goal = null; turn(k === 'ArrowLeft' ? 24 : k === 'ArrowRight' ? -24 : 0, k === 'ArrowUp' ? 20 : k === 'ArrowDown' ? -20 : 0); }
});
addEventListener('resize', () => { measure(); if (S.screen === 'garden') pose(gardenPose()); else if (S.screen === 'jar') pose(jarPose()); else if (S.screen === 'title') titlePose(); });
addEventListener('pagehide', save);

/* ---------- 첫 화면과 돌아가는 고리 ---------- */
let saved = null;
const sideways = () => view.w >= 640 && view.w >= view.h;
function titlePose() { measure(); const wide = sideways(), edge = wide ? $('title').firstElementChild.getBoundingClientRect().right : 0; Object.assign(cam, { ph: 1.24, d: fitD(7 * view.w / (view.w - edge), 7.3), tx: 0, ty: 2.5, tz: 0, goal: null }); cam.offx = -edge / 2; }
function title() {
  go('title'); saved = stored(); keep(saved); $('resume').hidden = !saved; sample(); S.met = []; buildLayers(); buildGlass(); lid.position.y = glassG.position.y = garden.position.y = 0; lid.visible = glassG.visible = layersG.visible = true; wall(true); night(0); setPlace('meadow'); meadow.position.y = TABLE_Y - GROUND_Y; logs.visible = false; select(null); past.length = 0; cam.th = .45; S.spin = calm ? 0 : .1; titlePose();
}
let last = 0, slow = 0, seen = 0;
function ease(ms) { // 느린 기기에서는 화질을 한 단계씩 낮춘다
  if (ms > 1500 || view.low > 2 || document.hidden) return; slow += ms; if (++seen < 45) return; const avg = slow / seen; slow = seen = 0; if (avg < 34) return;
  view.low++; if (view.low === 2) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } if (view.low === 3) sun.castShadow = false; resize();
}
function frame(ms) {
  ease(ms - last * 1000); const t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t; U.uT.value = t; if (S.spin && !ptr.size) cam.th += S.spin * dt;
  if (cam.goal) { let far = 0; const k = 1 - Math.exp(-dt * 3.2); for (const q in cam.goal) { if (q === 'th' && S.spin) continue; const d = cam.goal[q] - cam[q]; cam[q] += d * k; far = Math.max(far, Math.abs(d)); } if (far < .004) cam.goal = null; }
  const ox = S.screen === 'title' ? cam.offx || 0 : 0; cam.off += ((view.pad / 2 | 0) - cam.off) * (last < 1 ? 1 : 1 - Math.exp(-dt * 5)); liveTweens(dt); liveStroke(dt); growTufts(dt); liveItems(dt, t); liveParts(dt); liveFlies(t); if (t > statT) { statT = t + .6; count(); greet(t); coach(); }
  placeCam(); if (ox) camera.setViewOffset(view.w, view.h, ox, cam.off, view.w, view.h); camera.updateMatrixWorld(); liveRing(); renderer.render(scene, camera); requestAnimationFrame(frame);
}
makeThumbs(); resize(); title(); cam.off = view.pad / 2; requestAnimationFrame(frame);
const hot = window.claude?.hot, revive = d => { if (d?.screen === 'garden' || d?.screen === 'jar') { saved = stored(); if (saved) { saved.screen = d.screen; $('resume').click(); } } };
hot?.snapshot?.(() => { save(); return { screen: S.screen }; }); hot?.ready ? hot.ready(revive) : revive(hot?.data);
